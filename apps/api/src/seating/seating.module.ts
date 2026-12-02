import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { SeatInventoryStatus } from '@bk-arena/database';
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.module';

class UpdateSectionDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsInt() @Min(1000) basePriceRwf?: number;
  @IsOptional() @IsInt() @Min(1) capacity?: number;
  @IsOptional() @IsBoolean() isAccessible?: boolean;
  @IsOptional() @IsString() gateLabel?: string;
}

class ToggleSeatDto {
  @IsOptional() @IsBoolean() isBlocked?: boolean;
  @IsOptional() @IsBoolean() isAccessible?: boolean;
  @IsOptional() @IsString() eventId?: string;
}

class CreateSectionDto {
  @IsString() venueConfigurationId: string;
  @IsString() code: string;
  @IsString() name: string;
  @IsString() tier: string;
  @IsString() areaSide: string;
  @IsString() gateLabel: string;
  @IsInt() @Min(1000) basePriceRwf: number;
  @IsInt() @Min(1) rows: number;
  @IsInt() @Min(1) seatsPerRow: number;
  @IsOptional() @IsBoolean() isAccessible?: boolean;
}

@Injectable()
export class SeatingService {
  constructor(private prisma: PrismaService) {}

  async listConfigurationsWithSections(configId?: string) {
    const configs = await this.prisma.venueConfiguration.findMany({
      where: configId ? { id: configId } : undefined,
      include: {
        sections: {
          orderBy: { code: 'asc' },
          include: {
            rows: {
              orderBy: { rowIndex: 'asc' },
              include: { seats: { orderBy: { seatNumber: 'asc' } } },
            },
          },
        },
      },
      orderBy: { layoutType: 'asc' },
    });
    return configs;
  }

  async createSection(dto: CreateSectionDto, actor: { userId: string; email: string; role: string }) {
    const existing = await this.prisma.seatingSection.findFirst({
      where: { venueConfigurationId: dto.venueConfigurationId, code: dto.code.trim().toUpperCase() },
    });
    if (existing) throw new BadRequestException('Section code already exists in this configuration');

    const rowLetters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const created = await this.prisma.$transaction(async (tx) => {
      const section = await tx.seatingSection.create({
        data: {
          venueConfigurationId: dto.venueConfigurationId,
          code: dto.code.trim().toUpperCase(),
          name: dto.name.trim(),
          tier: dto.tier,
          areaSide: dto.areaSide,
          gateLabel: dto.gateLabel.trim(),
          basePriceRwf: dto.basePriceRwf,
          capacity: dto.rows * dto.seatsPerRow,
          isAccessible: Boolean(dto.isAccessible),
          isProvisional: true,
          posX: 0,
          posY: 5,
          posZ: -20,
          rotationY: 0,
        },
      });

      const createdSeatIds: string[] = [];
      for (let r = 0; r < dto.rows; r++) {
        const row = await tx.seatingRow.create({
          data: {
            sectionId: section.id,
            label: rowLetters[r] || `R${r + 1}`,
            rowIndex: r,
            elevationY: r * 0.65,
            radiusZ: r * 1.05,
          },
        });
        for (let s = 1; s <= dto.seatsPerRow; s++) {
          const seat = await tx.seat.create({
            data: {
              rowId: row.id,
              seatNumber: s,
              label: `${row.label}-${s}`,
              isAccessible: Boolean(dto.isAccessible),
              localX: (s - (dto.seatsPerRow + 1) / 2) * 0.65,
              localY: r * 0.65,
              localZ: -r * 1.05,
            },
          });
          createdSeatIds.push(seat.id);
        }
      }

      // Attach new seats to existing events using this configuration
      const linkedEvents = await tx.event.findMany({
        where: { venueConfigurationId: dto.venueConfigurationId },
      });
      for (const ev of linkedEvents) {
        await tx.ticketInventory.createMany({
          data: createdSeatIds.map((seatId) => ({
            eventId: ev.id,
            seatId,
            status: SeatInventoryStatus.AVAILABLE,
            priceRwf: dto.basePriceRwf,
          })),
        });
      }

      await tx.auditLog.create({
        data: {
          userId: actor.userId,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: 'CREATE_SECTION',
          resource: 'SeatingSection',
          resourceId: section.id,
          details: { code: section.code, seats: createdSeatIds.length },
        },
      });

      return section;
    });

    return created;
  }

