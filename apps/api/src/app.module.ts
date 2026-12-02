import { Controller, Get, Module } from '@nestjs/common';
import { AnalyticsModule } from './analytics/analytics.module';
import { AuthModule } from './auth/auth.module';
import { BookingsModule } from './bookings/bookings.module';
import { EventsModule } from './events/events.module';
import { PrismaModule, PrismaService } from './prisma/prisma.module';
import { PromotionsModule } from './promotions/promotions.module';
import { ReservationsModule } from './reservations/reservations.module';
import { SeatingModule } from './seating/seating.module';
import { SponsorsModule } from './sponsors/sponsors.module';
import { TicketsModule } from './tickets/tickets.module';
import { VenuesModule } from './venues/venues.module';

@Controller('health')
class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return {
      status: 'ok',
      service: 'bk-arena-api',
      venue: 'BK Arena Kigali',
      timestamp: new Date().toISOString(),
    };
  }
}

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    VenuesModule,
    EventsModule,
    SeatingModule,
    ReservationsModule,
    BookingsModule,
    TicketsModule,
    SponsorsModule,
    PromotionsModule,
    AnalyticsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
