import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Trash2, Clock, ArrowRight, Ticket, MapPin } from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';
import { api, getOrCreateSessionToken } from '../services/api';
import { useTranslation } from '../utils/i18n';

export function BasketDrawer() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const {
    basket,
    basketOpen,
    setBasketOpen,
    setBasket,
    activeEvent,
    reservationId,
    reservationExpiresAt,
    setSeatMap,
    pushToast,
  } = useArenaStore();

  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  useEffect(() => {
    if (!reservationExpiresAt) {
      setSecondsLeft(0);
      return;
    }
    const update = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(reservationExpiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [reservationExpiresAt]);

  const subtotal = basket.reduce((acc, item) => acc + item.unitPriceRwf, 0);

  const handleRemove = async (inventoryId: string) => {
    const remaining = basket.filter((b) => b.inventoryId !== inventoryId);
    try {
      if (remaining.length === 0 && reservationId) {
        await api.releaseReservation(reservationId);
        setBasket([], null, null);
      } else if (activeEvent) {
        const res = await api.holdReservation({
          eventId: activeEvent.id,
          sessionToken: getOrCreateSessionToken(),
          items: remaining.map((r) => ({
            inventoryId: r.inventoryId,
            ticketCategoryId: r.ticketCategoryId,
          })),
        });
        setBasket(remaining, res.id, res.expiresAt);
      }
      if (activeEvent) {
        const updatedMap = await api.getSeatMap(activeEvent.slug);
        setSeatMap(updatedMap);
      }
      pushToast({ type: 'info', title: t.basket.remove });
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Could not update hold', detail: err.message });
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <AnimatePresence>
      {basketOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setBasketOpen(false)}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 w-full max-w-md glass-panel border-l border-white/15 flex flex-col h-full"
          >
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-[#E9B94B]" />
                  {t.basket.title}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {activeEvent?.title || 'BK Arena'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBasketOpen(false)}
                className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reservationExpiresAt && basket.length > 0 && (
              <div className="mx-5 mt-4 px-3.5 py-2.5 rounded-xl bg-[#E9B94B]/10 border border-[#E9B94B]/40 flex items-center justify-between">
                <span className="text-xs text-[#E9B94B] font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  {t.basket.holdActive}
                </span>
                <span className="font-mono text-sm font-bold text-white">
                  {mm}:{ss}
                </span>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {basket.length === 0 ? (
                <div className="text-center py-16 px-4">
                  <MapPin className="w-10 h-10 text-[#1457A6] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-white">{t.basket.emptyTitle}</p>
                  <p className="text-xs text-slate-400 mt-1 mb-5">{t.basket.emptySub}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setBasketOpen(false);
                      const slug = activeEvent?.slug || 'demo-kigali-hoops-championship-2027';
                      navigate(`/events/${slug}/seats`);
                    }}
                    className="px-5 py-2.5 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-xs font-bold text-white"
                  >
                    {t.basket.openMap}
                  </button>
                </div>
              ) : (
                basket.map((item) => (
                  <div
                    key={item.inventoryId}
                    className="rounded-2xl bg-white/5 border border-white/10 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#1457A6]/30 border border-[#38BDF8]/30 text-[10px] font-bold text-[#93C5FD]">
                          {item.sectionCode}
                        </span>
                        <span className="text-sm font-bold text-white">{item.sectionName}</span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">
                        Row <strong className="text-white">{item.rowLabel}</strong> · Seat{' '}
                        <strong className="text-white">{item.seatNumber}</strong> · {item.ticketCategoryName}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{item.gateLabel}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-[#E9B94B]">
                        {formatRWF(item.unitPriceRwf)}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.inventoryId)}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> {t.basket.remove}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {basket.length > 0 && (
              <div className="p-5 border-t border-white/10 bg-[#071426]/80 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-300">
                    {t.basket.totalLabel} ({basket.length})
                  </span>
                  <span className="text-lg font-extrabold text-white">{formatRWF(subtotal)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBasketOpen(false);
                    navigate('/checkout');
                  }}
                  className="w-full py-3.5 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-glow transition"
                >
                  {t.basket.checkout}
                  <ArrowRight className="w-4 h-4 text-[#E9B94B]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBasketOpen(false);
                    if (activeEvent) navigate(`/events/${activeEvent.slug}/seats`);
                  }}
                  className="w-full py-2.5 rounded-full border border-white/15 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/5"
                >
                  {t.basket.returnMap}
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
