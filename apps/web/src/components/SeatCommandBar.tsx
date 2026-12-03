/**
 * SeatCommandBar — iMessage-style conversational seat picker
 *
 * Arena speaks on the left (dark bubbles + BK avatar + typing indicator)
 * User replies on the right (blue gradient bubbles)
 * Messages animate in one by one — feels like a real chat
 * Fully translated (EN / RW / FR)
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Grid2x2, ShoppingBag, X } from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';
import { useNavigate, useParams } from 'react-router-dom';
import type { SeatNode } from '../types';

/* ─── Tiers ─────────────────────────────────────────────────────────── */
const TIERS = [
  { key: 'COURTSIDE', labelKey: 'areaCourtside' as const, sub: { en: 'Front row · court level', rw: 'Inzira ya mbere', fr: 'Première rangée · bord terrain' } },
  { key: 'VIP',       labelKey: 'areaVip'       as const, sub: { en: 'Private hospitality suite', rw: 'Icyumba cyihariye', fr: 'Suite hospitalite privee' } },
  { key: 'LOWER',     labelKey: 'areaLower'     as const, sub: { en: 'Close to the action', rw: 'Hafi y\'imikino', fr: 'Proche de l\'action' } },
  { key: 'UPPER',     labelKey: 'areaUpper'     as const, sub: { en: 'Full panoramic view', rw: 'Ireba byose', fr: 'Vue panoramique complète' } },
  { key: 'FLOOR',     labelKey: 'areaFloor'     as const, sub: { en: 'General floor / standing', rw: 'Ikibuga rusange', fr: 'Parterre / debout' } },
];

const TIER_SIDES: Record<string, { key: string; label: { en: string; rw: string; fr: string }; hint: { en: string; rw: string; fr: string } }[]> = {
  COURTSIDE: [
    { key: 'NORTH', label: { en: 'North Side', rw: 'Uruhande rw\'Amajyaruguru', fr: 'Côté Nord' }, hint: { en: 'Behind north basket', rw: 'Inyuma ya basket ya ruguru', fr: 'Derrière le panier nord' } },
    { key: 'SOUTH', label: { en: 'South Side', rw: 'Uruhande rw\'Amajyepfo',   fr: 'Côté Sud'  }, hint: { en: 'Behind south basket', rw: 'Inyuma ya basket ya ruguru',  fr: 'Derrière le panier sud'  } },
  ],
  VIP: [
    { key: 'NORTH', label: { en: 'North Side', rw: 'Uruhande rw\'Amajyaruguru', fr: 'Côté Nord' }, hint: { en: 'North suite level', rw: 'Icyumba cya ruguru', fr: 'Suite niveau nord' } },
    { key: 'SOUTH', label: { en: 'South Side', rw: 'Uruhande rw\'Amajyepfo',   fr: 'Côté Sud'  }, hint: { en: 'South suite level', rw: 'Icyumba cya epfo',   fr: 'Suite niveau sud'  } },
  ],
  LOWER: [
    { key: 'NORTH', label: { en: 'North', rw: 'Amajyaruguru', fr: 'Nord'  }, hint: { en: 'Behind north basket', rw: 'Inyuma ya basket',   fr: 'Derrière le panier nord' } },
    { key: 'SOUTH', label: { en: 'South', rw: 'Amajyepfo',    fr: 'Sud'   }, hint: { en: 'Behind south basket', rw: 'Inyuma ya basket',   fr: 'Derrière le panier sud'  } },
    { key: 'WEST',  label: { en: 'West',  rw: 'Uburengerazuba', fr: 'Ouest' }, hint: { en: 'West sideline stand', rw: 'Icyerekezo cy\'uburengerazuba', fr: 'Tribune ouest' } },
    { key: 'EAST',  label: { en: 'East',  rw: 'Uburasirazuba',  fr: 'Est'   }, hint: { en: 'East sideline stand', rw: 'Icyerekezo cy\'uburasirazuba',  fr: 'Tribune est'   } },
  ],
  UPPER: [
    { key: 'NORTH', label: { en: 'North', rw: 'Amajyaruguru', fr: 'Nord'  }, hint: { en: 'Upper north stand', rw: 'Tribine ya ruguru', fr: 'Tribune supérieure nord' } },
    { key: 'SOUTH', label: { en: 'South', rw: 'Amajyepfo',    fr: 'Sud'   }, hint: { en: 'Upper south stand', rw: 'Tribine ya epfo',   fr: 'Tribune supérieure sud'  } },
    { key: 'WEST',  label: { en: 'West',  rw: 'Uburengerazuba', fr: 'Ouest' }, hint: { en: 'Upper west sideline', rw: 'Icyerekezo cy\'uburengerazuba', fr: 'Tribune supérieure ouest' } },
    { key: 'EAST',  label: { en: 'East',  rw: 'Uburasirazuba',  fr: 'Est'   }, hint: { en: 'Upper east sideline', rw: 'Icyerekezo cy\'uburasirazuba',  fr: 'Tribune supérieure est'  } },
  ],
};

