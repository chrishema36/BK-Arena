import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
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
import { BookingStatus, PaymentProvider, PaymentStatus, SeatInventoryStatus, TicketStatus } from '@bk-arena/database';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import * as crypto from 'crypto';
import { isValidRwandaOrIntlPhone } from '@bk-arena/shared';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.module';

const QR_SECRET =
  process.env.QR_SIGNING_SECRET || 'bk-arena-qr-hmac-secret-change-in-production-2026';

export function signTicketQr(ticketCode: string, eventId: string) {
  const sig = crypto
    .createHmac('sha256', QR_SECRET)
    .update(`${ticketCode}:${eventId}`)
    .digest('hex')
    .slice(0, 24);
  return {
    qrPayload: `BK1:${ticketCode}:${sig}`,
    qrSignature: sig,
  };
}

class CheckoutDto {
  @IsString()
  reservationId: string;

  @IsString()
  @MinLength(2)
  customerName: string;

  @IsEmail()
  customerEmail: string;

  @IsString()
  customerPhone: string;

  @IsString()
  customerCountry: string;

  @IsEnum(PaymentProvider)
  paymentProvider: PaymentProvider;

  @IsOptional()
  @IsString()
  payerAccountMask?: string;

  @IsOptional()
  @IsString()
  promoCode?: string;
}

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  private maskPhoneOrAccount(raw?: string) {
    if (!raw) return 'DEMO-ACCOUNT';
    const trimmed = raw.trim();
    if (trimmed.length <= 4) return '****';
    return `${trimmed.slice(0, 5)}***${trimmed.slice(-3)}`;
  }

  async checkout(dto: CheckoutDto) {
    if (!isValidRwandaOrIntlPhone(dto.customerPhone)) {
      throw new BadRequestException(
        'Please enter a valid Rwandan (+250 7XX XXX XXX) or international phone number starting with +'
      );
    }

    const reservation = await this.prisma.reservation.findUnique({
      where: { id: dto.reservationId },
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
    });

    if (!reservation) throw new NotFoundException('Reservation not found');
    if (reservation.status !== 'ACTIVE') {
      throw new ConflictException(`Reservation is ${reservation.status.toLowerCase()} and cannot be checked out.`);
    }
    if (reservation.expiresAt.getTime() < Date.now()) {
      throw new ConflictException('Your temporary seat hold has expired. Please re-select your seats.');
    }
    if (reservation.items.length === 0) {
      throw new BadRequestException('Reservation contains no seats');
    }

    let promoRecord: { id: string; discountPercent: number; code: string } | null = null;
    if (dto.promoCode?.trim()) {
      const foundPromo = await this.prisma.promotion.findUnique({
        where: { code: dto.promoCode.trim().toUpperCase() },
      });
      if (!foundPromo || !foundPromo.isActive) {
        throw new BadRequestException('Invalid or inactive promotion code');
      }
      if (foundPromo.usedCount >= foundPromo.maxUses) {
        throw new BadRequestException('Promotion code redemption limit reached');
      }
      promoRecord = {
        id: foundPromo.id,
        discountPercent: foundPromo.discountPercent,
        code: foundPromo.code,
      };
    }

    const subtotalRwf = reservation.items.reduce((sum, item) => sum + item.unitPriceRwf, 0);
    const discountRwf = promoRecord
      ? Math.round((subtotalRwf * promoRecord.discountPercent) / 100)
      : 0;
    const totalRwf = Math.max(subtotalRwf - discountRwf, 0);

    const bookingReference = `BKA-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const result = await this.prisma.$transaction(async (tx) => {
      // Transition every reserved seat atomically to SOLD
      for (const item of reservation.items) {
        const updated = await tx.ticketInventory.updateMany({
          where: { id: item.inventoryId, status: SeatInventoryStatus.RESERVED },
          data: { status: SeatInventoryStatus.SOLD, version: { increment: 1 } },
        });
        if (updated.count === 0) {
          throw new ConflictException('A held seat is no longer reserved. Please restart seat selection.');
        }
      }

      await tx.reservation.update({
        where: { id: reservation.id },
        data: { status: 'CONVERTED' },
      });

      if (promoRecord) {
        await tx.promotion.update({
          where: { id: promoRecord.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      const booking = await tx.booking.create({
        data: {
          bookingReference,
          eventId: reservation.eventId,
          reservationId: reservation.id,
          promotionId: promoRecord?.id ?? null,
          customerName: dto.customerName.trim(),
          customerEmail: dto.customerEmail.toLowerCase().trim(),
          customerPhone: dto.customerPhone.trim(),
          customerCountry: dto.customerCountry.trim(),
          currency: 'RWF',
          subtotalRwf,
          discountRwf,
          totalRwf,
          status: BookingStatus.CONFIRMED,
          isDemo: true,
        },
      });

      const tickets = [];
      for (const item of reservation.items) {
        const ticketCode = `BKA-TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const { qrPayload, qrSignature } = signTicketQr(ticketCode, reservation.eventId);

        const sec = item.inventory.seat.row.section;
        const row = item.inventory.seat.row;

        const ticket = await tx.ticket.create({
          data: {
            ticketCode,
            bookingId: booking.id,
            inventoryId: item.inventoryId,
            ticketCategoryId: item.ticketCategoryId,
            holderName: dto.customerName.trim(),
            sectionName: sec.name,
            rowLabel: row.label,
            seatNumber: item.inventory.seat.seatNumber,
            gateLabel: sec.gateLabel,
            priceRwf: item.unitPriceRwf,
            qrPayload,
            qrSignature,
            status: TicketStatus.VALID,
          },
          include: { ticketCategory: true },
        });
        tickets.push(ticket);
      }

      const payment = await tx.payment.create({
        data: {
          bookingId: booking.id,
          provider: dto.paymentProvider,
          amountRwf: totalRwf,
          currency: 'RWF',
          status: PaymentStatus.SIMULATED_SUCCESS,
          isDemo: true,
          providerReference: `${dto.paymentProvider.split('_')[0]}-DEMO-${crypto
            .randomBytes(4)
            .toString('hex')
            .toUpperCase()}`,
          payerPhoneOrMask: this.maskPhoneOrAccount(dto.payerAccountMask || dto.customerPhone),
          metadata: {
            demoNotice: 'Simulated demo payment environment — no real monetary charge processed',
            promoApplied: promoRecord?.code ?? null,
          },
        },
      });

      await tx.notification.create({
        data: {
          bookingId: booking.id,
          channel: 'EMAIL_PLACEHOLDER',
          recipient: booking.customerEmail,
          subject: `[DEMO] BK Arena Digital Tickets · ${bookingReference}`,
          body: `Simulated email confirmation queued for ${booking.customerName} (${tickets.length} ticket(s), total RWF ${totalRwf.toLocaleString('en-US')}).`,
          status: 'LOGGED_PLACEHOLDER',
        },
      });

      await tx.auditLog.create({
        data: {
          actorEmail: booking.customerEmail,
          actorRole: 'GUEST_CHECKOUT',
          action: 'DEMO_CHECKOUT_CONFIRMED',
          resource: 'Booking',
          resourceId: booking.id,
          details: {
            bookingReference,
            provider: dto.paymentProvider,
            totalRwf,
            ticketCount: tickets.length,
          },
        },
      });

      return {
        booking,
        event: reservation.event,
        tickets,
        payment,
        demoPaymentDisclaimer:
          'DEMO MODE: Payment simulated cleanly for verification. No real MTN MoMo, Airtel Money, or card charge occurred.',
      };
    });

    return result;
  }

  async lookupBookings(params: { reference?: string; email?: string }) {
    if (!params.reference && !params.email) {
      throw new BadRequestException('Provide either bookingReference or email');
    }
    return this.prisma.booking.findMany({
      where: {
        ...(params.reference ? { bookingReference: params.reference.trim().toUpperCase() } : {}),
        ...(params.email ? { customerEmail: params.email.toLowerCase().trim() } : {}),
      },
      include: {
        event: { include: { category: true, venue: true } },
        tickets: { include: { ticketCategory: true }, orderBy: { createdAt: 'asc' } },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listAdmin(search?: string) {
    return this.prisma.booking.findMany({
      where: search?.trim()
        ? {
            OR: [
              { bookingReference: { contains: search.trim(), mode: 'insensitive' } },
              { customerName: { contains: search.trim(), mode: 'insensitive' } },
              { customerEmail: { contains: search.trim(), mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: {
        event: { select: { id: true, title: true, startsAt: true } },
        tickets: true,
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
    });
  }

  async cancelBooking(id: string, actor: { userId: string; email: string; role: string }) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: { tickets: true, payments: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status === BookingStatus.CANCELLED || booking.status === BookingStatus.REFUNDED) {
      throw new BadRequestException('Booking already cancelled or refunded');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.booking.update({ where: { id }, data: { status: BookingStatus.CANCELLED } });
      await tx.ticket.updateMany({
        where: { bookingId: id },
        data: { status: TicketStatus.CANCELLED },
      });
      for (const t of booking.tickets) {
        await tx.ticketInventory.updateMany({
          where: { id: t.inventoryId, status: SeatInventoryStatus.SOLD },
          data: { status: SeatInventoryStatus.AVAILABLE, version: { increment: 1 } },
        });
      }
      await tx.auditLog.create({
        data: {
          userId: actor.userId,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: 'CANCEL_BOOKING',
          resource: 'Booking',
          resourceId: id,
          details: { bookingReference: booking.bookingReference },
        },
      });
    });

    return { cancelled: true, bookingReference: booking.bookingReference };
  }

  async refundBooking(id: string, actor: { userId: string; email: string; role: string }) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: { tickets: true, payments: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status === BookingStatus.REFUNDED) {
      throw new BadRequestException('Booking already refunded');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.booking.update({ where: { id }, data: { status: BookingStatus.REFUNDED } });
      await tx.ticket.updateMany({
        where: { bookingId: id },
        data: { status: TicketStatus.REFUNDED },
      });
      await tx.payment.updateMany({
        where: { bookingId: id },
        data: { status: PaymentStatus.REFUNDED, refundedAt: new Date() },
      });
      for (const t of booking.tickets) {
        await tx.ticketInventory.updateMany({
          where: { id: t.inventoryId, status: SeatInventoryStatus.SOLD },
          data: { status: SeatInventoryStatus.AVAILABLE, version: { increment: 1 } },
        });
      }
      await tx.auditLog.create({
        data: {
          userId: actor.userId,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: 'DEMO_REFUND_BOOKING',
          resource: 'Booking',
          resourceId: id,
          details: { bookingReference: booking.bookingReference, amountRwf: booking.totalRwf },
        },
      });
    });

    return { refunded: true, bookingReference: booking.bookingReference };
  }

  async reissueBookingTickets(id: string, actor: { userId: string; email: string; role: string }) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: { tickets: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== BookingStatus.CONFIRMED) {
      throw new BadRequestException('Only confirmed bookings can reissue tickets');
    }

    const updatedTickets = await this.prisma.$transaction(async (tx) => {
      const list = [];
      for (const t of booking.tickets) {
        const newCode = `BKA-TKT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const { qrPayload, qrSignature } = signTicketQr(newCode, booking.eventId);
        const upd = await tx.ticket.update({
          where: { id: t.id },
          data: { ticketCode: newCode, qrPayload, qrSignature, status: TicketStatus.VALID, checkedInAt: null },
        });
        list.push(upd);
      }
      await tx.auditLog.create({
        data: {
          userId: actor.userId,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: 'REISSUE_TICKETS',
          resource: 'Booking',
          resourceId: id,
          details: { count: list.length },
        },
      });
      return list;
    });

    return { reissued: true, tickets: updatedTickets };
  }
}

@Controller('bookings')
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  @Post('checkout')
  checkout(@Body() dto: CheckoutDto) {
    return this.bookingsService.checkout(dto);
  }

  @Get('lookup')
  lookup(@Query('reference') reference?: string, @Query('email') email?: string) {
    return this.bookingsService.lookupBookings({ reference, email });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('TICKETING_MANAGER', 'FINANCE_MANAGER', 'EVENT_MANAGER')
  @Get('admin')
  adminList(@Query('search') search?: string) {
    return this.bookingsService.listAdmin(search);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('TICKETING_MANAGER')
  @Post('admin/:id/cancel')
  cancel(@Param('id') id: string, @Req() req: any) {
    return this.bookingsService.cancelBooking(id, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('FINANCE_MANAGER', 'TICKETING_MANAGER')
  @Post('admin/:id/refund')
  refund(@Param('id') id: string, @Req() req: any) {
    return this.bookingsService.refundBooking(id, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('TICKETING_MANAGER')
  @Post('admin/:id/reissue')
  reissue(@Param('id') id: string, @Req() req: any) {
    return this.bookingsService.reissueBookingTickets(id, req.user);
  }
}

@Module({
  providers: [BookingsService],
  controllers: [BookingsController],
  exports: [BookingsService],
})
export class BookingsModule {}
