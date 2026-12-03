/**
 * SeatCommandBar — iMessage-style conversational seat picker
 *
 * Arena speaks on the left (dark bubbles + BK avatar + typing indicator)
 * User replies on the right (gold/blue bubbles)
 * Messages animate in sequentially — feels like a real chat
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Grid2x2, ShoppingBag, X } from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';
import type { SeatNode } from '../types';

/* ─── Tiers ─────────────────────────────────────────────────────────── */
const TIERS = [
  { key: 'COURTSIDE', label: 'Courtside',  sub: 'Front row · court level' },
  { key: 'VIP',       label: 'VIP Suites', sub: 'Private hospitality suite' },
  { key: 'LOWER',     label: 'Lower Bowl', sub: 'Close to the action' },
  { key: 'UPPER',     label: 'Upper Bowl', sub: 'Full panoramic view' },
  { key: 'FLOOR',     label: 'Floor',      sub: 'General floor / standing' },
];

const TIER_SIDES: Record<string, { key: string; label: string; hint: string }[]> = {
  COURTSIDE: [
    { key: 'NORTH', label: 'North Side', hint: 'Behind north basket' },
    { key: 'SOUTH', label: 'South Side', hint: 'Behind south basket' },
  ],
  VIP: [
    { key: 'NORTH', label: 'North Side', hint: 'North suite level' },
    { key: 'SOUTH', label: 'South Side', hint: 'South suite level' },
  ],
  LOWER: [
    { key: 'NORTH', label: 'North',      hint: 'Behind north basket' },
    { key: 'SOUTH', label: 'South',      hint: 'Behind south basket' },
    { key: 'WEST',  label: 'West',       hint: 'Sideline west stand' },
    { key: 'EAST',  label: 'East',       hint: 'Sideline east stand' },
  ],
  UPPER: [
    { key: 'NORTH', label: 'North',      hint: 'Upper north stand' },
    { key: 'SOUTH', label: 'South',      hint: 'Upper south stand' },
    { key: 'WEST',  label: 'West',       hint: 'Upper west sideline' },
    { key: 'EAST',  label: 'East',       hint: 'Upper east sideline' },
  ],
};

/* ─── Typing indicator ───────────────────────────────────────────────── */
function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="w-1.5 h-1.5 rounded-full bg-white/40"
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.18 }} />
      ))}
    </div>
  );
}

/* ─── Arena message bubble (left) ───────────────────────────────────── */
function ArenaBubble({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -14, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28, delay }}
      className="flex items-end gap-2 mb-3"
    >
      {/* Avatar */}
      <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center mb-0.5"
        style={{ background: 'linear-gradient(135deg,#1e3a5f,#0f2040)', border: '1px solid rgba(212,168,67,0.4)' }}>
        <span className="text-[8px] font-black tracking-wider" style={{ color: '#D4A843' }}>BK</span>
      </div>
      {/* Bubble */}
      <div className="max-w-[85%] rounded-2xl rounded-bl-sm px-4 py-3"
        style={{ background: 'rgba(20,30,52,0.95)', border: '1px solid rgba(255,255,255,0.08)' }}>
        {children}
      </div>
    </motion.div>
  );
}

/* ─── User reply bubble (right) ─────────────────────────────────────── */
function UserBubble({ label, sub }: { label: string; sub?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 14, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className="flex justify-end mb-3"
    >
      <div className="max-w-[75%] rounded-2xl rounded-br-sm px-4 py-2.5"
        style={{ background: 'linear-gradient(135deg,#1a4a8a,#1457A6)', border: '1px solid rgba(56,139,253,0.3)' }}>
        <div className="text-sm font-semibold text-white leading-tight">{label}</div>
        {sub && <div className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.55)' }}>{sub}</div>}
      </div>
    </motion.div>
  );
}

/* ─── Choice chip grid ───────────────────────────────────────────────── */
function ChipGrid({ children }: { children: React.ReactNode }) {
  return <div className="mt-2.5 flex flex-wrap gap-1.5">{children}</div>;
}

