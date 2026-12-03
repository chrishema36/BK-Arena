/**
 * SeatCommandBar — Spotlight-style smart seat picker
 *
 * Stage 1 (OVERHEAD):  Collapsed pill → tap → Tier cards → Side diagram → Section chips
 * Stage 2 (SECTION):   Slim bar with section info + seat grid toggle + prev/next
 * Stage 3 (SEAT_VIEW): Action bar with seat info + category + Add to basket CTA
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import { api, getOrCreateSessionToken } from '../services/api';
import { useArenaStore } from '../stores/useArenaStore';
import type { BasketSeatEntry, SeatNode, SeatingSectionNode } from '../types';

/* ─── Tier visual config ─────────────────────────────────────────────── */
const TIERS = [
  {
    key: 'COURTSIDE',
    label: 'Courtside',
    emoji: '🏀',
    description: 'Front-row court access',
    accent: '#E9B94B',
    glow: 'rgba(233,185,75,0.18)',
    border: 'rgba(233,185,75,0.3)',
  },
  {
    key: 'VIP',
    label: 'VIP Suites',
    emoji: '✨',
    description: 'Premium hospitality level',
    accent: '#C9A87A',
    glow: 'rgba(201,168,122,0.18)',
    border: 'rgba(201,168,122,0.3)',
  },
  {
    key: 'LOWER',
    label: 'Lower Bowl',
    emoji: '🎯',
    description: 'Close to the action',
    accent: '#38BDF8',
    glow: 'rgba(56,189,248,0.15)',
    border: 'rgba(56,189,248,0.25)',
  },
  {
    key: 'UPPER',
    label: 'Upper Bowl',
    emoji: '🏟️',
    description: 'Full arena panorama',
    accent: '#818CF8',
    glow: 'rgba(129,140,248,0.15)',
    border: 'rgba(129,140,248,0.25)',
  },
  {
    key: 'FLOOR',
    label: 'Floor',
    emoji: '⚡',
    description: 'Standing / general floor',
    accent: '#34D399',
    glow: 'rgba(52,211,153,0.15)',
    border: 'rgba(52,211,153,0.25)',
  },
];

/* Sides that exist per tier */
const TIER_SIDES: Record<string, { key: string; label: string; angle: number }[]> = {
  COURTSIDE: [
    { key: 'NORTH', label: 'North', angle: 90 },
    { key: 'SOUTH', label: 'South', angle: 270 },
  ],
  VIP: [
    { key: 'NORTH', label: 'North', angle: 90 },
    { key: 'SOUTH', label: 'South', angle: 270 },
  ],
  LOWER: [
    { key: 'NORTH', label: 'North', angle: 90 },
    { key: 'EAST',  label: 'East',  angle: 0 },
    { key: 'SOUTH', label: 'South', angle: 270 },
    { key: 'WEST',  label: 'West',  angle: 180 },
  ],
  UPPER: [
    { key: 'NORTH', label: 'North', angle: 90 },
    { key: 'EAST',  label: 'East',  angle: 0 },
    { key: 'SOUTH', label: 'South', angle: 270 },
    { key: 'WEST',  label: 'West',  angle: 180 },
  ],
};

