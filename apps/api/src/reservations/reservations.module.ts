import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SeatInventoryStatus } from '@bk-arena/database';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsString, ValidateNested } from 'class-validator';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/roles.guard';
import { EventsService } from '../events/events.module';
import { PrismaService } from '../prisma/prisma.module';

class ReserveSeatItemDto {
  @IsString()
  inventoryId: string;

  @IsString()
  ticketCategoryId: string;
}

class CreateReservationDto {
  @IsString()
  eventId: string;

  @IsString()
  sessionToken: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReserveSeatItemDto)
  items: ReserveSeatItemDto[];
}

const HOLD_DURATION_MS = 10 * 60 * 1000; // 10 minutes temporary reservation hold

@Injectable()
export class ReservationsService {
  constructor(
    private prisma: PrismaService,
    private eventsService: EventsService
  ) {}

  async createOrReplaceHold(dto: CreateReservationDto) {
    await this.eventsService.expireStaleReservations();

    if (dto.items.length > 8) {
      throw new BadRequestException('Maximum 8 seats per reservation');
    }

    const expiresAt = new Date(Date.now() + HOLD_DURATION_MS);

    return this.prisma.$transaction(async (tx) => {
      // Release any previous active reservation held by this same session for this event
      const prevActive = await tx.reservation.findMany({
        where: { sessionToken: dto.sessionToken, eventId: dto.eventId, status: 'ACTIVE' },
        include: { items: true },
      });
      for (const prev of prevActive) {
        await tx.reservation.update({ where: { id: prev.id }, data: { status: 'RELEASED' } });
        for (const item of prev.items) {
          await tx.ticketInventory.updateMany({
            where: { id: item.inventoryId, status: SeatInventoryStatus.RESERVED },
            data: { status: SeatInventoryStatus.AVAILABLE, version: { increment: 1 } },
          });
        }
      }

      const categoryIds = [...new Set(dto.items.map((i) => i.ticketCategoryId))];
      const categories = await tx.ticketCategory.findMany({
        where: { id: { in: categoryIds }, eventId: dto.eventId },
      });
      const catMap = new Map(categories.map((c) => [c.id, c]));

      const reservation = await tx.reservation.create({
        data: {
          sessionToken: dto.sessionToken,
          eventId: dto.eventId,
          status: 'ACTIVE',
          expiresAt,
        },
      });

      const createdItems = [];
      for (const item of dto.items) {
        const cat = catMap.get(item.ticketCategoryId);
        if (!cat) {
          throw new BadRequestException('Invalid ticket category for this event');
        }

        // Atomic conditional lock to prevent double-booking race condition
        const locked = await tx.ticketInventory.updateMany({
          where: {
            id: item.inventoryId,
            eventId: dto.eventId,
            status: SeatInventoryStatus.AVAILABLE,
          },
          data: {
            status: SeatInventoryStatus.RESERVED,
            version: { increment: 1 },
          },
        });

        if (locked.count === 0) {
          throw new ConflictException(
            'One or more selected seats are no longer available. Please refresh the seat map.'
          );
        }

        const inv = await tx.ticketInventory.findUnique({
          where: { id: item.inventoryId },
          include: { seat: { include: { row: { include: { section: true } } } } },
        });
        if (!inv) throw new NotFoundException('Seat inventory missing');

        const unitPriceRwf = Math.round(inv.priceRwf * cat.priceMultiplier + cat.fixedSurchargeRwf);

        const rItem = await tx.reservationItem.create({
          data: {
            reservationId: reservation.id,
            inventoryId: inv.id,
            ticketCategoryId: cat.id,
            unitPriceRwf,
          },
          include: {
            ticketCategory: true,
            inventory: {
              include: { seat: { include: { row: { include: { section: true } } } } },
            },
          },
        });
        createdItems.push(rItem);
      }

      return {
        ...reservation,
        items: createdItems,
      };
    });
  }

  async getActive(sessionToken: string, eventId?: string) {
    await this.eventsService.expireStaleReservations();
    return this.prisma.reservation.findFirst({
      where: {
        sessionToken,
        status: 'ACTIVE',
        ...(eventId ? { eventId } : {}),
      },
      include: {
        event: true,
        items: {
          include: {
            ticketCategory: true,
            inventory: {
              include: { seat: { include: { row: { include: { section: true } } } } },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async releaseReservation(id: string) {
    const res = await this.prisma.reservation.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!res) throw new NotFoundException('Reservation not found');
    if (res.status !== 'ACTIVE') return { released: false, status: res.status };

    await this.prisma.$transaction(async (tx) => {
      await tx.reservation.update({ where: { id }, data: { status: 'RELEASED' } });
      for (const item of res.items) {
        await tx.ticketInventory.updateMany({
          where: { id: item.inventoryId, status: SeatInventoryStatus.RESERVED },
          data: { status: SeatInventoryStatus.AVAILABLE, version: { increment: 1 } },
        });
      }
    });
    return { released: true };
  }

  async listAllAdmin() {
    await this.eventsService.expireStaleReservations();
    return this.prisma.reservation.findMany({
      include: {
        event: { select: { id: true, title: true } },
        items: {
          include: {
            inventory: { include: { seat: { include: { row: { include: { section: true } } } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}

@Controller('reservations')
export class ReservationsController {
  constructor(private reservationsService: ReservationsService) {}

  @Post()
  hold(@Body() dto: CreateReservationDto) {
    return this.reservationsService.createOrReplaceHold(dto);
  }

  @Get('active')
  getActive(@Query('sessionToken') sessionToken: string, @Query('eventId') eventId?: string) {
    return this.reservationsService.getActive(sessionToken, eventId);
  }

  @Delete(':id')
  release(@Param('id') id: string) {
    return this.reservationsService.releaseReservation(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('TICKETING_MANAGER')
  @Get('admin')
  adminList() {
    return this.reservationsService.listAllAdmin();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('TICKETING_MANAGER')
  @Post('admin/:id/release')
  async adminRelease(@Param('id') id: string, @Req() req: any) {
    const result = await this.reservationsService.releaseReservation(id);
    return { ...result, releasedBy: req.user?.email };
  }
}

@Module({
  imports: [],
  providers: [ReservationsService, EventsService],
  controllers: [ReservationsController],
  exports: [ReservationsService],
})
export class ReservationsModule {}