/* ─── Typing dots ────────────────────────────────────────────────────── */
function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-2">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="w-2 h-2 rounded-full"
          style={{ background: 'rgba(255,255,255,0.35)' }}
          animate={{ opacity: [0.25, 1, 0.25], y: [0, -4, 0] }}
          transition={{ duration: 0.85, repeat: Infinity, delay: i * 0.2 }} />
      ))}
    </div>
  );
}

/* ─── Arena bubble (left) ────────────────────────────────────────────── */
function ArenaBubble({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -16, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 26, delay }}
      className="flex items-end gap-2.5 mb-4"
    >
      <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center mb-0.5"
        style={{ background: 'linear-gradient(145deg,#1a3660,#0d1f40)', border: '1.5px solid rgba(212,168,67,0.45)' }}>
        <span className="text-[8px] font-black tracking-widest" style={{ color: '#D4A843' }}>BK</span>
      </div>
      <div className="max-w-[88%] rounded-2xl rounded-bl-sm px-4 py-3"
        style={{ background: 'rgba(16,24,44,0.98)', border: '1px solid rgba(255,255,255,0.09)' }}>
        {children}
      </div>
    </motion.div>
  );
}

/* ─── User bubble (right) ────────────────────────────────────────────── */
function UserBubble({ label, sub }: { label: string; sub?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 16, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      className="flex justify-end mb-3"
    >
      <div className="max-w-[75%] rounded-2xl rounded-br-sm px-4 py-2.5"
        style={{ background: 'linear-gradient(135deg,#163a7a,#1457A6)', border: '1px solid rgba(56,139,253,0.3)' }}>
        <div className="text-[13px] font-semibold text-white">{label}</div>
        {sub && <div className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.5)' }}>{sub}</div>}
      </div>
    </motion.div>
  );
}

/* ─── Choice chip ────────────────────────────────────────────────────── */
function Chip({ label, sub, right, onClick, gold, wide }: {
  label: string; sub?: string; right?: React.ReactNode;
  onClick: () => void; gold?: boolean; wide?: boolean;
}) {
  const [hov, setHov] = useState(false);
  return (
    <motion.button type="button" whileTap={{ scale: 0.96 }}
      onClick={onClick}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      className={`text-left rounded-xl px-3.5 py-2.5 transition-all ${wide ? 'w-full' : ''}`}
      style={{
        background: hov ? (gold ? 'rgba(212,168,67,0.16)' : 'rgba(255,255,255,0.08)') : (gold ? 'rgba(212,168,67,0.08)' : 'rgba(255,255,255,0.04)'),
        border: `1px solid ${hov ? (gold ? 'rgba(212,168,67,0.5)' : 'rgba(255,255,255,0.22)') : (gold ? 'rgba(212,168,67,0.22)' : 'rgba(255,255,255,0.09)')}`,
      }}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-[13px] font-semibold leading-tight" style={{ color: gold ? '#D4A843' : '#F1F5F9' }}>{label}</div>
          {sub && <div className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{sub}</div>}
        </div>
        {right && <div className="text-right shrink-0">{right}</div>}
      </div>
    </motion.button>
  );
}