function Chip({
  label, sub, price, count, onClick, gold,
}: {
  label: string; sub?: string; price?: string; count?: string;
  onClick: () => void; gold?: boolean;
}) {
  const [hov, setHov] = useState(false);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      className="text-left rounded-xl px-3.5 py-2.5 transition-all"
      style={{
        background: hov
          ? gold ? 'rgba(212,168,67,0.18)' : 'rgba(255,255,255,0.08)'
          : gold ? 'rgba(212,168,67,0.09)' : 'rgba(255,255,255,0.04)',
        border: hov
          ? gold ? '1px solid rgba(212,168,67,0.5)' : '1px solid rgba(255,255,255,0.22)'
          : gold ? '1px solid rgba(212,168,67,0.25)' : '1px solid rgba(255,255,255,0.1)',
      }}
    >
      <div className="text-[13px] font-semibold leading-tight"
        style={{ color: gold ? '#D4A843' : '#F1F5F9' }}>
        {label}
      </div>
      {sub   && <div className="text-[10px] mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{sub}</div>}
      {price && <div className="text-[11px] font-bold mt-1" style={{ color: '#D4A843' }}>{price}</div>}
      {count && <div className="text-[10px]" style={{ color: 'rgba(255,255,255,0.3)' }}>{count}</div>}
    </motion.button>
  );
}

