import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useArenaStore } from '../stores/useArenaStore';

export function CustomCursor() {
  const { cursorLabel } = useArenaStore();
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Only enable on fine pointer devices (desktop)
    if (typeof window === 'undefined' || !window.matchMedia('(pointer: fine)').matches) return;

    const onMove = (e: PointerEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      setVisible(true);
    };
    const onLeave = () => setVisible(false);
    window.addEventListener('pointermove', onMove);
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (!visible || !cursorLabel) return null;

  return (
    <div
      className="pointer-events-none fixed z-50 hidden lg:flex items-center gap-2 -translate-x-1/2 -translate-y-8 transition-transform duration-75"
      style={{ left: pos.x, top: pos.y }}
    >
      <div className="px-3 py-1 rounded-full bg-[#071426]/95 border border-[#E9B94B]/70 text-[#F5F7FA] text-[10px] font-bold tracking-wider uppercase shadow-gold whitespace-nowrap">
        {cursorLabel}
      </div>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, removeToast } = useArenaStore();

  return (
    <div className="no-print fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.type === 'success'
              ? CheckCircle2
              : t.type === 'warning' || t.type === 'error'
              ? AlertCircle
              : Info;
          const border =
            t.type === 'success'
              ? 'border-emerald-400/50'
              : t.type === 'error'
              ? 'border-rose-400/50'
              : t.type === 'warning'
              ? 'border-[#E9B94B]/60'
              : 'border-[#38BDF8]/50';
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              className={`pointer-events-auto glass-panel ${border} rounded-2xl p-3.5 shadow-2xl flex items-start gap-3`}
            >
              <Icon className="w-4 h-4 mt-0.5 shrink-0 text-[#E9B94B]" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white">{t.title}</p>
                {t.detail && <p className="text-[11px] text-slate-300 mt-0.5">{t.detail}</p>}
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
