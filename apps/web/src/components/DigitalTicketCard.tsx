import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Calendar, MapPin, Printer, ShieldCheck } from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import { useTranslation } from '../utils/i18n';

interface DigitalTicketCardProps {
  ticket: {
    id: string;
    ticketCode: string;
    holderName: string;
    sectionName: string;
    rowLabel: string;
    seatNumber: number;
    gateLabel: string;
    priceRwf: number;
    qrPayload: string;
    status: string;
    ticketCategory?: { name: string };
  };
  event: {
    title: string;
    startsAt: string;
    posterUrl?: string;
    isDemonstration?: boolean;
  };
  bookingReference: string;
}

export function DigitalTicketCard({
  ticket,
  event,
  bookingReference,
}: DigitalTicketCardProps) {
  const { t, locale } = useTranslation();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    QRCode.toDataURL(ticket.qrPayload, {
      width: 240,
      margin: 1,
      color: { dark: '#071426', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [ticket.qrPayload]);

  const dateLabel = new Date(event.startsAt).toLocaleString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <article className="rounded-3xl overflow-hidden border border-white/15 bg-gradient-to-br from-[#0B1C34] to-[#071426] shadow-2xl print:border-slate-300 print:bg-white print:text-black">
      {/* Header Poster Strip */}
      <div className="relative h-28 bg-[#102C54] overflow-hidden flex items-end p-4">
        {event.posterUrl && (
          <img
            src={event.posterUrl}
            alt={event.title}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-[#071426]/65 to-transparent" />
        <div className="relative z-10 flex items-center justify-between w-full gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/brand/bk-arena-logo-white.png"
              alt="BK Arena"
              className="h-6 w-auto object-contain"
            />
            {event.isDemonstration && (
              <span className="px-2 py-0.5 rounded-full bg-[#E9B94B]/20 border border-[#E9B94B]/50 text-[10px] font-bold text-[#E9B94B]">
                DEMO TICKET
              </span>
            )}
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
              ticket.status === 'VALID'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                : ticket.status === 'USED'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-400/40'
                : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
            }`}
          >
            {ticket.status}
          </span>
        </div>
      </div>

      {/* Main Ticket Body */}
      <div className="p-5 grid sm:grid-cols-12 gap-5 items-center">
        <div className="sm:col-span-8 space-y-3">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-[#E9B94B] font-semibold">
              {ticket.ticketCategory?.name || 'Standard'} Admission
            </p>
            <h3 className="text-lg font-extrabold text-white print:text-black leading-snug">
              {event.title}
            </h3>
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300 print:text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#38BDF8]" />
              {dateLabel}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#E9B94B]" />
              BK Arena · KG 17 Ave, Kigali
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
            <div className="bg-white/5 rounded-xl p-2.5">
              <span className="block text-[10px] uppercase text-slate-400">Section</span>
              <span className="text-sm font-bold text-white print:text-black">
                {ticket.sectionName}
              </span>
            </div>
            <div className="bg-white/5 rounded-xl p-2.5">
              <span className="block text-[10px] uppercase text-slate-400">Row / Seat</span>
              <span className="text-sm font-bold text-white print:text-black">
                {ticket.rowLabel} · #{ticket.seatNumber}
              </span>
            </div>
            <div className="bg-white/5 rounded-xl p-2.5">
              <span className="block text-[10px] uppercase text-slate-400">Price</span>
              <span className="text-sm font-bold text-[#E9B94B]">{formatRWF(ticket.priceRwf)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
            <span>
              Gate: <strong className="text-slate-200">{ticket.gateLabel}</strong>
            </span>
            <span>
              Booking: <strong className="font-mono text-slate-200">{bookingReference}</strong>
            </span>
            <span>
              Holder: <strong className="text-slate-200">{ticket.holderName}</strong>
            </span>
          </div>
        </div>

        {/* Cryptographic QR Code */}
        <div className="sm:col-span-4 flex flex-col items-center justify-center bg-white rounded-2xl p-3 text-center">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR ${ticket.ticketCode}`} className="w-36 h-36" />
          ) : (
            <div className="w-36 h-36 bg-slate-200 animate-pulse rounded-xl" />
          )}
          <span className="mt-1.5 font-mono text-[10px] font-bold text-[#071426] tracking-wider">
            {ticket.ticketCode}
          </span>
          <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#1457A6] mt-0.5">
            <ShieldCheck className="w-3 h-3" /> {t.tickets.dbVerified}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="no-print px-5 py-3 bg-white/5 border-t border-white/10 flex items-center justify-between text-xs">
        <span className="text-slate-400 font-mono truncate">{ticket.qrPayload}</span>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-white font-semibold shrink-0"
        >
          <Printer className="w-3.5 h-3.5" /> {t.tickets.printPdf}
        </button>
      </div>
    </article>
  );
}