/* ─── Mini arena top-down diagram ───────────────────────────────────── */
function ArenaDiagram({
  activeSide,
  onSideClick,
  tierKey,
  accent,
}: {
  activeSide: string;
  onSideClick: (side: string) => void;
  tierKey: string;
  accent: string;
}) {
  const sides = TIER_SIDES[tierKey] || [];
  const size = 96;
  const cx = size / 2;
  const cy = size / 2;
  const rx = 36;
  const ry = 28;

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Court */}
        <rect x={cx - 20} y={cy - 14} width={40} height={28} rx={3} fill="rgba(100,180,220,0.15)" stroke="rgba(100,180,220,0.3)" strokeWidth={0.8} />
        {/* Centre circle */}
        <circle cx={cx} cy={cy} r={6} fill="none" stroke="rgba(100,180,220,0.25)" strokeWidth={0.8} />
        {/* Bowl ellipse */}
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={1.5} />

        {/* Side arcs — clickable */}
        {sides.map((side) => {
          const rad = (side.angle * Math.PI) / 180;
          const px = cx + Math.cos(rad) * (rx + 5);
          const py = cy - Math.sin(rad) * (ry + 5);
          const isActive = activeSide === side.key || activeSide === 'ANY';
          return (
            <g key={side.key} style={{ cursor: 'pointer' }} onClick={() => onSideClick(side.key)}>
              <circle
                cx={px} cy={py} r={6.5}
                fill={isActive && activeSide === side.key ? accent : 'rgba(255,255,255,0.06)'}
                stroke={isActive && activeSide === side.key ? accent : 'rgba(255,255,255,0.12)'}
                strokeWidth={1}
              />
              <text
                x={px} y={py + 1}
                textAnchor="middle" dominantBaseline="middle"
                fontSize={5} fontWeight="700" fontFamily="system-ui"
                fill={activeSide === side.key ? '#071426' : 'rgba(255,255,255,0.5)'}
                style={{ pointerEvents: 'none' }}
              >
                {side.label[0]}
              </text>
            </g>
          );
        })}
      </svg>
      <span className="text-[9px] text-white/30 font-semibold uppercase tracking-widest">Tap a side</span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════ */
interface SeatCommandBarProps {
  onAddToBasket: () => void;
  onBestAvailable: () => void;
  reserving: boolean;
  selectedCategoryId: string;
  setSelectedCategoryId: (id: string) => void;
  computedSeatPriceRwf: number;
  basketSubtotal: number;
}

