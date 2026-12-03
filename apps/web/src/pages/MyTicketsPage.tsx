import { FormEvent, useState } from 'react';
import { QrCode, Search, ShieldCheck, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';
import { DigitalTicketCard } from '../components/DigitalTicketCard';
import { Footer } from '../components/Footer';

export function MyTicketsPage() {
  const { setCameraStage } = useArenaStore();
  const { t } = useTranslation();

  const [query, setQuery] = useState('BKA-DEMO-2027-0001');
  const [bookings, setBookings] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const [verifyPayload, setVerifyPayload] = useState('');
  const [verifyResult, setVerifyResult] = useState<any | null>(null);
  const [verifying, setVerifying] = useState(false);

  const handleLookup = async (e?: FormEvent) => {
    e?.preventDefault();
    setCameraStage('HERO_AERIAL');
    if (!query.trim()) return;
    setLookupError('');
    setSearching(true);
    try {
      const isEmail = query.includes('@');
      const res = await api.lookupBookings(
        isEmail ? { email: query.trim() } : { reference: query.trim() }
      );
      setBookings(res);
      if (res.length === 0) {
        setLookupError('No bookings matched that reference or email.');
      }
    } catch (err: any) {
      setLookupError(err.message);
    } finally {
      setSearching(false);
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (!verifyPayload.trim()) return;
    setVerifying(true);
    try {
      const res = await api.verifyTicketPreview(verifyPayload.trim());
      setVerifyResult(res);
    } catch (err: any) {
      setVerifyResult({ valid: false, message: err.message });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="relative z-20 min-h-screen pointer-events-auto bg-[#071426]/90 backdrop-blur-md flex flex-col justify-between">
      <div className="pt-24 pb-16 px-4 sm:px-8 max-w-5xl w-full mx-auto space-y-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#E9B94B]">
            {t.tickets.kicker}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-1">
            {t.tickets.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">{t.tickets.subtitle}</p>
        </div>

        <form onSubmit={handleLookup} className="glass-panel rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.tickets.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-6 py-2.5 rounded-xl bg-[#1457A6] hover:bg-[#1968C4] text-xs font-bold text-white"
          >
            {searching ? t.tickets.searching : t.tickets.findBtn}
          </button>
        </form>

        {lookupError && <p className="text-xs text-amber-300 font-semibold">{lookupError}</p>}

        {bookings.map((b) => (
          <div key={b.id} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 px-2">
              <div>
                <span className="text-xs font-mono text-[#E9B94B] font-bold">
                  {b.bookingReference}
                </span>
                <span className="text-xs text-slate-400 ml-3">
                  {b.customerName} ({b.customerEmail})
                </span>
              </div>
              <span className="text-xs font-bold text-slate-300">Status: {b.status}</span>
            </div>

            {b.tickets.map((tk: any) => (
              <DigitalTicketCard
                key={tk.id}
                ticket={tk}
                event={b.event}
                bookingReference={b.bookingReference}
              />
            ))}
          </div>
        ))}

        {/* Public Cryptographic QR Payload Verifier */}
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-[#E9B94B]" />
            <h2 className="text-lg font-extrabold text-white">{t.tickets.verifyTitle}</h2>
          </div>
          <p className="text-xs text-slate-300">{t.tickets.verifyDesc}</p>

          <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={verifyPayload}
              onChange={(e) => setVerifyPayload(e.target.value)}
              placeholder="BK1:BKA-TKT-DEMO-1001:... or BKA-TKT-DEMO-1001"
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm font-mono text-white focus:border-[#38BDF8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={verifying}
              className="px-6 py-2.5 rounded-xl bg-[#E9B94B] text-[#071426] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              {verifying ? t.tickets.checking : t.tickets.verifyBtn}
            </button>
          </form>

          {verifyResult && (
            <div
              className={`rounded-2xl p-4 border flex items-start gap-3 ${
                verifyResult.valid
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                  : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
              }`}
            >
              {verifyResult.valid ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
              )}
              <div className="text-xs space-y-1">
                <p className="font-bold uppercase tracking-wider">{verifyResult.reason}</p>
                <p>{verifyResult.message}</p>
                {verifyResult.ticket && (
                  <p className="text-slate-300">
                    {verifyResult.ticket.sectionName} · Row {verifyResult.ticket.rowLabel} Seat{' '}
                    {verifyResult.ticket.seatNumber} ({verifyResult.ticket.holderName})
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
