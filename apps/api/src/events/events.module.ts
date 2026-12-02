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
import { ArenaLayoutType, EventStatus, SeatInventoryStatus } from '@bk-arena/database';
import { IsArray, IsBoolean, IsDateString, IsEnum, IsNumber, IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.module';

class CreateEventDto {
  @IsString()
  @MinLength(3)
  title: string;

  @IsString()
  @MinLength(3)
  subtitle: string;

  @IsString()
  description: string;

  @IsDateString()
  startsAt: string;

  @IsDateString()
  endsAt: string;

  @IsDateString()
  doorsOpenAt: string;

  @IsString()
  posterUrl: string;

  @IsOptional()
  @IsString()
  bannerUrl?: string;

  @IsString()
  categoryId: string;

  @IsString()
  venueConfigurationId: string;

  @IsOptional()
  @IsString()
  organizer?: string;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsBoolean()
  isDemonstration?: boolean;

  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;
}

class UpdateEventDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() subtitle?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsDateString() startsAt?: string;
  @IsOptional() @IsDateString() endsAt?: string;
  @IsOptional() @IsDateString() doorsOpenAt?: string;
  @IsOptional() @IsString() posterUrl?: string;
  @IsOptional() @IsString() bannerUrl?: string;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() organizer?: string;
  @IsOptional() @IsString() venueConfigurationId?: string;
  @IsOptional() @IsBoolean() featured?: boolean;
  @IsOptional() @IsBoolean() isDemonstration?: boolean;
  @IsOptional() @IsEnum(EventStatus) status?: EventStatus;
  @IsOptional() @IsArray() ticketCategories?: Array<{
    id: string;
    name?: string;
    priceMultiplier?: number;
    fixedSurchargeRwf?: number;
  }>;
}

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  async expireStaleReservations() {
    const now = new Date();
    const stale = await this.prisma.reservation.findMany({
      where: { status: 'ACTIVE', expiresAt: { lt: now } },
      include: { items: true },
    });
    if (stale.length === 0) return;

    await this.prisma.$transaction(async (tx) => {
      for (const res of stale) {
        await tx.reservation.update({
          where: { id: res.id },
          data: { status: 'EXPIRED' },
        });
        for (const item of res.items) {
          await tx.ticketInventory.updateMany({
            where: { id: item.inventoryId, status: SeatInventoryStatus.RESERVED },
            data: { status: SeatInventoryStatus.AVAILABLE, version: { increment: 1 } },
          });
        }
      }
    });
  }

  async listPublic(params: { category?: string; search?: string; includeDrafts?: boolean }) {
    await this.expireStaleReservations();

    const where: any = {};
    if (!params.includeDrafts) {
      where.status = EventStatus.PUBLISHED;
    }
    if (params.category && params.category !== 'all') {
      where.category = { slug: params.category };
    }
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { subtitle: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    const events = await this.prisma.event.findMany({
      where,
      include: {
        category: true,
        venue: true,
        venueConfiguration: true,
        ticketCategories: { orderBy: { sortOrder: 'asc' } },
      },
      orderBy: [{ featured: 'desc' }, { startsAt: 'asc' }],
    });

    const enriched = await Promise.all(
      events.map(async (ev) => {
        const stats = await this.prisma.ticketInventory.groupBy({
          by: ['status'],
          where: { eventId: ev.id },
          _count: true,
        });
        const minPriceAgg = await this.prisma.ticketInventory.aggregate({
          where: { eventId: ev.id, status: SeatInventoryStatus.AVAILABLE },
          _min: { priceRwf: true },
        });
        const counts = { AVAILABLE: 0, RESERVED: 0, SOLD: 0, BLOCKED: 0 };
        stats.forEach((s) => {
          counts[s.status] = s._count;
        });
        const totalInventory = counts.AVAILABLE + counts.RESERVED + counts.SOLD + counts.BLOCKED;
        return {
          ...ev,
          availability: {
            available: counts.AVAILABLE,
            reserved: counts.RESERVED,
            sold: counts.SOLD,
            blocked: counts.BLOCKED,
            total: totalInventory,
            startingPriceRwf: minPriceAgg._min.priceRwf ?? 10000,
          },
        };
      })
    );

    return enriched;
  }

  async getBySlugOrId(slugOrId: string) {
    await this.expireStaleReservations();
    const ev = await this.prisma.event.findFirst({
      where: { OR: [{ id: slugOrId }, { slug: slugOrId }] },
      include: {
        category: true,
        venue: true,
        venueConfiguration: true,
        ticketCategories: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!ev) throw new NotFoundException('Event not found');

    const minPriceAgg = await this.prisma.ticketInventory.aggregate({
      where: { eventId: ev.id, status: SeatInventoryStatus.AVAILABLE },
      _min: { priceRwf: true },
    });
    const availCount = await this.prisma.ticketInventory.count({
      where: { eventId: ev.id, status: SeatInventoryStatus.AVAILABLE },
    });
    const totalCount = await this.prisma.ticketInventory.count({
      where: { eventId: ev.id },
    });

    return {
      ...ev,
      availability: {
        available: availCount,
        total: totalCount,
        startingPriceRwf: minPriceAgg._min.priceRwf ?? 10000,
      },
    };
  }

  async getSeatMap(slugOrId: string) {
    await this.expireStaleReservations();
    const ev = await this.prisma.event.findFirst({
      where: { OR: [{ id: slugOrId }, { slug: slugOrId }] },
      include: {
        category: true,
        venueConfiguration: true,
        ticketCategories: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!ev) throw new NotFoundException('Event not found');

    const sections = await this.prisma.seatingSection.findMany({
      where: { venueConfigurationId: ev.venueConfigurationId },
      include: {
        rows: {
          orderBy: { rowIndex: 'asc' },
          include: {
            seats: {
              orderBy: { seatNumber: 'asc' },
              include: {
                inventories: {
                  where: { eventId: ev.id },
                },
              },
            },
          },
        },
      },
      orderBy: { code: 'asc' },
    });

    const formattedSections = sections.map((sec) => {
      let availableCount = 0;
      let reservedCount = 0;
      let soldCount = 0;
      let minPrice = Infinity;

      const rows = sec.rows.map((r) => ({
        id: r.id,
        label: r.label,
        rowIndex: r.rowIndex,
        elevationY: r.elevationY,
        radiusZ: r.radiusZ,
        seats: r.seats.map((seat) => {
          const inv = seat.inventories[0];
          const status = seat.isBlocked ? 'BLOCKED' : (inv?.status ?? 'AVAILABLE');
          const priceRwf = inv?.priceRwf ?? sec.basePriceRwf;
          if (status === 'AVAILABLE') {
            availableCount++;
            if (priceRwf < minPrice) minPrice = priceRwf;
          } else if (status === 'RESERVED') {
            reservedCount++;
          } else if (status === 'SOLD') {
            soldCount++;
          }
          return {
            id: seat.id,
            inventoryId: inv?.id ?? null,
            seatNumber: seat.seatNumber,
            label: seat.label,
            isAccessible: seat.isAccessible,
            isBlocked: seat.isBlocked,
            localX: seat.localX,
            localY: seat.localY,
            localZ: seat.localZ,
            status,
            priceRwf,
          };
        }),
      }));

      return {
        id: sec.id,
        code: sec.code,
        name: sec.name,
        tier: sec.tier,
        areaSide: sec.areaSide,
        gateLabel: sec.gateLabel,
        basePriceRwf: sec.basePriceRwf,
        provisionalCapacity: sec.capacity,
        isAccessible: sec.isAccessible,
        isProvisional: sec.isProvisional,
        accessibilityNote: sec.accessibilityNote,
        posX: sec.posX,
        posY: sec.posY,
        posZ: sec.posZ,
        rotationY: sec.rotationY,
        availableSeats: availableCount,
        reservedSeats: reservedCount,
        occupiedSeats: soldCount,
        minPriceRwf: minPrice === Infinity ? sec.basePriceRwf : minPrice,
        rows,
      };
    });

    return {
      event: {
        id: ev.id,
        slug: ev.slug,
        title: ev.title,
        subtitle: ev.subtitle,
        startsAt: ev.startsAt,
        isDemonstration: ev.isDemonstration,
        layoutType: ev.venueConfiguration.layoutType as ArenaLayoutType,
        configurationName: ev.venueConfiguration.name,
        geometryNote: ev.venueConfiguration.geometryNote,
      },
      ticketCategories: ev.ticketCategories,
      sections: formattedSections,
    };
  }

  async findBestAvailable(
    slugOrId: string,
    query: { count?: number; maxPriceRwf?: number; tier?: string; areaSide?: string; accessible?: boolean }
  ) {
    const map = await this.getSeatMap(slugOrId);
    const needed = Math.min(Math.max(Number(query.count || 2), 1), 8);
    const maxPrice = query.maxPriceRwf ? Number(query.maxPriceRwf) : Infinity;

    const candidates: Array<{
      sectionId: string;
      sectionCode: string;
      sectionName: string;
      tier: string;
      seats: Array<{ inventoryId: string; seatId: string; label: string; rowLabel: string; seatNumber: number; priceRwf: number }>;
      totalPriceRwf: number;
      score: number;
    }> = [];

    for (const sec of map.sections) {
      if (query.tier && query.tier !== 'ANY' && sec.tier !== query.tier) continue;
      if (query.areaSide && query.areaSide !== 'ANY' && sec.areaSide !== query.areaSide) continue;
      if (query.accessible && !sec.isAccessible) continue;

      for (const row of sec.rows) {
        const eligible = row.seats.filter(
          (s) => s.status === 'AVAILABLE' && s.inventoryId && s.priceRwf <= maxPrice && (!query.accessible || s.isAccessible)
        );
        // Prefer contiguous seats in the same row
        for (let i = 0; i <= eligible.length - needed; i++) {
          const slice = eligible.slice(i, i + needed);
          const contiguous = slice.every((s, idx) => idx === 0 || s.seatNumber === slice[idx - 1].seatNumber + 1);
          if (contiguous) {
            const total = slice.reduce((acc, s) => acc + s.priceRwf, 0);
            const centerBonus = sec.code === '107' || sec.code === '117' || sec.tier === 'VIP' ? -15 : 0;
            candidates.push({
              sectionId: sec.id,
              sectionCode: sec.code,
              sectionName: sec.name,
              tier: sec.tier,
              seats: slice.map((s) => ({
                inventoryId: s.inventoryId!,
                seatId: s.id,
                label: s.label,
                rowLabel: row.label,
                seatNumber: s.seatNumber,
                priceRwf: s.priceRwf,
              })),
              totalPriceRwf: total,
              score: row.rowIndex * 10 + Math.abs(sec.posX) + centerBonus,
            });
          }
        }
      }
    }

    candidates.sort((a, b) => a.score - b.score);
    return {
      recommended: candidates[0] ?? null,
      alternatives: candidates.slice(1, 4),
    };
  }

  async createEvent(dto: CreateEventDto, actor: { userId: string; email: string; role: string }) {
    const venue = await this.prisma.venue.findFirst();
    if (!venue) throw new BadRequestException('Venue missing');

    const baseSlug = dto.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${baseSlug}-${Date.now().toString(36)}`;

    const created = await this.prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: {
          slug,
          title: dto.title.trim(),
          subtitle: dto.subtitle.trim(),
          description: dto.description.trim(),
          startsAt: new Date(dto.startsAt),
          endsAt: new Date(dto.endsAt),
          doorsOpenAt: new Date(dto.doorsOpenAt),
          posterUrl: dto.posterUrl.trim(),
          bannerUrl: dto.bannerUrl?.trim() ?? dto.posterUrl.trim(),
          organizer: dto.organizer?.trim() || 'BK Arena Events',
          featured: Boolean(dto.featured),
          isDemonstration: dto.isDemonstration ?? true,
          status: dto.status ?? EventStatus.DRAFT,
          categoryId: dto.categoryId,
          venueId: venue.id,
          venueConfigurationId: dto.venueConfigurationId,
        },
      });

      await tx.ticketCategory.createMany({
        data: [
          { eventId: event.id, slug: 'standard', name: 'Standard', priceMultiplier: 1.0, fixedSurchargeRwf: 0, sortOrder: 1 },
          { eventId: event.id, slug: 'vip', name: 'VIP Hospitality', priceMultiplier: 1.45, fixedSurchargeRwf: 5000, sortOrder: 2 },
          { eventId: event.id, slug: 'student', name: 'Student', priceMultiplier: 0.75, fixedSurchargeRwf: 0, sortOrder: 3 },
          { eventId: event.id, slug: 'child', name: 'Child', priceMultiplier: 0.6, fixedSurchargeRwf: 0, sortOrder: 4 },
          { eventId: event.id, slug: 'senior', name: 'Senior', priceMultiplier: 0.8, fixedSurchargeRwf: 0, sortOrder: 5 },
          { eventId: event.id, slug: 'accessible', name: 'Accessible', priceMultiplier: 0.8, fixedSurchargeRwf: 0, sortOrder: 6 },
        ],
      });

      const sections = await tx.seatingSection.findMany({
        where: { venueConfigurationId: dto.venueConfigurationId },
        include: { rows: { include: { seats: true } } },
      });

      const invRows: Array<{ eventId: string; seatId: string; status: SeatInventoryStatus; priceRwf: number }> = [];
      for (const sec of sections) {
        for (const row of sec.rows) {
          for (const seat of row.seats) {
            invRows.push({
              eventId: event.id,
              seatId: seat.id,
              status: seat.isBlocked ? SeatInventoryStatus.BLOCKED : SeatInventoryStatus.AVAILABLE,
              priceRwf: sec.basePriceRwf,
            });
          }
        }
      }
      if (invRows.length > 0) {
        await tx.ticketInventory.createMany({ data: invRows });
      }

      await tx.auditLog.create({
        data: {
          userId: actor.userId,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: 'CREATE_EVENT',
          resource: 'Event',
          resourceId: event.id,
          details: { title: event.title, status: event.status },
        },
      });

      return event;
    });

    return created;
  }

  async updateEvent(id: string, dto: UpdateEventDto, actor: { userId: string; email: string; role: string }) {
    const existing = await this.prisma.event.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Event not found');

    const updated = await this.prisma.event.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title.trim() }),
        ...(dto.subtitle !== undefined && { subtitle: dto.subtitle.trim() }),
        ...(dto.description !== undefined && { description: dto.description.trim() }),
        ...(dto.startsAt !== undefined && { startsAt: new Date(dto.startsAt) }),
        ...(dto.endsAt !== undefined && { endsAt: new Date(dto.endsAt) }),
        ...(dto.doorsOpenAt !== undefined && { doorsOpenAt: new Date(dto.doorsOpenAt) }),
        ...(dto.posterUrl !== undefined && { posterUrl: dto.posterUrl }),
        ...(dto.bannerUrl !== undefined && { bannerUrl: dto.bannerUrl }),
        ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
        ...(dto.organizer !== undefined && { organizer: dto.organizer.trim() }),
        ...(dto.featured !== undefined && { featured: dto.featured }),
        ...(dto.isDemonstration !== undefined && { isDemonstration: dto.isDemonstration }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
      include: { category: true, venueConfiguration: true, ticketCategories: true },
    });

    if (dto.ticketCategories && dto.ticketCategories.length > 0) {
      for (const tc of dto.ticketCategories) {
        await this.prisma.ticketCategory.updateMany({
          where: { id: tc.id, eventId: id },
          data: {
            ...(tc.name !== undefined && { name: tc.name.trim() }),
            ...(tc.priceMultiplier !== undefined && { priceMultiplier: Number(tc.priceMultiplier) }),
            ...(tc.fixedSurchargeRwf !== undefined && { fixedSurchargeRwf: Number(tc.fixedSurchargeRwf) }),
          },
        });
      }
    }

    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'UPDATE_EVENT',
        resource: 'Event',
        resourceId: id,
        details: dto as any,
      },
    });

    return updated;
  }

  async deleteEvent(id: string, actor: { userId: string; email: string; role: string }) {
    const bookings = await this.prisma.booking.count({ where: { eventId: id } });
    if (bookings > 0) {
      throw new BadRequestException('Cannot delete an event with existing bookings; unpublish/archive it instead.');
    }
    await this.prisma.event.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: {
        userId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'DELETE_EVENT',
        resource: 'Event',
        resourceId: id,
      },
    });
    return { deleted: true };
  }

  listCategories() {
    return this.prisma.eventCategory.findMany({ orderBy: { name: 'asc' } });
  }
}

@Controller('events')
export class EventsController {
  constructor(private eventsService: EventsService) {}

  @Get('categories')
  categories() {
    return this.eventsService.listCategories();
  }

  @Get()
  list(@Query('category') category?: string, @Query('search') search?: string) {
    return this.eventsService.listPublic({ category, search, includeDrafts: false });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EVENT_MANAGER', 'TICKETING_MANAGER', 'FINANCE_MANAGER', 'VENUE_MANAGER')
  @Get('admin/all')
  listAdmin(@Query('category') category?: string, @Query('search') search?: string) {
    return this.eventsService.listPublic({ category, search, includeDrafts: true });
  }

  @Get(':slugOrId')
  detail(@Param('slugOrId') slugOrId: string) {
    return this.eventsService.getBySlugOrId(slugOrId);
  }

  @Get(':slugOrId/seat-map')
  seatMap(@Param('slugOrId') slugOrId: string) {
    return this.eventsService.getSeatMap(slugOrId);
  }

  @Get(':slugOrId/best-available')
  bestAvailable(
    @Param('slugOrId') slugOrId: string,
    @Query('count') count?: string,
    @Query('maxPriceRwf') maxPriceRwf?: string,
    @Query('tier') tier?: string,
    @Query('areaSide') areaSide?: string,
    @Query('accessible') accessible?: string
  ) {
    return this.eventsService.findBestAvailable(slugOrId, {
      count: count ? Number(count) : undefined,
      maxPriceRwf: maxPriceRwf ? Number(maxPriceRwf) : undefined,
      tier,
      areaSide,
      accessible: accessible === 'true',
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EVENT_MANAGER')
  @Post()
  create(@Body() dto: CreateEventDto, @Req() req: any) {
    return this.eventsService.createEvent(dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EVENT_MANAGER')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateEventDto, @Req() req: any) {
    return this.eventsService.updateEvent(id, dto, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EVENT_MANAGER')
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.eventsService.deleteEvent(id, req.user);
  }
}

@Module({
  providers: [EventsService],
  controllers: [EventsController],
  exports: [EventsService],
})
export class EventsModule {}