  async updateSection(id: string, dto: UpdateSectionDto, actor: { userId: string; email: string; role: string }) {
    const sec = await this.prisma.seatingSection.findUnique({ where: { id } });
    if (!sec) throw new NotFoundException('Section not found');

    const updated = await this.prisma.seatingSection.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.basePriceRwf !== undefined && { basePriceRwf: dto.basePriceRwf }),
        ...(dto.capacity !== undefined && { capacity: dto.capacity }),
        ...(dto.isAccessible !== undefined && { isAccessible: dto.isAccessible }),
        ...(dto.gateLabel !== undefined && { gateLabel: dto.gateLabel }),
      },
    });

    if (dto.basePriceRwf !== undefined) {
      await this.prisma.ticketInventory.updateMany({
        where: {
          status: SeatInventoryStatus.AVAILABLE,
          seat: { row: { sectionId: id } },
        },
        data: { priceRwf: dto.basePriceRwf },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'UPDATE_SECTION',
        resource: 'SeatingSection',
        resourceId: id,
        details: dto as any,
      },
    });

    return updated;
  }

  async toggleSeat(seatId: string, dto: ToggleSeatDto, actor: { userId: string; email: string; role: string }) {
    const seat = await this.prisma.seat.findUnique({ where: { id: seatId } });
    if (!seat) throw new NotFoundException('Seat not found');

    const updated = await this.prisma.seat.update({
      where: { id: seatId },
      data: {
        ...(dto.isBlocked !== undefined && { isBlocked: dto.isBlocked }),
        ...(dto.isAccessible !== undefined && { isAccessible: dto.isAccessible }),
      },
    });

    if (dto.isBlocked !== undefined) {
      await this.prisma.ticketInventory.updateMany({
        where: {
          seatId,
          ...(dto.eventId ? { eventId: dto.eventId } : {}),
          status: { in: [SeatInventoryStatus.AVAILABLE, SeatInventoryStatus.BLOCKED] },
        },
        data: {
          status: dto.isBlocked ? SeatInventoryStatus.BLOCKED : SeatInventoryStatus.AVAILABLE,
        },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'UPDATE_SEAT',
        resource: 'Seat',
        resourceId: seatId,
        details: dto as any,
      },
    });

    return updated;
  }

  async deleteSection(id: string, actor: { userId: string; email: string; role: string }) {
    const sec = await this.prisma.seatingSection.findUnique({ where: { id } });
    if (!sec) throw new NotFoundException('Section not found');

    const soldOrReserved = await this.prisma.ticketInventory.count({
      where: {
        seat: { row: { sectionId: id } },
        status: { in: [SeatInventoryStatus.SOLD, SeatInventoryStatus.RESERVED] },
      },
    });
    if (soldOrReserved > 0) {
      throw new BadRequestException(
        'Cannot delete a section with sold or active reserved seats; block individual seats instead.'
      );
    }

    await this.prisma.seatingSection.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'DELETE_SECTION',
        resource: 'SeatingSection',
        resourceId: id,
        details: { code: sec.code, name: sec.name },
      },
    });
    return { deleted: true };
  }
}

@Controller('seating')
export class SeatingController {
  constructor(private seatingService: SeatingService) {}

  @Get('configurations')
  configs(@Query('configId') configId?: string) {
    return this.seatingService.listConfigurationsWithSections(configId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VENUE_MANAGER', 'TICKETING_MANAGER')
  @Post('sections')
  createSection(@Body() dto: CreateSectionDto, @Req() req: any) {
    return this.seatingService.createSection(dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VENUE_MANAGER', 'TICKETING_MANAGER')
  @Patch('sections/:id')
  updateSection(@Param('id') id: string, @Body() dto: UpdateSectionDto, @Req() req: any) {
    return this.seatingService.updateSection(id, dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VENUE_MANAGER', 'TICKETING_MANAGER')
  @Delete('sections/:id')
  deleteSection(@Param('id') id: string, @Req() req: any) {
    return this.seatingService.deleteSection(id, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VENUE_MANAGER', 'TICKETING_MANAGER')
  @Patch('seats/:id')
  toggleSeat(@Param('id') id: string, @Body() dto: ToggleSeatDto, @Req() req: any) {
    return this.seatingService.toggleSeat(id, dto, req.user);
  }
}

@Module({
  providers: [SeatingService],
  controllers: [SeatingController],
  exports: [SeatingService],
})
export class SeatingModule {}