export function SeatCommandBar({
  onAddToBasket,
  onBestAvailable,
  reserving,
  selectedCategoryId,
  setSelectedCategoryId,
  computedSeatPriceRwf,
  basketSubtotal,
}: SeatCommandBarProps) {
  const {
    cameraStage, setCameraStage,
    seatMap,
    selectedSectionId, setSelectedSectionId,
    seatViewTarget, setSeatViewTarget,
    filterTier, filterAreaSide, filterCount, filterMaxPriceRwf, filterAccessibleOnly,
    setFilters,
    basket, setBasketOpen,
    quickMultiSelect,
  } = useArenaStore();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'tier' | 'side' | 'section'>('tier');
  const [rowDrawerOpen, setRowDrawerOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  const inOverhead  = cameraStage === 'SEAT_MAP_OVERHEAD';
  const inZoom      = cameraStage === 'SECTION_ZOOM';
  const inSeatView  = cameraStage === 'SEAT_VIEW';

  /* Close on outside click */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  /* Reset step when closed */
  useEffect(() => { if (!open) setStep('tier'); }, [open]);

  /* Auto-close when stage changes away from overhead */
  useEffect(() => { if (!inOverhead) setOpen(false); }, [inOverhead]);

  /* ── Derived data ── */
  const tierStats = useMemo(() => {
    if (!seatMap) return {};
    const stats: Record<string, { available: number; minPrice: number; sections: number }> = {};
    for (const sec of seatMap.sections) {
      if (!stats[sec.tier]) stats[sec.tier] = { available: 0, minPrice: Infinity, sections: 0 };
      stats[sec.tier].available += sec.availableSeats;
      stats[sec.tier].sections += 1;
      if (sec.minPriceRwf < stats[sec.tier].minPrice) stats[sec.tier].minPrice = sec.minPriceRwf;
    }
    return stats;
  }, [seatMap]);

  const selectedSection = useMemo(
    () => seatMap?.sections.find((s) => s.id === selectedSectionId) ?? null,
    [seatMap, selectedSectionId]
  );

  const availableSidesForTier = useMemo(() => {
    if (!seatMap || filterTier === 'ANY') return [];
    const sides = new Set(seatMap.sections.filter((s) => s.tier === filterTier).map((s) => s.areaSide));
    return (TIER_SIDES[filterTier] || []).filter((s) => sides.has(s.key));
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

  const stepSectionByOffset = (dir: -1 | 1) => {
    if (!seatMap) return;
    const pool = filteredSections.length > 0 ? filteredSections : seatMap.sections;
    const curIdx = pool.findIndex((s) => s.id === selectedSectionId);
    const nextIdx = curIdx < 0 ? 0 : (curIdx + dir + pool.length) % pool.length;
    setSelectedSectionId(pool[nextIdx].id);
    setRowDrawerOpen(false);
  };

  /* ══════════════════════════════════════════════════════════════════
     STAGE 3 — SEAT VIEW
     ══════════════════════════════════════════════════════════════════ */
  if (inSeatView && seatViewTarget) {
    const inBasket = basket.some((b) => b.seatId === seatViewTarget.seat.id);
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl"
        style={{ background: 'rgba(5,10,20,0.95)', border: '1px solid rgba(255,255,255,0.09)', backdropFilter: 'blur(28px)' }}
      >
        <div className="px-4 py-3 flex flex-wrap items-center gap-3">
          {/* Seat info */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-1 h-10 rounded-full shrink-0" style={{ background: '#E9B94B' }} />
            <div className="min-w-0">
              <div className="text-[9px] font-extrabold uppercase tracking-widest text-[#E9B94B]/70 mb-0.5">
                {seatViewTarget.section.tier} · {seatViewTarget.section.gateLabel}
              </div>
              <div className="text-sm font-extrabold text-white leading-tight">
                {seatViewTarget.section.name}
                <span className="text-white/40 font-semibold"> · Row {seatViewTarget.rowLabel} · Seat {seatViewTarget.seat.seatNumber}</span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {/* Prev / next seat */}
            <div className="flex items-center rounded-xl overflow-hidden border border-white/8" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <button type="button" onClick={() => {
                /* step seat logic handled in parent via setSeatViewTarget */
                const flatSeats: { rowLabel: string; seat: SeatNode }[] = [];
                for (const r of seatViewTarget.section.rows)
                  for (const st of r.seats)
                    if (st.status === 'AVAILABLE' || basket.some((b) => b.seatId === st.id))
                      flatSeats.push({ rowLabel: r.label, seat: st });
                const idx = flatSeats.findIndex((x) => x.seat.id === seatViewTarget.seat.id);
                const next = flatSeats[(idx - 1 + flatSeats.length) % flatSeats.length];
                if (next) setSeatViewTarget({ section: seatViewTarget.section, rowLabel: next.rowLabel, seat: next.seat });
              }}
                className="w-8 h-8 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/8 transition border-r border-white/8">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => {
                const flatSeats: { rowLabel: string; seat: SeatNode }[] = [];
                for (const r of seatViewTarget.section.rows)
                  for (const st of r.seats)
                    if (st.status === 'AVAILABLE' || basket.some((b) => b.seatId === st.id))
                      flatSeats.push({ rowLabel: r.label, seat: st });
                const idx = flatSeats.findIndex((x) => x.seat.id === seatViewTarget.seat.id);
                const next = flatSeats[(idx + 1) % flatSeats.length];
                if (next) setSeatViewTarget({ section: seatViewTarget.section, rowLabel: next.rowLabel, seat: next.seat });
              }}
                className="w-8 h-8 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/8 transition">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Category chips */}
            <div className="hidden sm:flex items-center gap-1 overflow-x-auto max-w-[220px]">
              {seatMap?.ticketCategories.map((tc) => (
                <button key={tc.id} type="button" onClick={() => setSelectedCategoryId(tc.id)}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap border transition shrink-0"
                  style={selectedCategoryId === tc.id
                    ? { background: 'rgba(20,87,166,0.6)', color: 'white', border: '1px solid rgba(56,189,248,0.4)' }
                    : { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.08)' }
                  }>
                  {tc.name}
                </button>
              ))}
            </div>

            {/* Back */}
            <button type="button"
              onClick={() => { setSeatViewTarget(null); setCameraStage('SECTION_ZOOM'); }}
              className="h-8 px-3 rounded-xl text-[11px] font-semibold text-white/50 hover:text-white border border-white/8 hover:border-white/20 transition"
              style={{ background: 'rgba(255,255,255,0.04)' }}>
              Back
            </button>

            {/* Add CTA */}
            <button type="button" disabled={reserving} onClick={onAddToBasket}
              className="h-9 px-5 rounded-xl text-[12px] font-extrabold flex items-center gap-1.5 shadow-lg transition whitespace-nowrap active:scale-95"
              style={inBasket
                ? { background: 'rgba(56,189,248,0.2)', color: '#38BDF8', border: '1px solid rgba(56,189,248,0.4)' }
                : { background: '#E9B94B', color: '#071426' }
              }>
              {inBasket
                ? <><Check className="w-3.5 h-3.5" /> In basket</>
                : reserving
                ? <><Sparkles className="w-3.5 h-3.5 animate-pulse" /> Holding…</>
                : <><Check className="w-3.5 h-3.5" /> Add · {formatRWF(computedSeatPriceRwf)}</>
              }
            </button>

            {basket.length > 0 && (
              <button type="button" onClick={() => setBasketOpen(true)}
                className="relative w-9 h-9 rounded-xl bg-[#1457A6] hover:bg-[#1968C4] flex items-center justify-center transition shrink-0">
                <ShoppingBag className="w-4 h-4 text-white" />
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E9B94B] text-[#071426] text-[9px] font-extrabold flex items-center justify-center">
                  {basket.length}
                </span>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  /* ══════════════════════════════════════════════════════════════════
     STAGE 2 — SECTION ZOOM
     ══════════════════════════════════════════════════════════════════ */
  if (inZoom && selectedSection) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-3xl"
        ref={barRef}
      >
        {/* Row/seat grid drawer */}
        <AnimatePresence>
          {rowDrawerOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mb-2 rounded-2xl p-4 shadow-2xl"
              style={{ background: 'rgba(5,10,20,0.97)', border: '1px solid rgba(56,189,248,0.2)' }}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="text-xs font-extrabold text-white">{selectedSection.name}</span>
                  <span className="ml-2 text-[10px] text-white/40">{selectedSection.availableSeats} seats available</span>
                </div>
                <button type="button" onClick={() => setRowDrawerOpen(false)}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white/40 hover:text-white"
                  style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1 no-scrollbar">
                {selectedSection.rows.map((row) => (
                  <div key={row.id} className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono font-bold text-white/30 w-5 shrink-0">{row.label}</span>
                    {row.seats.map((st) => {
                      const inB = basket.some((b) => b.seatId === st.id);
                      const avail = st.status === 'AVAILABLE';
                      return (
                        <button key={st.id} type="button"
                          disabled={!avail && !inB}
                          onClick={() => { setSeatViewTarget({ section: selectedSection, rowLabel: row.label, seat: st }); setRowDrawerOpen(false); setCameraStage('SEAT_VIEW'); }}
                          className="w-7 h-7 rounded-lg text-[10px] font-bold transition"
                          style={inB
                            ? { background: '#38BDF8', color: '#071426' }
                            : avail
                            ? { background: 'rgba(20,87,166,0.6)', color: 'white', cursor: 'pointer' }
                            : { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.15)', cursor: 'not-allowed' }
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

        {/* Main section bar */}
        <div className="rounded-2xl shadow-2xl overflow-hidden"
          style={{ background: 'rgba(5,10,20,0.95)', border: '1px solid rgba(255,255,255,0.09)', backdropFilter: 'blur(28px)' }}>
          <div className="px-4 py-3 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-1 h-10 rounded-full shrink-0"
                style={{ background: TIERS.find((t) => t.key === selectedSection.tier)?.accent || '#38BDF8' }} />
              <div className="min-w-0">
                <div className="text-[9px] font-extrabold uppercase tracking-widest mb-0.5"
                  style={{ color: TIERS.find((t) => t.key === selectedSection.tier)?.accent || '#38BDF8' }}>
                  {selectedSection.tier} · {selectedSection.gateLabel}
                </div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-sm font-extrabold text-white">{selectedSection.name}</span>
                  <span className="text-[11px] text-white/40">
                    {selectedSection.availableSeats} open ·{' '}
                    <span className="font-bold" style={{ color: TIERS.find((t) => t.key === selectedSection.tier)?.accent || '#E9B94B' }}>
                      {formatRWF(selectedSection.minPriceRwf)}+
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex items-center rounded-xl overflow-hidden border border-white/8" style={{ background: 'rgba(255,255,255,0.04)' }}>
                <button type="button" onClick={() => stepSectionByOffset(-1)}
                  className="w-8 h-8 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/8 transition border-r border-white/8">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => stepSectionByOffset(1)}
                  className="w-8 h-8 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/8 transition">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button type="button" onClick={() => setRowDrawerOpen(!rowDrawerOpen)}
                className="flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] font-bold border transition"
                style={rowDrawerOpen
                  ? { background: 'rgba(56,189,248,0.15)', color: '#38BDF8', border: '1px solid rgba(56,189,248,0.4)' }
                  : { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.08)' }
                }>
                <Grid2x2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Pick seat</span>
              </button>

              {basket.length > 0 && (
                <button type="button" onClick={() => setBasketOpen(true)}
                  className="flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] font-extrabold"
                  style={{ background: '#E9B94B', color: '#071426' }}>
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

  /* ══════════════════════════════════════════════════════════════════
     STAGE 1 — OVERHEAD — command bar
     ══════════════════════════════════════════════════════════════════ */
  return (
    <div ref={barRef} className="w-full max-w-2xl">
      {/* ── Expanded panel ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="mb-2 rounded-2xl overflow-hidden shadow-2xl"
            style={{ background: 'rgba(5,10,20,0.98)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(32px)' }}
          >
            {/* Panel header */}
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <div className="flex items-center gap-2">
                {step !== 'tier' && (
                  <button type="button"
                    onClick={() => {
                      if (step === 'section') setStep('side');
                      else if (step === 'side') { setStep('tier'); setFilters({ filterTier: 'ANY', filterAreaSide: 'ANY' }); }
                    }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-white/50 hover:text-white transition"
                    style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                )}
                <div>
                  <div className="text-xs font-extrabold text-white">
                    {step === 'tier' ? 'Where do you want to sit?' : step === 'side' ? `${activeTier?.label} — Pick a side` : `${activeTier?.label} · ${filterAreaSide === 'ANY' ? 'All sides' : filterAreaSide} — Choose a section`}
                  </div>
                  <div className="text-[10px] text-white/35 mt-0.5">
                    {step === 'tier' ? 'Tap a tier to browse sections' : step === 'side' ? 'Select which side of the arena' : `${filteredSections.length} sections with available seats`}
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setOpen(false)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white/40 hover:text-white transition"
                style={{ background: 'rgba(255,255,255,0.06)' }}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="px-4 pb-4">

              {/* ── STEP 1: Tier cards ── */}
              {step === 'tier' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
                  {TIERS.map((tier) => {
                    const stats = tierStats[tier.key];
                    if (!stats || stats.available === 0) return null;
                    return (
                      <motion.button
                        key={tier.key}
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          setFilters({ filterTier: tier.key, filterAreaSide: 'ANY' });
                          const hasSides = (TIER_SIDES[tier.key] || []).length > 0;
                          setStep(hasSides ? 'side' : 'section');
                        }}
                        className="relative text-left p-3.5 rounded-xl transition overflow-hidden"
                        style={{ background: tier.glow, border: `1px solid ${tier.border}` }}
                      >
                        <div className="text-xl mb-1.5">{tier.emoji}</div>
                        <div className="text-sm font-extrabold text-white leading-tight">{tier.label}</div>
                        <div className="text-[10px] text-white/50 mt-0.5">{tier.description}</div>
                        <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
                          <span className="text-[11px] font-extrabold" style={{ color: tier.accent }}>
                            from {formatRWF(stats.minPrice)}
                          </span>
                        </div>
                        <div className="mt-1 text-[10px] font-semibold text-white/35">
                          {stats.available} seats open
                        </div>
                      </motion.button>
                    );
                  })}

                  {/* Best Available shortcut */}
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    disabled={reserving}
                    onClick={() => { setOpen(false); onBestAvailable(); }}
                    className="relative text-left p-3.5 rounded-xl transition col-span-2 sm:col-span-1"
                    style={{ background: 'rgba(233,185,75,0.12)', border: '1px solid rgba(233,185,75,0.3)' }}
                  >
                    <div className="text-xl mb-1.5">🎲</div>
                    <div className="text-sm font-extrabold text-[#E9B94B] leading-tight">Best Available</div>
                    <div className="text-[10px] text-white/50 mt-0.5">We pick the best seats for you</div>
                    <div className="mt-2 text-[11px] font-bold text-[#E9B94B]/70">
                      {filterCount} tickets · {formatRWF(filterMaxPriceRwf)} max
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-[#E9B94B]/50">
                      <span>Adjust in</span>
                      <button type="button" onClick={(e) => { e.stopPropagation(); setStep('tier'); }}
                        className="underline hover:text-[#E9B94B]">filters</button>
                    </div>
                  </motion.button>
                </div>
              )}

              {/* ── STEP 2: Side picker with arena diagram ── */}
              {step === 'side' && activeTier && (
                <div className="mt-2 flex flex-col sm:flex-row items-center gap-4">
                  {/* Diagram */}
                  <ArenaDiagram
                    tierKey={activeTier.key}
                    activeSide={filterAreaSide}
                    accent={activeTier.accent}
                    onSideClick={(side) => {
                      setFilters({ filterAreaSide: side });
                      setStep('section');
                    }}
                  />

                  {/* Side cards */}
                  <div className="flex-1 grid grid-cols-2 gap-2 w-full">
                    <button type="button"
                      onClick={() => { setFilters({ filterAreaSide: 'ANY' }); setStep('section'); }}
                      className="p-3 rounded-xl text-left transition"
                      style={{ background: filterAreaSide === 'ANY' ? `${activeTier.glow}` : 'rgba(255,255,255,0.04)', border: `1px solid ${filterAreaSide === 'ANY' ? activeTier.border : 'rgba(255,255,255,0.08)'}` }}>
                      <div className="text-sm">🌐</div>
                      <div className="text-xs font-extrabold text-white mt-1">All sides</div>
                      <div className="text-[10px] text-white/40">Show everything</div>
                    </button>
                    {availableSidesForTier.map((side) => {
                      const sideCount = seatMap?.sections.filter((s) => s.tier === activeTier.key && s.areaSide === side.key).reduce((a, s) => a + s.availableSeats, 0) || 0;
                      const icons: Record<string, string> = { NORTH: '⬆️', SOUTH: '⬇️', EAST: '➡️', WEST: '⬅️' };
                      return (
                        <motion.button key={side.key} type="button"
                          whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                          onClick={() => { setFilters({ filterAreaSide: side.key }); setStep('section'); }}
                          className="p-3 rounded-xl text-left transition"
                          style={{
                            background: filterAreaSide === side.key ? activeTier.glow : 'rgba(255,255,255,0.04)',
                            border: `1px solid ${filterAreaSide === side.key ? activeTier.border : 'rgba(255,255,255,0.08)'}`,
                          }}>
                          <div className="text-sm">{icons[side.key] || '📍'}</div>
                          <div className="text-xs font-extrabold text-white mt-1">{side.label} Stand</div>
                          <div className="text-[10px] mt-0.5" style={{ color: activeTier.accent }}>{sideCount} seats</div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── STEP 3: Section list ── */}
              {step === 'section' && (
                <div className="mt-2 space-y-1.5 max-h-56 overflow-y-auto pr-1 no-scrollbar">
                  {filteredSections.length === 0 ? (
                    <div className="text-center py-6 text-sm text-white/30">No sections match your filters.</div>
                  ) : (
                    filteredSections.map((sec) => (
                      <motion.button
                        key={sec.id}
                        type="button"
                        whileHover={{ x: 3 }}
                        onClick={() => { setSelectedSectionId(sec.id); setCameraStage('SECTION_ZOOM'); setOpen(false); }}
                        className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition text-left"
                        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-1.5 h-6 rounded-full shrink-0" style={{ background: activeTier?.accent || '#38BDF8' }} />
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white truncate">{sec.name}</div>
                            <div className="text-[10px] text-white/35">{sec.gateLabel}</div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 ml-3">
                          <div className="text-[11px] font-extrabold" style={{ color: activeTier?.accent || '#E9B94B' }}>
                            {formatRWF(sec.minPriceRwf)}+
                          </div>
                          <div className="text-[10px] text-white/35">{sec.availableSeats} open</div>
                        </div>
                      </motion.button>
                    ))
                  )}
                </div>
              )}

              {/* ── Ticket count + price range (compact footer) ── */}
              {step === 'tier' && (
                <div className="mt-3 flex flex-wrap items-center gap-3 pt-3 border-t border-white/6">
                  <div className="flex items-center gap-2 text-[11px] text-white/50">
                    <span className="font-semibold">Tickets</span>
                    <div className="flex items-center gap-1.5 rounded-lg px-2 py-1" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <button type="button" onClick={() => setFilters({ filterCount: Math.max(1, filterCount - 1) })}
                        className="w-5 h-5 rounded flex items-center justify-center text-white/60 hover:text-white font-bold transition text-sm">−</button>
                      <span className="w-4 text-center text-xs font-extrabold text-white">{filterCount}</span>
                      <button type="button" onClick={() => setFilters({ filterCount: Math.min(8, filterCount + 1) })}
                        className="w-5 h-5 rounded flex items-center justify-center text-white/60 hover:text-white font-bold transition text-sm">+</button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-white/50 flex-1 min-w-[140px]">
                    <span className="font-semibold whitespace-nowrap">Max price</span>
                    <input type="range" min={5000} max={120000} step={5000} value={filterMaxPriceRwf}
                      onChange={(e) => setFilters({ filterMaxPriceRwf: Number(e.target.value) })}
                      className="flex-1 accent-[#E9B94B] h-1" />
                    <span className="font-extrabold text-[#E9B94B] whitespace-nowrap">{formatRWF(filterMaxPriceRwf)}</span>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Collapsed pill bar ── */}
      <motion.button
        type="button"
        onClick={() => setOpen(!open)}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl transition"
        style={{ background: 'rgba(5,10,20,0.95)', border: open ? '1px solid rgba(233,185,75,0.3)' : '1px solid rgba(255,255,255,0.09)', backdropFilter: 'blur(28px)' }}
      >
        {/* Search icon */}
        <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: open ? 'rgba(233,185,75,0.15)' : 'rgba(255,255,255,0.06)' }}>
          <Search className="w-4 h-4" style={{ color: open ? '#E9B94B' : 'rgba(255,255,255,0.4)' }} />
        </div>

        {/* Prompt text */}
        <div className="flex-1 min-w-0 text-left">
          {filterTier !== 'ANY' ? (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold" style={{ color: activeTier?.accent || '#E9B94B' }}>
                {activeTier?.emoji} {activeTier?.label}
              </span>
              {filterAreaSide !== 'ANY' && (
                <>
                  <span className="text-white/20 text-xs">·</span>
                  <span className="text-xs font-semibold text-white/60">{filterAreaSide} Stand</span>
                </>
              )}
              <span className="text-white/20 text-xs">·</span>
              <span className="text-[11px] text-white/40">{filteredSections.length} sections</span>
            </div>
          ) : (
            <span className="text-sm font-semibold text-white/35">Where do you want to sit?</span>
          )}
        </div>

        {/* Right side: basket or step indicator */}
        <div className="flex items-center gap-2 shrink-0">
          {basket.length > 0 ? (
            <button type="button" onClick={(e) => { e.stopPropagation(); setBasketOpen(true); }}
              className="flex items-center gap-1.5 h-7 px-2.5 rounded-xl font-extrabold text-[11px]"
              style={{ background: '#E9B94B', color: '#071426' }}>
              <ShoppingBag className="w-3.5 h-3.5" />
              {basket.length} · {formatRWF(basketSubtotal)}
            </button>
          ) : (
            <div className="flex items-center gap-1 text-[10px] text-white/25 font-semibold">
              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wide"
                style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.3)' }}>
                1. SECTION
              </span>
              <span>› 2. SEAT › 3. PAY</span>
            </div>
          )}
          <div className="w-px h-5 bg-white/8" />
          <Sparkles className="w-3.5 h-3.5" style={{ color: open ? '#E9B94B' : 'rgba(255,255,255,0.2)' }} />
        </div>
      </motion.button>
    </div>
  );
}
