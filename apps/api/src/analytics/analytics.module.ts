import { Controller, Get, Header, Injectable, Module, Query, UseGuards } from '@nestjs/common';
import { BookingStatus, EventStatus, SeatInventoryStatus, TicketStatus } from '@bk-arena/database';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.module';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getOverview() {
    const now = new Date();
    const [
      totalEvents,
      upcomingEvents,
      invGroups,
      bookingsCount,
      revenueAgg,
      checkedInCount,
      recentBookings,
      events,
      ticketsByCat,
    ] = await Promise.all([
      this.prisma.event.count(),
      this.prisma.event.count({ where: { status: EventStatus.PUBLISHED, startsAt: { gte: now } } }),
      this.prisma.ticketInventory.groupBy({ by: ['status'], _count: true }),
      this.prisma.booking.count({ where: { status: BookingStatus.CONFIRMED } }),
      this.prisma.booking.aggregate({
        where: { status: BookingStatus.CONFIRMED },
        _sum: { totalRwf: true },
      }),
      this.prisma.ticket.count({ where: { status: TicketStatus.USED } }),
      this.prisma.booking.findMany({
        include: {
          event: { select: { title: true } },
          payments: true,
          tickets: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.event.findMany({
        include: { category: true, venueConfiguration: true },
        orderBy: { startsAt: 'asc' },
      }),
      this.prisma.ticket.findMany({
        where: { booking: { status: BookingStatus.CONFIRMED } },
        include: { ticketCategory: true },
      }),
    ]);

    const invMap: Record<string, number> = { AVAILABLE: 0, RESERVED: 0, SOLD: 0, BLOCKED: 0 };
    invGroups.forEach((g) => {
      invMap[g.status] = g._count;
    });

    const salesByEvent = await Promise.all(
      events.map(async (ev) => {
        const [evInv, evRev] = await Promise.all([
          this.prisma.ticketInventory.groupBy({
            by: ['status'],
            where: { eventId: ev.id },
            _count: true,
          }),
          this.prisma.booking.aggregate({
            where: { eventId: ev.id, status: BookingStatus.CONFIRMED },
            _sum: { totalRwf: true },
            _count: true,
          }),
        ]);
        let sold = 0;
        let total = 0;
        evInv.forEach((r) => {
          total += r._count;
          if (r.status === SeatInventoryStatus.SOLD) sold = r._count;
        });
        return {
          eventId: ev.id,
          title: ev.title,
          category: ev.category.name,
          layoutType: ev.venueConfiguration.layoutType,
          soldSeats: sold,
          totalSeats: total,
          occupancyPercent: total > 0 ? Math.round((sold / total) * 1000) / 10 : 0,
          bookings: evRev._count,
          revenueRwf: evRev._sum.totalRwf ?? 0,
        };
      })
    );

    const catRevMap = new Map<string, { categoryName: string; count: number; revenueRwf: number }>();
    ticketsByCat.forEach((t) => {
      const key = t.ticketCategory.name;
      const cur = catRevMap.get(key) ?? { categoryName: key, count: 0, revenueRwf: 0 };
      cur.count += 1;
      cur.revenueRwf += t.priceRwf;
      catRevMap.set(key, cur);
    });

    return {
      kpis: {
        totalEvents,
        upcomingEvents,
        ticketsSold: invMap.SOLD,
        availableTickets: invMap.AVAILABLE,
        reservedTickets: invMap.RESERVED,
        revenueRwf: revenueAgg._sum.totalRwf ?? 0,
        confirmedBookings: bookingsCount,
        attendanceCheckedIn: checkedInCount,
      },
      salesByEvent,
      revenueByCategory: Array.from(catRevMap.values()),
      recentTransactions: recentBookings.map((b) => ({
        id: b.id,
        bookingReference: b.bookingReference,
        customerName: b.customerName,
        customerEmail: b.customerEmail,
        eventTitle: b.event.title,
        ticketCount: b.tickets.length,
        totalRwf: b.totalRwf,
        status: b.status,
        provider: b.payments[0]?.provider ?? 'DEMO',
        isDemo: b.isDemo,
        createdAt: b.createdAt,
      })),
    };
  }

  async exportBookingsCsv() {
    const bookings = await this.prisma.booking.findMany({
      include: { event: true, tickets: true, payments: true },
      orderBy: { createdAt: 'desc' },
    });
    const header = [
      'BookingReference',
      'Event',
      'CustomerName',
      'Email',
      'Phone',
      'Country',
      'Tickets',
      'TotalRWF',
      'Status',
      'Provider',
      'IsDemo',
      'CreatedAt',
    ].join(',');
    const rows = bookings.map((b) =>
      [
        b.bookingReference,
        `"${b.event.title.replace(/"/g, '""')}"`,
        `"${b.customerName.replace(/"/g, '""')}"`,
        b.customerEmail,
        b.customerPhone,
        b.customerCountry,
        b.tickets.length,
        b.totalRwf,
        b.status,
        b.payments[0]?.provider ?? 'DEMO',
        b.isDemo,
        b.createdAt.toISOString(),
      ].join(',')
    );
    return [header, ...rows].join('\n');
  }

  async listAuditLogs(limit = 100) {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 250),
    });
  }
}

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Roles('SUPER_ADMIN', 'EVENT_MANAGER', 'TICKETING_MANAGER', 'FINANCE_MANAGER', 'VENUE_MANAGER')
  @Get('overview')
  overview() {
    return this.analyticsService.getOverview();
  }

  @Roles('FINANCE_MANAGER', 'TICKETING_MANAGER', 'EVENT_MANAGER')
  @Get('export/csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename="bk-arena-bookings-report.csv"')
  exportCsv() {
    return this.analyticsService.exportBookingsCsv();
  }

  @Roles('SUPER_ADMIN', 'FINANCE_MANAGER', 'TICKETING_MANAGER')
  @Get('audit-logs')
  auditLogs(@Query('limit') limit?: string) {
    return this.analyticsService.listAuditLogs(limit ? Number(limit) : 100);
  }
}

@Module({
  providers: [AnalyticsService],
  controllers: [AnalyticsController],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