/* ─── Section row ────────────────────────────────────────────────────── */
function SectionRow({ sec, onClick }: { sec: any; onClick: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left transition-all"
      style={{
        background: hov ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)',
        border: hov ? '1px solid rgba(255,255,255,0.18)' : '1px solid rgba(255,255,255,0.08)',
      }}
    >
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
   MAIN COMPONENT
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
  const {
    cameraStage, setCameraStage,
    seatMap,
    selectedSectionId, setSelectedSectionId,
    seatViewTarget, setSeatViewTarget,
    filterTier, filterAreaSide, filterCount, filterMaxPriceRwf,
    setFilters,
    basket, setBasketOpen,
  } = useArenaStore();

  const [open, setOpen]       = useState(false);
  const [step, setStep]       = useState<Step>('tier');
  const [typing, setTyping]   = useState(false);
  const [rowOpen, setRowOpen] = useState(false);
  const chatRef  = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const inOverhead = cameraStage === 'SEAT_MAP_OVERHEAD';
  const inZoom     = cameraStage === 'SECTION_ZOOM';
  const inSeatView = cameraStage === 'SEAT_VIEW';

  /* scroll chat to bottom on new message */
  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [step, typing]);

  /* typing animation before arena replies */
  const advanceTo = (next: Step) => {
    setTyping(true);
    setTimeout(() => { setTyping(false); setStep(next); }, 700);
  };

  /* close on outside click */
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  useEffect(() => { if (!open) { setStep('tier'); setTyping(false); } }, [open]);
  useEffect(() => { if (!inOverhead) setOpen(false); }, [inOverhead]);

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

  const selectedSection = useMemo(
    () => seatMap?.sections.find((s) => s.id === selectedSectionId) ?? null,
    [seatMap, selectedSectionId]
  );

  const availableSides = useMemo(() => {
    if (!seatMap || filterTier === 'ANY') return [];
    const present = new Set(seatMap.sections.filter((s) => s.tier === filterTier).map((s) => s.areaSide));
    return (TIER_SIDES[filterTier] || []).filter((s) => present.has(s.key));
  }, [seatMap, filterTier]);

  const filteredSections = useMemo(() => {
    if (!seatMap) return [];
    return seatMap.sections.filter(
      (s) =>
        (filterTier === 'ANY' || s.tier === filterTier) &&
        (filterAreaSide === 'ANY' || s.areaSide === filterAreaSide) &&
        s.minPriceRwf <= filterMaxPriceRwf &&
        s.availableSeats > 0
    );
  }, [seatMap, filterTier, filterAreaSide, filterMaxPriceRwf]);

  const activeTier = TIERS.find((t) => t.key === filterTier);

  const stepSection = (dir: -1 | 1) => {
    if (!seatMap) return;
    const pool = filteredSections.length ? filteredSections : seatMap.sections;
    const ci = pool.findIndex((s) => s.id === selectedSectionId);
    const ni = ci < 0 ? 0 : (ci + dir + pool.length) % pool.length;
    setSelectedSectionId(pool[ni].id);
    setRowOpen(false);
  };

  /* ══════════════════════════════════════════════════════════════════════
     STAGE 3 — SEAT VIEW
     ══════════════════════════════════════════════════════════════════════ */
  if (inSeatView && seatViewTarget) {
    const inBasket = basket.some((b) => b.seatId === seatViewTarget.seat.id);
    return (
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl"
        style={{ background: 'rgba(8,12,22,0.97)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(28px)' }}>
        <div className="px-4 py-3 flex flex-wrap items-center gap-3">
          {/* Info */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-0.5 h-9 rounded-full shrink-0" style={{ background: '#D4A843' }} />
            <div className="min-w-0">
              <div className="text-[9px] font-bold uppercase tracking-widest mb-0.5 text-white/40">
                {seatViewTarget.section.tier} · {seatViewTarget.section.gateLabel}
              </div>
              <div className="text-sm font-bold text-white">
                {seatViewTarget.section.name}
                <span className="font-normal text-white/40"> · Row {seatViewTarget.rowLabel} · Seat {seatViewTarget.seat.seatNumber}</span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            {/* Prev/next seat */}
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
                  className="w-8 h-8 flex items-center justify-center text-white/40 hover:text-white transition"
                  style={{ borderRight: dir === -1 ? '1px solid rgba(255,255,255,0.1)' : 'none' }}>
                  {dir === -1 ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              ))}
            </div>

            {/* Category chips */}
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
              Back
            </button>

            <button type="button" disabled={reserving} onClick={onAddToBasket}
              className="h-9 px-5 rounded-xl text-[12px] font-bold flex items-center gap-1.5 transition active:scale-95"
              style={inBasket
                ? { background: 'rgba(37,99,235,0.2)', color: '#93C5FD', border: '1px solid rgba(37,99,235,0.35)' }
                : { background: '#D4A843', color: '#071426', border: 'none' }
              }>
              <Check className="w-3.5 h-3.5" />
              {inBasket ? 'In basket' : reserving ? 'Holding…' : `Add · ${formatRWF(computedSeatPriceRwf)}`}
            </button>

            {basket.length > 0 && (
              <button type="button" onClick={() => setBasketOpen(true)}
                className="relative w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: '#1457A6' }}>
                <ShoppingBag className="w-4 h-4 text-white" />
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-extrabold flex items-center justify-center"
                  style={{ background: '#D4A843', color: '#071426' }}>
                  {basket.length}
                </span>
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
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-3xl">

        <AnimatePresence>
          {rowOpen && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
              className="mb-2 rounded-2xl p-4 shadow-2xl"
              style={{ background: 'rgba(8,12,22,0.98)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-white">{selectedSection.name} — Pick a seat</span>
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
                          onClick={() => { setSeatViewTarget({ section: selectedSection, rowLabel: row.label, seat: st }); setRowOpen(false); setCameraStage('SEAT_VIEW'); }}
                          className="w-7 h-7 rounded-lg text-[10px] font-bold transition"
                          style={inB ? { background: '#1457A6', color: 'white' }
                            : avail ? { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.7)', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer' }
                            : { background: 'transparent', color: 'rgba(255,255,255,0.1)', cursor: 'not-allowed' }
                          }>
                          {st.seatNumber}
                        </button>
                      );
                    })}
                  </div>
                ))}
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
                <div className="text-[9px] font-bold uppercase tracking-widest mb-0.5 text-white/40">
                  {selectedSection.tier} · {selectedSection.gateLabel}
                </div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-sm font-bold text-white">{selectedSection.name}</span>
                  <span className="text-[11px] text-white/40">
                    {selectedSection.availableSeats} available ·{' '}
                    <span style={{ color: '#D4A843' }}>{formatRWF(selectedSection.minPriceRwf)}+</span>
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex rounded-xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.1)' }}>
                {([-1, 1] as const).map((dir) => (
                  <button key={dir} type="button" onClick={() => stepSection(dir)}
                    className="w-8 h-8 flex items-center justify-center text-white/40 hover:text-white transition"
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
                <span className="hidden sm:inline">Pick a seat</span>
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
     STAGE 1 — OVERHEAD — full chat interface
     ══════════════════════════════════════════════════════════════════════ */
  return (
    <div ref={panelRef} className="w-full max-w-xl">

      {/* ── Chat panel ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 280, damping: 26 }}
            className="mb-2 rounded-3xl overflow-hidden shadow-2xl"
            style={{ background: 'rgba(6,10,20,0.98)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(32px)' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 pt-4 pb-3"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg,#1e3a5f,#0f2040)', border: '1px solid rgba(212,168,67,0.4)' }}>
                  <span className="text-[8px] font-black tracking-wider" style={{ color: '#D4A843' }}>BK</span>
                </div>
                <div>
                  <div className="text-[12px] font-bold text-white">BK Arena</div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
                    <span className="text-[10px] text-white/40">Seat assistant · online</span>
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
            <div ref={chatRef} className="px-4 py-4 overflow-y-auto no-scrollbar"
              style={{ maxHeight: 420, minHeight: 180 }}>

              {/* ── Message 1: always visible ── */}
              <ArenaBubble>
                <p className="text-[13px] font-medium text-white/90 leading-snug">
                  Hey! 👋 Welcome to BK Arena Kigali.
                </p>
                <p className="text-[13px] font-medium text-white/90 leading-snug mt-1">
                  Where would you like to sit tonight?
                </p>
                <ChipGrid>
                  {TIERS.map((tier) => {
                    const stats = tierStats[tier.key];
                    if (!stats || stats.available === 0) return null;
                    return (
                      <Chip key={tier.key}
                        label={tier.label}
                        sub={tier.sub}
                        price={`from ${formatRWF(stats.minPrice)}`}
                        count={`${stats.available} seats open`}
                        onClick={() => {
                          setFilters({ filterTier: tier.key, filterAreaSide: 'ANY' });
                          advanceTo((TIER_SIDES[tier.key] || []).length > 0 ? 'side' : 'section');
                        }}
                      />
                    );
                  })}
                  <Chip
                    label="Find best seats for me"
                    sub={`${filterCount} tickets · max ${formatRWF(filterMaxPriceRwf)}`}
                    gold
                    onClick={() => { setOpen(false); onBestAvailable(); }}
                  />
                </ChipGrid>

                {/* Ticket count + price inline */}
                <div className="mt-3 pt-3 flex flex-wrap gap-4 items-center"
                  style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                  <div className="flex items-center gap-2 text-[11px] text-white/40">
                    <span>Tickets</span>
                    <div className="flex items-center gap-1 rounded-lg px-2 py-1"
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <button type="button"
                        onClick={() => setFilters({ filterCount: Math.max(1, filterCount - 1) })}
                        className="w-5 h-5 rounded text-sm font-bold text-white/50 hover:text-white transition">−</button>
                      <span className="text-xs font-bold text-white w-4 text-center">{filterCount}</span>
                      <button type="button"
                        onClick={() => setFilters({ filterCount: Math.min(8, filterCount + 1) })}
                        className="w-5 h-5 rounded text-sm font-bold text-white/50 hover:text-white transition">+</button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-white/40 flex-1 min-w-[140px]">
                    <span className="whitespace-nowrap">Max price</span>
                    <input type="range" min={5000} max={120000} step={5000} value={filterMaxPriceRwf}
                      onChange={(e) => setFilters({ filterMaxPriceRwf: Number(e.target.value) })}
                      className="flex-1 h-1" style={{ accentColor: '#D4A843' }} />
                    <span className="font-bold text-[#D4A843] whitespace-nowrap">{formatRWF(filterMaxPriceRwf)}</span>
                  </div>
                </div>
              </ArenaBubble>

              {/* ── User picked tier ── */}
              {(step === 'side' || step === 'section') && activeTier && (
                <UserBubble label={activeTier.label} sub={activeTier.sub} />
              )}

              {/* ── Typing indicator ── */}
              {typing && (
                <ArenaBubble>
                  <TypingDots />
                </ArenaBubble>
              )}

              {/* ── Message 2: side picker ── */}
              {!typing && step === 'side' && activeTier && availableSides.length > 0 && (
                <ArenaBubble delay={0.05}>
                  <p className="text-[13px] font-medium text-white/90 leading-snug">
                    Nice choice! Which side of the arena would you prefer?
                  </p>
                  <ChipGrid>
                    <Chip
                      label="Any side"
                      sub="Show all sections"
                      onClick={() => { setFilters({ filterAreaSide: 'ANY' }); advanceTo('section'); }}
                    />
                    {availableSides.map((side) => {
                      const cnt = seatMap?.sections
                        .filter((s) => s.tier === activeTier.key && s.areaSide === side.key)
                        .reduce((a, s) => a + s.availableSeats, 0) || 0;
                      return (
                        <Chip key={side.key}
                          label={side.label}
                          sub={side.hint}
                          count={`${cnt} seats`}
                          onClick={() => { setFilters({ filterAreaSide: side.key }); advanceTo('section'); }}
                        />
                      );
                    })}
                  </ChipGrid>
                  <button type="button"
                    onClick={() => { setStep('tier'); setFilters({ filterTier: 'ANY', filterAreaSide: 'ANY' }); }}
                    className="mt-2 text-[11px] text-white/30 hover:text-white/60 transition">
                    ← Change tier
                  </button>
                </ArenaBubble>
              )}

              {/* ── User picked side ── */}
              {!typing && step === 'section' && filterAreaSide !== 'ANY' && (
                <UserBubble
                  label={availableSides.find((s) => s.key === filterAreaSide)?.label || filterAreaSide}
                  sub={availableSides.find((s) => s.key === filterAreaSide)?.hint}
                />
              )}
              {!typing && step === 'section' && filterAreaSide === 'ANY' && activeTier && (
                <UserBubble label="Any side" sub="Show me all sections" />
              )}

              {/* ── Message 3: section list ── */}
              {!typing && step === 'section' && (
                <ArenaBubble delay={0.05}>
                  <p className="text-[13px] font-medium text-white/90 leading-snug">
                    {filteredSections.length > 0
                      ? `Found ${filteredSections.length} section${filteredSections.length > 1 ? 's' : ''} for you. Tap one to zoom in:`
                      : "Hmm, no sections match those filters. Try adjusting the price or tier."}
                  </p>
                  {filteredSections.length > 0 && (
                    <div className="mt-2.5 space-y-1 max-h-48 overflow-y-auto pr-0.5 no-scrollbar">
                      {filteredSections.map((sec) => (
                        <SectionRow key={sec.id} sec={sec}
                          onClick={() => { setSelectedSectionId(sec.id); setCameraStage('SECTION_ZOOM'); setOpen(false); }}
                        />
                      ))}
                    </div>
                  )}
                  <button type="button"
                    onClick={() => {
                      setStep(availableSides.length > 0 ? 'side' : 'tier');
                      setFilters(availableSides.length > 0 ? { filterAreaSide: 'ANY' } : { filterTier: 'ANY', filterAreaSide: 'ANY' });
                    }}
                    className="mt-2 text-[11px] text-white/30 hover:text-white/60 transition">
                    ← {availableSides.length > 0 ? 'Change side' : 'Change tier'}
                  </button>
                </ArenaBubble>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Chat input trigger bar ── */}
      <motion.button type="button"
        onClick={() => setOpen(!open)}
        whileTap={{ scale: 0.99 }}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left shadow-2xl transition-all"
        style={{
          background: 'rgba(8,12,22,0.97)',
          border: open ? '1px solid rgba(212,168,67,0.35)' : '1px solid rgba(255,255,255,0.1)',
          backdropFilter: 'blur(28px)',
        }}
      >
        {/* BK avatar */}
        <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg,#1e3a5f,#0f2040)', border: '1px solid rgba(212,168,67,0.4)' }}>
          <span className="text-[8px] font-black tracking-wider" style={{ color: '#D4A843' }}>BK</span>
        </div>

        {/* Prompt */}
        <div className="flex-1 min-w-0">
          {filterTier !== 'ANY' ? (
            <div className="text-[12px] font-semibold text-white">
              {activeTier?.label}
              {filterAreaSide !== 'ANY' && <span className="text-white/50"> · {filterAreaSide} side</span>}
              <span className="text-white/35"> · {filteredSections.length} sections</span>
            </div>
          ) : (
            <span className="text-[13px] font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>
              Where do you want to sit?
            </span>
          )}
        </div>

        {/* Basket or hint */}
        {basket.length > 0 ? (
          <button type="button"
            onClick={(e) => { e.stopPropagation(); setBasketOpen(true); }}
            className="flex items-center gap-1.5 h-7 px-2.5 rounded-xl text-[11px] font-bold shrink-0"
            style={{ background: '#D4A843', color: '#071426' }}>
            <ShoppingBag className="w-3 h-3" />
            {basket.length} · {formatRWF(basketSubtotal)}
          </button>
        ) : (
          <span className="text-[11px] shrink-0 font-medium px-3 py-1.5 rounded-xl"
            style={{ background: 'rgba(212,168,67,0.1)', color: '#D4A843', border: '1px solid rgba(212,168,67,0.2)' }}>
            Browse
          </span>
        )}
      </motion.button>
    </div>
  );
}
