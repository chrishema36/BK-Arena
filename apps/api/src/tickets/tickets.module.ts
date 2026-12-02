import {
  BadRequestException,
  Body,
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
import { TicketStatus } from '@bk-arena/database';
import { IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/roles.guard';
import { signTicketQr } from '../bookings/bookings.module';
import { PrismaService } from '../prisma/prisma.module';

class VerifyQrDto {
  @IsString()
  qrPayloadOrCode: string;

  @IsOptional()
  @IsString()
  markCheckedIn?: string;
}

@Injectable()
export class TicketsService {
  constructor(private prisma: PrismaService) {}

  async getTicketByCode(ticketCode: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { ticketCode: ticketCode.trim().toUpperCase() },
      include: {
        ticketCategory: true,
        booking: {
          include: {
            event: { include: { category: true, venue: true } },
            payments: true,
          },
        },
      },
    });
    if (!ticket) throw new NotFoundException('Ticket not found');
    return ticket;
  }

  async verifyAndOptionallyCheckIn(
    qrPayloadOrCode: string,
    checkIn: boolean,
    actor?: { userId?: string; email?: string; role?: string }
  ) {
    const raw = qrPayloadOrCode.trim();
    if (!raw) throw new BadRequestException('Empty QR payload or ticket code');

    let ticketCode = raw;
    let suppliedSig: string | null = null;
    if (raw.startsWith('BK1:')) {
      const parts = raw.split(':');
      if (parts.length !== 3) {
        return {
          valid: false,
          reason: 'MALFORMED_QR_PAYLOAD',
          message: 'QR format invalid (expected BK1:<ticketCode>:<signature>).',
        };
      }
      ticketCode = parts[1];
      suppliedSig = parts[2];
    }

    const ticket = await this.prisma.ticket.findUnique({
      where: { ticketCode: ticketCode.toUpperCase() },
      include: {
        ticketCategory: true,
        booking: {
          include: {
            event: { include: { venue: true, category: true } },
          },
        },
      },
    });

    if (!ticket) {
      return {
        valid: false,
        reason: 'NOT_FOUND_IN_DATABASE',
        message: 'Ticket code does not exist in BK Arena database.',
      };
    }

    // Cryptographic signature verification
    const expected = signTicketQr(ticket.ticketCode, ticket.booking.eventId);
    if (suppliedSig && suppliedSig !== expected.qrSignature) {
      return {
        valid: false,
        reason: 'SIGNATURE_MISMATCH',
        message: 'QR cryptographic signature failed verification (possible forged ticket).',
      };
    }
    if (ticket.qrSignature !== expected.qrSignature) {
      return {
        valid: false,
        reason: 'SIGNATURE_REVOKED',
        message: 'Ticket signature mismatch against database record.',
      };
    }

    if (ticket.status === TicketStatus.CANCELLED || ticket.status === TicketStatus.REFUNDED) {
      return {
        valid: false,
        reason: `TICKET_${ticket.status}`,
        message: `Ticket has been ${ticket.status.toLowerCase()} and is denied entry.`,
        ticket,
      };
    }

    if (ticket.status === TicketStatus.USED) {
      return {
        valid: false,
        reason: 'ALREADY_SCANNED',
        message: `Ticket already checked in at ${ticket.checkedInAt?.toISOString() ?? 'earlier time'}.`,
        ticket,
      };
    }

    if (checkIn) {
      const updated = await this.prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          status: TicketStatus.USED,
          checkedInAt: new Date(),
          checkedInBy: actor?.email ?? 'gate-terminal',
        },
        include: {
          ticketCategory: true,
          booking: { include: { event: true } },
        },
      });

      await this.prisma.auditLog.create({
        data: {
          userId: actor?.userId ?? null,
          actorEmail: actor?.email ?? 'gate-scanner@bkarena.rw',
          actorRole: actor?.role ?? 'GATE_STAFF',
          action: 'GATE_CHECK_IN',
          resource: 'Ticket',
          resourceId: ticket.id,
          details: { ticketCode: ticket.ticketCode, gate: ticket.gateLabel },
        },
      });

      return {
        valid: true,
        checkedIn: true,
        reason: 'VERIFIED_AND_CHECKED_IN',
        message: `Entry approved — ${updated.sectionName}, Row ${updated.rowLabel}, Seat ${updated.seatNumber}.`,
        ticket: updated,
      };
    }

    return {
      valid: true,
      checkedIn: false,
      reason: 'VALID_UNUSED',
      message: `Valid ticket verified in database — ready for ${ticket.gateLabel}.`,
      ticket,
    };
  }

  async searchTicketsAdmin(q?: string) {
    return this.prisma.ticket.findMany({
      where: q?.trim()
        ? {
            OR: [
              { ticketCode: { contains: q.trim(), mode: 'insensitive' } },
              { holderName: { contains: q.trim(), mode: 'insensitive' } },
              { booking: { bookingReference: { contains: q.trim(), mode: 'insensitive' } } },
            ],
          }
        : undefined,
      include: {
        ticketCategory: true,
        booking: {
          select: { bookingReference: true, customerEmail: true, status: true, event: { select: { title: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
    });
  }
}

@Controller('tickets')
export class TicketsController {
  constructor(private ticketsService: TicketsService) {}

  @Get(':code')
  getOne(@Param('code') code: string) {
    return this.ticketsService.getTicketByCode(code);
  }

  // Public read-only verification preview (never marks checked in without Gate/Admin auth)
  @Post('verify-preview')
  verifyPreview(@Body() dto: VerifyQrDto) {
    return this.ticketsService.verifyAndOptionallyCheckIn(dto.qrPayloadOrCode, false);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('GATE_STAFF', 'TICKETING_MANAGER', 'EVENT_MANAGER')
  @Post('gate-scan')
  gateScan(@Body() dto: VerifyQrDto, @Req() req: any) {
    const shouldCheckIn = dto.markCheckedIn !== 'false';
    return this.ticketsService.verifyAndOptionallyCheckIn(dto.qrPayloadOrCode, shouldCheckIn, req.user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('TICKETING_MANAGER', 'GATE_STAFF', 'FINANCE_MANAGER')
  @Get('admin/list')
  listAdmin(@Query('q') q?: string) {
    return this.ticketsService.searchTicketsAdmin(q);
  }
}

@Module({
  providers: [TicketsService],
  controllers: [TicketsController],
  exports: [TicketsService],
})
export class TicketsModule {}
