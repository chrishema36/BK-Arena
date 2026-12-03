import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Mail,
  ShieldCheck,
  Smartphone,
  Building2,
} from 'lucide-react';
import { formatRWF, isValidRwandaOrIntlPhone, PaymentMethodProvider } from '@bk-arena/shared';
import { api } from '../services/api';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';
import { DigitalTicketCard } from '../components/DigitalTicketCard';
import { Footer } from '../components/Footer';

const PAYMENT_PROVIDERS: Array<{
  id: PaymentMethodProvider;
  label: string;
  sub: string;
  icon: any;
}> = [
  {
    id: 'MTN_MOMO_DEMO',
    label: 'MTN Mobile Money (Demo)',
    sub: 'Simulated +250 78X / 79X MoMo prompt adapter',
    icon: Smartphone,
  },
  {
    id: 'AIRTEL_MONEY_DEMO',
    label: 'Airtel Money (Demo)',
    sub: 'Simulated +250 72X / 73X Airtel Money adapter',
    icon: Smartphone,
  },
  {
    id: 'BANK_CARD_DEMO',
    label: 'Bank Card (Demo)',
    sub: 'Simulated Visa / Mastercard test flow (no real card entry)',
    icon: CreditCard,
  },
  {
    id: 'BANK_TRANSFER_DEMO',
    label: 'Bank Transfer / Corporate (Demo)',
    sub: 'Simulated Rwanda Interbank settlement reference',
    icon: Building2,
  },
];