/* ─── Section row ────────────────────────────────────────────────────── */
function SectionRow({ sec, onClick }: { sec: any; onClick: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <motion.button type="button" whileTap={{ scale: 0.99 }}
      onClick={onClick}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left transition-all"
      style={{
        background: hov ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)',
        border: `1px solid ${hov ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)'}`,
      }}>
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-white truncate">{sec.name}</div>
        <div className="text-[10px] mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>{sec.gateLabel}</div>
      </div>
      <div className="ml-4 text-right shrink-0">
        <div className="text-[12px] font-bold" style={{ color: '#D4A843' }}>{formatRWF(sec.minPriceRwf)}+</div>
        <div className="text-[10px]" style={{ color: 'rgba(255,255,255,0.3)' }}>{sec.availableSeats} open</div>
      </div>
    </motion.button>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   MAIN
   ═══════════════════════════════════════════════════════════════════════ */
interface Props {
  onAddToBasket: () => void;
  onBestAvailable: () => void;
  reserving: boolean;
  selectedCategoryId: string;
  setSelectedCategoryId: (id: string) => void;
  computedSeatPriceRwf: number;
  basketSubtotal: number;
}

type Step = 'tier' | 'side' | 'section';

export function SeatCommandBar({
  onAddToBasket, onBestAvailable, reserving,
  selectedCategoryId, setSelectedCategoryId,
  computedSeatPriceRwf, basketSubtotal,
}: Props) {
  const { t, locale } = useTranslation();
  const navigate = useNavigate();
  const { slug } = useParams<{ slug: string }>();

  const {
    cameraStage, setCameraStage,
    seatMap,
    selectedSectionId, setSelectedSectionId,
    seatViewTarget, setSeatViewTarget,
    filterTier, filterAreaSide, filterCount, filterMaxPriceRwf,
    setFilters,
    basket, setBasketOpen,
  } = useArenaStore();

  const [open, setOpen]           = useState(false);
  const [step, setStep]           = useState<Step>('tier');
  const [typing, setTyping]       = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [rowOpen, setRowOpen]     = useState(false);
  const chatRef  = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const inOverhead = cameraStage === 'SEAT_MAP_OVERHEAD';
  const inZoom     = cameraStage === 'SECTION_ZOOM';
  const inSeatView = cameraStage === 'SEAT_VIEW';
  const loc = locale as 'en' | 'rw' | 'fr';

  /* Auto-scroll chat to bottom */
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [step, typing, showCheckout]);

  /* Typing animation before arena replies */
  const advanceTo = (next: Step) => {
    setTyping(true);
    setTimeout(() => { setTyping(false); setStep(next); }, 650);
  };

  /* Close on outside click */
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  useEffect(() => { if (!open) { setStep('tier'); setTyping(false); setShowCheckout(false); } }, [open]);
  useEffect(() => { if (!inOverhead) setOpen(false); }, [inOverhead]);

  /* Show checkout message after basket item added */
  useEffect(() => {
    if (basket.length > 0 && inSeatView) setShowCheckout(true);
  }, [basket.length, inSeatView]);

  /* ── Derived ── */
  const tierStats = useMemo(() => {
    if (!seatMap) return {} as Record<string, { available: number; minPrice: number }>;
    const out: Record<string, { available: number; minPrice: number }> = {};
    for (const s of seatMap.sections) {
      if (!out[s.tier]) out[s.tier] = { available: 0, minPrice: Infinity };
      out[s.tier].available += s.availableSeats;
      if (s.minPriceRwf < out[s.tier].minPrice) out[s.tier].minPrice = s.minPriceRwf;
    }
    return out;
  }, [seatMap]);

  const selectedSection = useMemo(() => seatMap?.sections.find((s) => s.id === selectedSectionId) ?? null, [seatMap, selectedSectionId]);

  const availableSides = useMemo(() => {
    if (!seatMap || filterTier === 'ANY') return [];
    const present = new Set(seatMap.sections.filter((s) => s.tier === filterTier).map((s) => s.areaSide));
    return (TIER_SIDES[filterTier] || []).filter((s) => present.has(s.key));
  }, [seatMap, filterTier]);

  const filteredSections = useMemo(() => {
    if (!seatMap) return [];
    return seatMap.sections.filter(
      (s) => (filterTier === 'ANY' || s.tier === filterTier) &&
             (filterAreaSide === 'ANY' || s.areaSide === filterAreaSide) &&
             s.minPriceRwf <= filterMaxPriceRwf &&
             s.availableSeats > 0
    );
  }, [seatMap, filterTier, filterAreaSide, filterMaxPriceRwf]);

  const activeTierCfg = TIERS.find((x) => x.key === filterTier);
  const activeTierLabel = activeTierCfg ? t.ticketing[activeTierCfg.labelKey] : '';
  const activeTierSub   = activeTierCfg?.sub[loc] || '';

  const activeSideCfg = filterAreaSide !== 'ANY' ? availableSides.find((s) => s.key === filterAreaSide) : null;
  const activeSideLabel = activeSideCfg?.label[loc] || '';

  const stepSection = (dir: -1 | 1) => {
    if (!seatMap) return;
    const pool = filteredSections.length ? filteredSections : seatMap.sections;
    const ci = pool.findIndex((s) => s.id === selectedSectionId);
    setSelectedSectionId(pool[ci < 0 ? 0 : (ci + dir + pool.length) % pool.length].id);
    setRowOpen(false);
  };

  /* ══════════════════════════════════════════════════════════════════════
     STAGE 3 — SEAT VIEW with optional checkout message
     ══════════════════════════════════════════════════════════════════════ */
  if (inSeatView && seatViewTarget) {
    const inBasket = basket.some((b) => b.seatId === seatViewTarget.seat.id);

    /* After adding to basket — show chat-style checkout prompt */
    if (showCheckout && inBasket) {
      return (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl"
          style={{ background: 'rgba(8,12,22,0.98)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(28px)' }}>
          <div className="px-5 py-4 space-y-3">
            <ArenaBubble>
              <p className="text-[13px] font-semibold text-white leading-snug">{t.chat.checkoutTitle}</p>
              <p className="text-[12px] mt-1" style={{ color: 'rgba(255,255,255,0.55)' }}>{t.chat.checkoutMsg}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <motion.button type="button" whileTap={{ scale: 0.97 }}
                  onClick={() => navigate('/checkout')}
                  className="px-5 py-2.5 rounded-xl text-[13px] font-bold"
                  style={{ background: '#D4A843', color: '#071426' }}>
                  {t.chat.checkoutCta} · {formatRWF(basketSubtotal)}
                </motion.button>
                <button type="button"
                  onClick={() => { setShowCheckout(false); setSeatViewTarget(null); setCameraStage('SECTION_ZOOM'); }}
                  className="px-4 py-2.5 rounded-xl text-[13px] font-medium text-white/60 hover:text-white transition"
                  style={{ border: '1px solid rgba(255,255,255,0.1)' }}>
                  {t.chat.checkoutDone}
                </button>
                <button type="button" onClick={() => setBasketOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[12px] font-semibold"
                  style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {basket.length} {t.chat.sections}
                </button>
              </div>
            </ArenaBubble>
          </div>
        </motion.div>
      );
    }

    return (
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl"
        style={{ background: 'rgba(8,12,22,0.97)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(28px)' }}>
        <div className="px-4 py-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-0.5 h-9 rounded-full shrink-0" style={{ background: '#D4A843' }} />
            <div className="min-w-0">
              <div className="text-[9px] font-bold uppercase tracking-widest mb-0.5 text-white/35">
                {seatViewTarget.section.tier} · {seatViewTarget.section.gateLabel}
              </div>
              <div className="text-sm font-bold text-white leading-tight">
                {seatViewTarget.section.name}
                <span className="font-normal text-white/40"> · Row {seatViewTarget.rowLabel} · {t.chat.pickSeat.replace('Pick a ', '').replace('Hitamo ', '').replace('Choisir un ', '')} {seatViewTarget.seat.seatNumber}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            <div className="flex rounded-xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.1)' }}>
              {([-1, 1] as const).map((dir) => (
                <button key={dir} type="button"
                  onClick={() => {
                    const flat: { rowLabel: string; seat: SeatNode }[] = [];
                    for (const r of seatViewTarget.section.rows)
                      for (const st of r.seats)
                        if (st.status === 'AVAILABLE' || basket.some((b) => b.seatId === st.id))
                          flat.push({ rowLabel: r.label, seat: st });
                    const idx = flat.findIndex((x) => x.seat.id === seatViewTarget.seat.id);
                    const nxt = flat[(idx + dir + flat.length) % flat.length];
                    if (nxt) setSeatViewTarget({ section: seatViewTarget.section, rowLabel: nxt.rowLabel, seat: nxt.seat });
                  }}
                  className="w-8 h-8 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/6 transition"
                  style={{ borderRight: dir === -1 ? '1px solid rgba(255,255,255,0.1)' : 'none' }}>
                  {dir === -1 ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-1">
              {seatMap?.ticketCategories.map((tc) => {
                const active = selectedCategoryId === tc.id;
                return (
                  <button key={tc.id} type="button" onClick={() => setSelectedCategoryId(tc.id)}
                    className="h-8 px-3 rounded-xl text-[11px] font-semibold transition"
                    style={active
                      ? { background: 'rgba(37,99,235,0.2)', color: '#93C5FD', border: '1px solid rgba(37,99,235,0.4)' }
                      : { background: 'transparent', color: 'rgba(255,255,255,0.35)', border: '1px solid rgba(255,255,255,0.08)' }
                    }>
                    {tc.name}
                  </button>
                );
              })}
            </div>

            <button type="button"
              onClick={() => { setSeatViewTarget(null); setCameraStage('SECTION_ZOOM'); }}
              className="h-8 px-3 rounded-xl text-[11px] font-medium text-white/40 hover:text-white transition"
              style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
              {t.chat.back}
            </button>

            <button type="button" disabled={reserving} onClick={onAddToBasket}
              className="h-9 px-5 rounded-xl text-[12px] font-bold flex items-center gap-1.5 transition active:scale-95"
              style={inBasket
                ? { background: 'rgba(37,99,235,0.2)', color: '#93C5FD', border: '1px solid rgba(37,99,235,0.35)' }
                : { background: '#D4A843', color: '#071426', border: 'none' }
              }>
              <Check className="w-3.5 h-3.5" />
              {inBasket ? t.chat.inBasket : reserving ? t.chat.holding : `${t.chat.add} · ${formatRWF(computedSeatPriceRwf)}`}
            </button>

            {basket.length > 0 && (
              <button type="button" onClick={() => setBasketOpen(true)}
                className="relative w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: '#1457A6' }}>
                <ShoppingBag className="w-4 h-4 text-white" />
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-extrabold flex items-center justify-center"
                  style={{ background: '#D4A843', color: '#071426' }}>{basket.length}</span>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  /* ══════════════════════════════════════════════════════════════════════
     STAGE 2 — SECTION ZOOM
     ══════════════════════════════════════════════════════════════════════ */
  if (inZoom && selectedSection) {
    return (
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-3xl">
        <AnimatePresence>
          {rowOpen && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
              className="mb-2 rounded-2xl p-4 shadow-2xl"
              style={{ background: 'rgba(8,12,22,0.98)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-white">{selectedSection.name} — {t.chat.pickSeat}</span>
                <button type="button" onClick={() => setRowOpen(false)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white/40 hover:text-white transition"
                  style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1 no-scrollbar">
                {selectedSection.rows.map((row) => (
                  <div key={row.id} className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono font-bold w-5 shrink-0 text-white/30">{row.label}</span>
                    {row.seats.map((st) => {
                      const inB = basket.some((b) => b.seatId === st.id);
                      const avail = st.status === 'AVAILABLE';
                      return (
                        <button key={st.id} type="button"
                          disabled={!avail && !inB}
                          title={inB ? t.chat.inBasket : avail ? `${t.chat.seatStatus.available} · ${formatRWF(st.priceRwf)}` : t.chat.seatStatus.sold}
                          onClick={() => { setSeatViewTarget({ section: selectedSection, rowLabel: row.label, seat: st }); setRowOpen(false); setCameraStage('SEAT_VIEW'); }}
                          className="w-7 h-7 rounded-lg text-[10px] font-bold transition relative group"
                          style={inB ? { background: '#1457A6', color: 'white' }
                            : avail ? { background: 'rgba(212,168,67,0.12)', color: 'rgba(255,255,255,0.8)', border: '1px solid rgba(212,168,67,0.25)', cursor: 'pointer' }
                            : { background: 'rgba(255,255,255,0.03)', color: 'rgba(255,255,255,0.12)', cursor: 'not-allowed' }
                          }>
                          {st.seatNumber}
                          {/* Mini tooltip on hover */}
                          {avail && !inB && (
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 rounded-lg text-[9px] font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition pointer-events-none z-50"
                              style={{ background: 'rgba(8,12,22,0.97)', border: '1px solid rgba(212,168,67,0.3)', color: '#D4A843' }}>
                              {formatRWF(st.priceRwf)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
              {/* Row legend */}
              <div className="mt-3 pt-2.5 flex items-center gap-3 text-[10px]"
                style={{ borderTop: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.3)' }}>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: 'rgba(212,168,67,0.12)', border: '1px solid rgba(212,168,67,0.25)' }} />{t.chat.seatStatus.available}</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: '#1457A6' }} />{t.chat.inBasket}</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: 'rgba(255,255,255,0.03)' }} />{t.chat.seatStatus.sold}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="rounded-2xl overflow-hidden shadow-2xl"
          style={{ background: 'rgba(8,12,22,0.97)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(28px)' }}>
          <div className="px-4 py-3 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-0.5 h-9 rounded-full shrink-0" style={{ background: '#D4A843' }} />
              <div className="min-w-0">
                <div className="text-[9px] font-bold uppercase tracking-widest mb-0.5 text-white/35">{selectedSection.tier} · {selectedSection.gateLabel}</div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-sm font-bold text-white">{selectedSection.name}</span>
                  <span className="text-[11px] text-white/40">{selectedSection.availableSeats} {t.chat.seatsOpen} · <span style={{ color: '#D4A843' }}>{formatRWF(selectedSection.minPriceRwf)}+</span></span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex rounded-xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.1)' }}>
                {([-1, 1] as const).map((dir) => (
                  <button key={dir} type="button" onClick={() => stepSection(dir)}
                    className="w-8 h-8 flex items-center justify-center text-white/40 hover:text-white hover:bg-white/6 transition"
                    style={{ borderRight: dir === -1 ? '1px solid rgba(255,255,255,0.1)' : 'none' }}>
                    {dir === -1 ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setRowOpen(!rowOpen)}
                className="flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] font-semibold transition"
                style={rowOpen
                  ? { background: 'rgba(37,99,235,0.2)', color: '#93C5FD', border: '1px solid rgba(37,99,235,0.4)' }
                  : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.1)' }
                }>
                <Grid2x2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.chat.pickSeat}</span>
              </button>
              {basket.length > 0 && (
                <button type="button" onClick={() => setBasketOpen(true)}
                  className="flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] font-bold"
                  style={{ background: '#D4A843', color: '#071426' }}>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {basket.length} · {formatRWF(basketSubtotal)}
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  /* ══════════════════════════════════════════════════════════════════════
     STAGE 1 — OVERHEAD — full chat
     ══════════════════════════════════════════════════════════════════════ */
  const chosenLabel = filterTier !== 'ANY'
    ? `${activeTierLabel}${filterAreaSide !== 'ANY' ? ` · ${activeSideLabel}` : ''} — ${filteredSections.length} ${t.chat.sections}`
    : null;

  return (
    <div ref={panelRef} className="w-full max-w-xl">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="mb-2 rounded-3xl overflow-hidden shadow-2xl"
            style={{ background: 'rgba(6,10,20,0.99)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(32px)' }}
          >
            {/* Chat header */}
            <div className="flex items-center justify-between px-4 pt-4 pb-3"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full flex items-center justify-center"
                  style={{ background: 'linear-gradient(145deg,#1a3660,#0d1f40)', border: '1.5px solid rgba(212,168,67,0.45)' }}>
                  <span className="text-[8px] font-black tracking-widest" style={{ color: '#D4A843' }}>BK</span>
                </div>
                <div>
                  <div className="text-[13px] font-bold text-white">{t.chat.seatAssistant}</div>
                  <div className="flex items-center gap-1.5">
                    <motion.span className="w-1.5 h-1.5 rounded-full"
                      style={{ background: '#22C55E' }}
                      animate={{ opacity: [1, 0.4, 1] }}
                      transition={{ duration: 2, repeat: Infinity }} />
                    <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.4)' }}>{t.chat.online}</span>
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setOpen(false)}
                className="w-7 h-7 rounded-full flex items-center justify-center text-white/40 hover:text-white transition"
                style={{ background: 'rgba(255,255,255,0.06)' }}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Chat thread */}
            <div ref={chatRef} className="px-4 py-4 overflow-y-auto no-scrollbar" style={{ maxHeight: 440 }}>

              {/* Message 1: greeting + tier choices */}
              <ArenaBubble>
                <p className="text-[13px] font-semibold text-white/90 leading-snug">{t.chat.greeting}</p>
                <p className="text-[13px] font-semibold text-white/90 leading-snug mt-1">{t.chat.whereToSit}</p>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {TIERS.map((tier) => {
                    const stats = tierStats[tier.key];
                    if (!stats || stats.available === 0) return null;
                    return (
                      <Chip key={tier.key}
                        label={t.ticketing[tier.labelKey]}
                        sub={tier.sub[loc]}
                        right={
                          <div>
                            <div className="text-[11px] font-bold" style={{ color: '#D4A843' }}>{t.chat.from} {formatRWF(stats.minPrice)}</div>
                            <div className="text-[10px]" style={{ color: 'rgba(255,255,255,0.3)' }}>{stats.available} {t.chat.seatsOpen}</div>
                          </div>
                        }
                        onClick={() => {
                          setFilters({ filterTier: tier.key, filterAreaSide: 'ANY' });
                          advanceTo((TIER_SIDES[tier.key] || []).length > 0 ? 'side' : 'section');
                        }}
                      />
                    );
                  })}
                  <Chip gold wide
                    label={t.chat.findBest}
                    sub={`${filterCount} ${t.chat.tickets} · ${t.chat.maxPrice} ${formatRWF(filterMaxPriceRwf)}`}
                    onClick={() => { setOpen(false); onBestAvailable(); }}
                  />
                </div>
                {/* Ticket + price controls */}
                <div className="mt-3 pt-3 flex flex-wrap gap-4 items-center"
                  style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div className="flex items-center gap-2 text-[11px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
                    <span>{t.chat.tickets}</span>
                    <div className="flex items-center gap-1 rounded-lg px-2 py-1"
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <button type="button" onClick={() => setFilters({ filterCount: Math.max(1, filterCount - 1) })}
                        className="w-5 h-5 rounded text-sm font-bold text-white/40 hover:text-white transition">−</button>
                      <span className="text-xs font-bold text-white w-4 text-center">{filterCount}</span>
                      <button type="button" onClick={() => setFilters({ filterCount: Math.min(8, filterCount + 1) })}
                        className="w-5 h-5 rounded text-sm font-bold text-white/40 hover:text-white transition">+</button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] flex-1 min-w-[140px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
                    <span className="whitespace-nowrap">{t.chat.maxPrice}</span>
                    <input type="range" min={5000} max={120000} step={5000} value={filterMaxPriceRwf}
                      onChange={(e) => setFilters({ filterMaxPriceRwf: Number(e.target.value) })}
                      className="flex-1 h-1" style={{ accentColor: '#D4A843' }} />
                    <span className="font-bold whitespace-nowrap" style={{ color: '#D4A843' }}>{formatRWF(filterMaxPriceRwf)}</span>
                  </div>
                </div>
              </ArenaBubble>

              {/* User picked tier */}
              {(step === 'side' || step === 'section') && (
                <UserBubble label={activeTierLabel} sub={activeTierSub} />
              )}

              {/* Typing */}
              {typing && <ArenaBubble><TypingDots /></ArenaBubble>}

              {/* Message 2: side picker */}
              {!typing && step === 'side' && availableSides.length > 0 && (
                <ArenaBubble delay={0.05}>
                  <p className="text-[13px] font-semibold text-white/90">{t.chat.niceChoice} {t.chat.whichSide}</p>
                  <div className="mt-3 grid grid-cols-2 gap-1.5">
                    <Chip label={t.chat.anyySide} sub={t.chat.anyySideHint}
                      onClick={() => { setFilters({ filterAreaSide: 'ANY' }); advanceTo('section'); }} />
                    {availableSides.map((side) => {
                      const cnt = seatMap?.sections.filter((s) => s.tier === filterTier && s.areaSide === side.key).reduce((a, s) => a + s.availableSeats, 0) || 0;
                      return (
                        <Chip key={side.key}
                          label={side.label[loc]}
                          sub={side.hint[loc]}
                          right={<div className="text-[11px] font-bold" style={{ color: '#D4A843' }}>{cnt} {t.chat.seatsOpen}</div>}
                          onClick={() => { setFilters({ filterAreaSide: side.key }); advanceTo('section'); }}
                        />
                      );
                    })}
                  </div>
                  <button type="button" onClick={() => { setStep('tier'); setFilters({ filterTier: 'ANY', filterAreaSide: 'ANY' }); }}
                    className="mt-2 text-[11px] hover:text-white/60 transition" style={{ color: 'rgba(255,255,255,0.28)' }}>
                    {t.chat.changeTier}
                  </button>
                </ArenaBubble>
              )}

              {/* User picked side */}
              {!typing && step === 'section' && (
                <UserBubble
                  label={filterAreaSide === 'ANY' ? t.chat.anyySide : activeSideLabel}
                  sub={filterAreaSide === 'ANY' ? t.chat.anyySideHint : availableSides.find((s) => s.key === filterAreaSide)?.hint[loc]}
                />
              )}

              {/* Message 3: section list */}
              {!typing && step === 'section' && (
                <ArenaBubble delay={0.05}>
                  <p className="text-[13px] font-semibold text-white/90">
                    {filteredSections.length > 0
                      ? t.chat.sectionsFound.replace('{n}', String(filteredSections.length))
                      : t.chat.noSections}
                  </p>
                  {filteredSections.length > 0 && (
                    <div className="mt-2.5 space-y-1 max-h-52 overflow-y-auto pr-0.5 no-scrollbar">
                      {filteredSections.map((sec) => (
                        <SectionRow key={sec.id} sec={sec}
                          onClick={() => { setSelectedSectionId(sec.id); setCameraStage('SECTION_ZOOM'); setOpen(false); }} />
                      ))}
                    </div>
                  )}
                  <button type="button"
                    onClick={() => { setStep(availableSides.length > 0 ? 'side' : 'tier'); setFilters(availableSides.length > 0 ? { filterAreaSide: 'ANY' } : { filterTier: 'ANY', filterAreaSide: 'ANY' }); }}
                    className="mt-2 text-[11px] hover:text-white/60 transition" style={{ color: 'rgba(255,255,255,0.28)' }}>
                    {availableSides.length > 0 ? t.chat.changeSide : t.chat.changeTier}
                  </button>
                </ArenaBubble>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trigger pill */}
      <motion.button type="button" onClick={() => setOpen(!open)} whileTap={{ scale: 0.99 }}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left shadow-2xl transition-all"
        style={{
          background: 'rgba(8,12,22,0.97)',
          border: open ? '1px solid rgba(212,168,67,0.35)' : '1px solid rgba(255,255,255,0.1)',
          backdropFilter: 'blur(28px)',
        }}>
        <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center"
          style={{ background: 'linear-gradient(145deg,#1a3660,#0d1f40)', border: '1.5px solid rgba(212,168,67,0.45)' }}>
          <span className="text-[8px] font-black tracking-widest" style={{ color: '#D4A843' }}>BK</span>
        </div>
        <div className="flex-1 min-w-0">
          {chosenLabel
            ? <span className="text-[12px] font-semibold text-white">{chosenLabel}</span>
            : <span className="text-[13px] font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>{t.chat.whereToSit}</span>
          }
        </div>
        {basket.length > 0 ? (
          <button type="button" onClick={(e) => { e.stopPropagation(); setBasketOpen(true); }}
            className="flex items-center gap-1.5 h-7 px-2.5 rounded-xl text-[11px] font-bold shrink-0"
            style={{ background: '#D4A843', color: '#071426' }}>
            <ShoppingBag className="w-3 h-3" /> {basket.length} · {formatRWF(basketSubtotal)}
          </button>
        ) : (
          <span className="text-[11px] font-semibold px-3 py-1.5 rounded-xl shrink-0"
            style={{ background: 'rgba(212,168,67,0.1)', color: '#D4A843', border: '1px solid rgba(212,168,67,0.2)' }}>
            {t.chat.browse}
          </span>
        )}
      </motion.button>
    </div>
  );
}