export function CheckoutPage() {
  const navigate = useNavigate();
  const { basket, reservationId, activeEvent, setBasket, pushToast } = useArenaStore();
  const { t } = useTranslation();
  const { checkoutFormData } = useArenaStore();

  const [fullName, setFullName] = useState(checkoutFormData.name || '');
  const [email, setEmail] = useState(checkoutFormData.email || '');
  const [phone, setPhone] = useState(checkoutFormData.phone || '+250');
  const [country, setCountry] = useState('Rwanda');
  const [provider, setProvider] = useState<PaymentMethodProvider>('MTN_MOMO_DEMO');
  const [promoCode, setPromoCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<any | null>(null);

  const subtotal = basket.reduce((acc, item) => acc + item.unitPriceRwf, 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!reservationId || basket.length === 0) {
      setError('No active seat reservation found. Please choose seats first.');
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isValidRwandaOrIntlPhone(phone)) {
      setError('Enter a valid Rwandan (+2507XXXXXXXX) or international (+...) phone number.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.checkout({
        reservationId,
        customerName: fullName.trim(),
        customerEmail: email.trim(),
        customerPhone: phone.trim(),
        customerCountry: country.trim(),
        paymentProvider: provider,
        payerAccountMask: phone.trim(),
        promoCode: promoCode.trim() || undefined,
      });

      setConfirmation(res);
      setBasket([], null, null);
      pushToast({
        type: 'success',
        title: `Booking Confirmed: ${res.booking.bookingReference}`,
        detail: `${res.tickets.length} digital QR ticket(s) issued in Demo Mode.`,
      });
    } catch (err: any) {
      setError(err.message);
      pushToast({ type: 'error', title: 'Checkout error', detail: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="relative z-20 min-h-screen pointer-events-auto bg-[#071426]/92 flex flex-col justify-between">
        <div className="pt-24 pb-16 px-4 sm:px-8 max-w-4xl w-full mx-auto space-y-6">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 border-emerald-400/40">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-9 h-9 text-emerald-400 shrink-0" />
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#E9B94B]">
                    {t.checkout.confirmedTitle}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                    {confirmation.booking.bookingReference}
                  </h1>
                </div>
              </div>
              <span className="px-3.5 py-1.5 rounded-full bg-[#E9B94B]/15 border border-[#E9B94B]/40 text-xs font-bold text-[#E9B94B]">
                {t.checkout.totalRwf}: {formatRWF(confirmation.booking.totalRwf)}
              </span>
            </div>

            <div className="mt-4 rounded-2xl bg-[#102C54]/50 border border-white/10 p-4 text-xs text-slate-300 space-y-1.5">
              <p className="font-semibold text-white flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#38BDF8]" />
                {t.checkout.emailPlaceholderLog} ({confirmation.booking.customerEmail})
              </p>
              <p className="text-amber-300 font-medium">{confirmation.demoPaymentDisclaimer}</p>
            </div>
          </div>

          <div className="space-y-4">
            {confirmation.tickets.map((tk: any) => (
              <DigitalTicketCard
                key={tk.id}
                ticket={tk}
                event={confirmation.event}
                bookingReference={confirmation.booking.bookingReference}
              />
            ))}
          </div>

          <div className="no-print flex flex-wrap gap-3 justify-between">
            <button
              type="button"
              onClick={() => navigate('/my-tickets')}
              className="px-6 py-3 rounded-full bg-[#1457A6] text-xs font-bold text-white shadow-glow"
            >
              {t.checkout.openWallet}
            </button>
            <button
              type="button"
              onClick={() => navigate('/events')}
              className="px-6 py-3 rounded-full border border-white/20 text-xs font-bold text-white"
            >
              {t.checkout.browseMore}
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="relative z-20 min-h-screen pointer-events-auto bg-[#071426]/90 backdrop-blur-md flex flex-col justify-between">
      <div className="pt-24 pb-16 px-4 sm:px-8 max-w-5xl w-full mx-auto space-y-6">
        <button
          type="button"
          onClick={() =>
            navigate(activeEvent ? `/events/${activeEvent.slug}/seats` : '/events')
          }
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> {t.checkout.returnMap}
        </button>

        {/* Explicit Demo Payment Disclosure Banner */}
        <div className="rounded-2xl bg-[#E9B94B]/12 border border-[#E9B94B]/45 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#E9B94B] shrink-0 mt-0.5" />
          <div className="text-xs text-slate-200">
            <strong className="text-[#E9B94B] uppercase tracking-wider">
              {t.checkout.demoBannerTitle}
            </strong>
            <p className="mt-0.5">{t.checkout.demoBannerBody}</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleSubmit} className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-5">
            <h1 className="text-2xl font-extrabold text-white">{t.checkout.formTitle}</h1>

            {error && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 px-4 py-3 text-xs text-rose-200 font-semibold">
                {error}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {t.checkout.fullName}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Nadine Mukamana"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {t.checkout.email}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nadine@example.rw"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {t.checkout.phone}
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+250788123456"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {t.checkout.country}
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white focus:border-[#38BDF8] focus:outline-none"
                >
                  <option value="Rwanda">Rwanda (+250)</option>
                  <option value="Kenya">Kenya</option>
                  <option value="Uganda">Uganda</option>
                  <option value="Tanzania">Tanzania</option>
                  <option value="South Africa">South Africa</option>
                  <option value="United States">United States</option>
                  <option value="France">France</option>
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="Other International">Other International</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {t.checkout.promoCode}
              </label>
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="KIGALI10"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white font-mono uppercase focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-slate-300">
                {t.checkout.paymentAdapter}
              </label>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {PAYMENT_PROVIDERS.map((p) => {
                  const Icon = p.icon;
                  const active = provider === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setProvider(p.id)}
                      className={`p-3.5 rounded-2xl border text-left transition flex items-start gap-3 ${
                        active
                          ? 'bg-[#1457A6]/35 border-[#38BDF8] shadow-glow'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-[#E9B94B] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-white">{p.label}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{p.sub}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || basket.length === 0}
              className="w-full py-3.5 rounded-full bg-[#1457A6] hover:bg-[#1968C4] disabled:opacity-50 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-glow transition"
            >
              <ShieldCheck className="w-4 h-4 text-[#E9B94B]" />
              {submitting
                ? t.checkout.simulating
                : `${t.checkout.completeOrder} · ${formatRWF(subtotal)}`}
            </button>
          </form>

          <aside className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4 self-start">
            <h2 className="text-sm font-bold uppercase tracking-widest text-[#E9B94B]">
              {t.checkout.orderSummary}
            </h2>
            {activeEvent && (
              <div className="pb-3 border-b border-white/10">
                <p className="text-base font-bold text-white">{activeEvent.title}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {new Date(activeEvent.startsAt).toLocaleString()} · BK Arena, Kigali
                </p>
              </div>
            )}

            {basket.length === 0 ? (
              <p className="text-xs text-slate-400 py-6">{t.checkout.emptySummary}</p>
            ) : (
              <div className="space-y-2.5">
                {basket.map((item) => (
                  <div
                    key={item.inventoryId}
                    className="flex items-center justify-between text-xs bg-white/5 rounded-xl p-3"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {item.sectionName} · Row {item.rowLabel} Seat {item.seatNumber}
                      </p>
                      <p className="text-[11px] text-slate-400">{item.ticketCategoryName}</p>
                    </div>
                    <span className="font-bold text-[#E9B94B]">
                      {formatRWF(item.unitPriceRwf)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
              <span className="text-sm text-slate-300">{t.checkout.totalRwf}</span>
              <span className="text-2xl font-extrabold text-white">{formatRWF(subtotal)}</span>
            </div>
          </aside>
        </div>
      </div>
      <Footer />
    </div>
  );
}
