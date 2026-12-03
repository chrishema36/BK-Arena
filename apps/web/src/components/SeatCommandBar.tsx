/**
 * SeatCommandBar — conversational seat-picker
 *
 * Looks and feels like a chat thread between the user and the arena:
 *   Arena asks a question → user taps a card to reply → arena responds
 *
 * Stage OVERHEAD  → 3-step chat: Tier → Side → Section
 * Stage SECTION   → compact section bar
 * Stage SEAT_VIEW → action bar
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Grid2x2, ShoppingBag, X } from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';
import type { SeatNode } from '../types';

/* ─── Design tokens — no neon, professional palette ─────────────────── */
const C = {
  bg:        'rgba(8, 12, 22, 0.97)',
  bgPanel:   'rgba(12, 18, 32, 0.98)',
  border:    'rgba(255,255,255,0.08)',
  borderHov: 'rgba(255,255,255,0.18)',
  gold:      '#D4A843',       // warm gold — primary accent
  goldBg:    'rgba(212,168,67,0.10)',
  goldBorder:'rgba(212,168,67,0.25)',
  blue:      '#2563EB',       // professional blue
  blueBg:    'rgba(37,99,235,0.15)',
  blueBorder:'rgba(37,99,235,0.35)',
  silver:    '#94A3B8',       // slate silver — secondary text
  white:     '#F1F5F9',
  dim:       'rgba(255,255,255,0.35)',
  dimmer:    'rgba(255,255,255,0.18)',
  dimmost:   'rgba(255,255,255,0.08)',
};

/* ─── Tier definitions — clean, no emojis ───────────────────────────── */
const TIERS = [
  { key: 'COURTSIDE', label: 'Courtside',   desc: 'Front row, court level',    dot: '#D4A843' },
  { key: 'VIP',       label: 'VIP Suites',  desc: 'Private suite hospitality', dot: '#94A3B8' },
  { key: 'LOWER',     label: 'Lower Bowl',  desc: 'Close to the action',       dot: '#2563EB' },
  { key: 'UPPER',     label: 'Upper Bowl',  desc: 'Full arena panoramic view', dot: '#475569' },
  { key: 'FLOOR',     label: 'Floor',       desc: 'General floor standing',    dot: '#334155' },
];

/* ─── Sides per tier ────────────────────────────────────────────────── */
const TIER_SIDES: Record<string, { key: string; label: string }[]> = {
  COURTSIDE: [{ key: 'NORTH', label: 'North Side' }, { key: 'SOUTH', label: 'South Side' }],
  VIP:       [{ key: 'NORTH', label: 'North Side' }, { key: 'SOUTH', label: 'South Side' }],
  LOWER:     [{ key: 'NORTH', label: 'North Side' }, { key: 'SOUTH', label: 'South Side' }, { key: 'WEST', label: 'West End' }, { key: 'EAST', label: 'East End' }],
  UPPER:     [{ key: 'NORTH', label: 'North Side' }, { key: 'SOUTH', label: 'South Side' }, { key: 'WEST', label: 'West End' }, { key: 'EAST', label: 'East End' }],
};

/* ─── Chat bubble helpers ────────────────────────────────────────────── */
function ArenaBubble({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="flex items-start gap-2.5 mb-3"
    >
      {/* Avatar */}
      <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center mt-0.5"
        style={{ background: C.goldBg, border: `1px solid ${C.goldBorder}` }}>
        <span className="text-[9px] font-extrabold tracking-widest" style={{ color: C.gold }}>BK</span>
      </div>
      <div className="flex-1 min-w-0">{children}</div>
    </motion.div>
  );
}

function QuestionText({ text }: { text: string }) {
  return (
    <p className="text-[13px] font-semibold mb-2.5 leading-snug" style={{ color: C.white }}>
      {text}
    </p>
  );
}

/* ─── Top-down arena diagram (SVG) ──────────────────────────────────── */
function ArenaDiagram({ activeSide, onSideClick, tierKey }: {
  activeSide: string;
  onSideClick: (s: string) => void;
  tierKey: string;
}) {
  const sides = TIER_SIDES[tierKey] || [];
  const W = 110; const H = 80;
  const cx = W / 2; const cy = H / 2;
  const rx = 44; const ry = 32;

  const positions: Record<string, [number, number]> = {
    NORTH: [cx, cy - ry - 9],
    SOUTH: [cx, cy + ry + 9],
    WEST:  [cx - rx - 9, cy],
    EAST:  [cx + rx + 9, cy],
  };

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="shrink-0">
      {/* Court */}
      <rect x={cx-22} y={cy-15} width={44} height={30} rx={2}
        fill="rgba(37,99,235,0.08)" stroke="rgba(37,99,235,0.2)" strokeWidth={0.8}/>
      <circle cx={cx} cy={cy} r={6} fill="none" stroke="rgba(37,99,235,0.2)" strokeWidth={0.8}/>
      {/* Bowl outline */}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry}
        fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={1.5}/>
      {/* Side dots */}
      {sides.map((s) => {
        const [px, py] = positions[s.key] || [cx, cy];
        const isActive = activeSide === s.key;
        return (
          <g key={s.key} style={{ cursor: 'pointer' }} onClick={() => onSideClick(s.key)}>
            <circle cx={px} cy={py} r={7}
              fill={isActive ? C.gold : 'rgba(255,255,255,0.06)'}
              stroke={isActive ? C.gold : 'rgba(255,255,255,0.12)'}
              strokeWidth={1}/>
            <text x={px} y={py + 1} textAnchor="middle" dominantBaseline="middle"
              fontSize={5} fontWeight="800" fontFamily="system-ui"
              fill={isActive ? '#071426' : 'rgba(255,255,255,0.4)'}
              style={{ pointerEvents: 'none' }}>
              {s.key[0]}
            </text>
          </g>
        );
      })}
    </svg>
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
  const [step, setStep]       = useState<'tier' | 'side' | 'section'>('tier');
  const [rowOpen, setRowOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  const inOverhead = cameraStage === 'SEAT_MAP_OVERHEAD';
  const inZoom     = cameraStage === 'SECTION_ZOOM';
  const inSeatView = cameraStage === 'SEAT_VIEW';

  /* Close on outside click */
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  useEffect(() => { if (!open) setStep('tier'); }, [open]);
  useEffect(() => { if (!inOverhead) setOpen(false); }, [inOverhead]);

  /* ── derived ── */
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

  const activeTier  = TIERS.find((t) => t.key === filterTier);
  const activeTierStats = filterTier !== 'ANY' ? tierStats[filterTier] : null;

  const stepSection = (dir: -1 | 1) => {
    if (!seatMap) return;
    const pool = filteredSections.length ? filteredSections : seatMap.sections;
    const ci = pool.findIndex((s) => s.id === selectedSectionId);
    const ni = ci < 0 ? 0 : (ci + dir + pool.length) % pool.length;
    setSelectedSectionId(pool[ni].id);
    setRowOpen(false);
  };

  /* ══════════════════════════════════════════
     SEAT VIEW BAR
     ══════════════════════════════════════════ */
  if (inSeatView && seatViewTarget) {
    const inBasket = basket.some((b) => b.seatId === seatViewTarget.seat.id);
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-3xl rounded-2xl overflow-hidden"
        style={{ background: C.bg, border: `1px solid ${C.border}`, backdropFilter: 'blur(28px)' }}>
        <div className="px-4 py-3 flex flex-wrap items-center gap-3">

          {/* Seat info */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-0.5 h-9 rounded-full shrink-0" style={{ background: C.gold }} />
            <div className="min-w-0">
              <div className="text-[9px] font-bold uppercase tracking-widest mb-0.5" style={{ color: C.dim }}>
                {seatViewTarget.section.tier} · {seatViewTarget.section.gateLabel}
              </div>
              <div className="text-sm font-bold leading-tight" style={{ color: C.white }}>
                {seatViewTarget.section.name}
                <span style={{ color: C.dim }}> · Row {seatViewTarget.rowLabel} · Seat {seatViewTarget.seat.seatNumber}</span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            {/* Prev / next */}
            <div className="flex rounded-xl overflow-hidden" style={{ border: `1px solid ${C.border}` }}>
              {[-1, 1].map((dir) => (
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
                  className="w-8 h-8 flex items-center justify-center transition"
                  style={{ background: 'transparent', borderRight: dir === -1 ? `1px solid ${C.border}` : 'none' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = C.dimmost)}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
                  {dir === -1 ? <ChevronLeft className="w-4 h-4" style={{ color: C.dim }} /> : <ChevronRight className="w-4 h-4" style={{ color: C.dim }} />}
                </button>
              ))}
            </div>

            {/* Ticket categories */}
            <div className="hidden sm:flex items-center gap-1">
              {seatMap?.ticketCategories.map((tc) => {
                const active = selectedCategoryId === tc.id;
                return (
                  <button key={tc.id} type="button" onClick={() => setSelectedCategoryId(tc.id)}
                    className="h-8 px-3 rounded-xl text-[11px] font-semibold transition"
                    style={active
                      ? { background: C.blueBg, color: C.white, border: `1px solid ${C.blueBorder}` }
                      : { background: 'transparent', color: C.dimmer, border: `1px solid ${C.border}` }
                    }>
                    {tc.name}
                  </button>
                );
              })}
            </div>

            <button type="button"
              onClick={() => { setSeatViewTarget(null); setCameraStage('SECTION_ZOOM'); }}
              className="h-8 px-3 rounded-xl text-[11px] font-medium transition"
              style={{ background: 'transparent', color: C.dim, border: `1px solid ${C.border}` }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = C.borderHov)}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = C.border)}>
              Back
            </button>

            {/* CTA */}
            <button type="button" disabled={reserving} onClick={onAddToBasket}
              className="h-9 px-5 rounded-xl text-[12px] font-bold flex items-center gap-1.5 transition active:scale-95"
              style={inBasket
                ? { background: 'rgba(37,99,235,0.15)', color: '#60A5FA', border: '1px solid rgba(37,99,235,0.3)' }
                : { background: C.gold, color: '#071426', border: 'none' }
              }>
              {inBasket ? (
                <><Check className="w-3.5 h-3.5" /> In basket</>
              ) : reserving ? (
                'Holding…'
              ) : (
                <><Check className="w-3.5 h-3.5" /> Add · {formatRWF(computedSeatPriceRwf)}</>
              )}
            </button>

            {basket.length > 0 && (
              <button type="button" onClick={() => setBasketOpen(true)}
                className="relative w-9 h-9 rounded-xl flex items-center justify-center transition"
                style={{ background: C.blue, border: 'none' }}>
                <ShoppingBag className="w-4 h-4 text-white" />
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-extrabold flex items-center justify-center"
                  style={{ background: C.gold, color: '#071426' }}>
                  {basket.length}
                </span>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  /* ══════════════════════════════════════════
     SECTION ZOOM BAR
     ══════════════════════════════════════════ */
  if (inZoom && selectedSection) {
    const tierCfg = TIERS.find((t) => t.key === selectedSection.tier);
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-3xl" ref={barRef}>

        {/* Row drawer */}
        <AnimatePresence>
          {rowOpen && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
              className="mb-2 rounded-2xl p-4"
              style={{ background: C.bgPanel, border: `1px solid ${C.border}` }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold" style={{ color: C.white }}>{selectedSection.name} — Pick a seat</span>
                <button type="button" onClick={() => setRowOpen(false)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition"
                  style={{ background: C.dimmost }}>
                  <X className="w-3.5 h-3.5" style={{ color: C.dim }} />
                </button>
              </div>
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1 no-scrollbar">
                {selectedSection.rows.map((row) => (
                  <div key={row.id} className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono font-bold w-5 shrink-0" style={{ color: C.dimmer }}>
                      {row.label}
                    </span>
                    {row.seats.map((st) => {
                      const inB  = basket.some((b) => b.seatId === st.id);
                      const avail = st.status === 'AVAILABLE';
                      return (
                        <button key={st.id} type="button"
                          disabled={!avail && !inB}
                          onClick={() => { setSeatViewTarget({ section: selectedSection, rowLabel: row.label, seat: st }); setRowOpen(false); setCameraStage('SEAT_VIEW'); }}
                          className="w-7 h-7 rounded-lg text-[10px] font-bold transition"
                          style={inB
                            ? { background: C.blue, color: 'white' }
                            : avail
                            ? { background: C.dimmost, color: C.silver, border: `1px solid ${C.border}`, cursor: 'pointer' }
                            : { background: 'transparent', color: 'rgba(255,255,255,0.1)', cursor: 'not-allowed' }
                          }
                          onMouseEnter={(e) => { if (avail && !inB) e.currentTarget.style.background = C.goldBg; }}
                          onMouseLeave={(e) => { if (avail && !inB) e.currentTarget.style.background = C.dimmost; }}>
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

        {/* Bar */}
        <div className="rounded-2xl overflow-hidden"
          style={{ background: C.bg, border: `1px solid ${C.border}`, backdropFilter: 'blur(28px)' }}>
          <div className="px-4 py-3 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-0.5 h-9 rounded-full shrink-0" style={{ background: tierCfg?.dot || C.gold }} />
              <div className="min-w-0">
                <div className="text-[9px] font-bold uppercase tracking-widest mb-0.5" style={{ color: C.dim }}>
                  {selectedSection.tier} · {selectedSection.gateLabel}
                </div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-sm font-bold" style={{ color: C.white }}>{selectedSection.name}</span>
                  <span className="text-[11px]" style={{ color: C.dimmer }}>
                    {selectedSection.availableSeats} available ·{' '}
                    <span style={{ color: C.gold }}>{formatRWF(selectedSection.minPriceRwf)}+</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex rounded-xl overflow-hidden" style={{ border: `1px solid ${C.border}` }}>
                {[-1, 1].map((dir) => (
                  <button key={dir} type="button" onClick={() => stepSection(dir as -1 | 1)}
                    className="w-8 h-8 flex items-center justify-center"
                    style={{ borderRight: dir === -1 ? `1px solid ${C.border}` : 'none' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = C.dimmost)}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
                    {dir === -1 ? <ChevronLeft className="w-4 h-4" style={{ color: C.dim }} /> : <ChevronRight className="w-4 h-4" style={{ color: C.dim }} />}
                  </button>
                ))}
              </div>

              <button type="button" onClick={() => setRowOpen(!rowOpen)}
                className="flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] font-semibold transition"
                style={rowOpen
                  ? { background: C.blueBg, color: C.white, border: `1px solid ${C.blueBorder}` }
                  : { background: 'transparent', color: C.dim, border: `1px solid ${C.border}` }
                }>
                <Grid2x2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Seats</span>
              </button>

              {basket.length > 0 && (
                <button type="button" onClick={() => setBasketOpen(true)}
                  className="flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] font-bold"
                  style={{ background: C.gold, color: '#071426', border: 'none' }}>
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

  /* ══════════════════════════════════════════
     OVERHEAD — conversational command bar
     ══════════════════════════════════════════ */

  /* Chosen state display inside collapsed pill */
  const chosenLabel = filterTier !== 'ANY'
    ? `${activeTier?.label}${filterAreaSide !== 'ANY' ? ` · ${filterAreaSide}` : ''}  —  ${filteredSections.length} sections`
    : null;

  return (
    <div ref={barRef} className="w-full max-w-2xl">

      {/* ── Expanded chat panel ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.99 }}
            transition={{ duration: 0.18 }}
            className="mb-2 rounded-2xl overflow-hidden"
            style={{ background: C.bgPanel, border: `1px solid ${C.border}`, backdropFilter: 'blur(32px)' }}
          >
            <div className="p-4">

              {/* ── STEP 1: Tier choice ── */}
              {step === 'tier' && (
                <>
                  <ArenaBubble>
                    <QuestionText text="Where would you like to sit?" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {TIERS.map((tier) => {
                        const stats = tierStats[tier.key];
                        if (!stats || stats.available === 0) return null;
                        return (
                          <motion.button key={tier.key} type="button"
                            whileTap={{ scale: 0.98 }}
                            onClick={() => {
                              setFilters({ filterTier: tier.key, filterAreaSide: 'ANY' });
                              const hasSides = (TIER_SIDES[tier.key] || []).length > 0;
                              setStep(hasSides ? 'side' : 'section');
                            }}
                            className="flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition group"
                            style={{ background: C.dimmost, border: `1px solid ${C.border}` }}
                            onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.borderHov; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.background = C.dimmost; }}>
                            <div>
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: tier.dot }} />
                                <span className="text-[13px] font-semibold" style={{ color: C.white }}>{tier.label}</span>
                              </div>
                              <span className="text-[11px]" style={{ color: C.dimmer }}>{tier.desc}</span>
                            </div>
                            <div className="text-right ml-3 shrink-0">
                              <div className="text-[12px] font-bold" style={{ color: C.gold }}>
                                {formatRWF(stats.minPrice)}+
                              </div>
                              <div className="text-[10px]" style={{ color: C.dimmer }}>
                                {stats.available} open
                              </div>
                            </div>
                          </motion.button>
                        );
                      })}

                      {/* Best Available */}
                      <motion.button type="button" whileTap={{ scale: 0.98 }}
                        disabled={reserving}
                        onClick={() => { setOpen(false); onBestAvailable(); }}
                        className="sm:col-span-2 flex items-center justify-between px-3.5 py-3 rounded-xl text-left transition"
                        style={{ background: C.goldBg, border: `1px solid ${C.goldBorder}` }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(212,168,67,0.16)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = C.goldBg; }}>
                        <div>
                          <div className="text-[13px] font-bold" style={{ color: C.gold }}>Find best seats for me</div>
                          <div className="text-[11px] mt-0.5" style={{ color: C.dim }}>We pick the ideal seats based on your budget</div>
                        </div>
                        <div className="text-right shrink-0 ml-3">
                          <div className="text-[11px] font-semibold" style={{ color: C.gold }}>{filterCount} tickets</div>
                          <div className="text-[10px]" style={{ color: C.dim }}>max {formatRWF(filterMaxPriceRwf)}</div>
                        </div>
                      </motion.button>
                    </div>

                    {/* Ticket count + price (compact) */}
                    <div className="mt-3 pt-3 flex flex-wrap items-center gap-4" style={{ borderTop: `1px solid ${C.border}` }}>
                      <div className="flex items-center gap-2 text-[11px]" style={{ color: C.dim }}>
                        <span>Tickets</span>
                        <div className="flex items-center gap-1.5 rounded-lg px-2 py-1" style={{ background: C.dimmost, border: `1px solid ${C.border}` }}>
                          {[-1, 1].map((d) => (
                            <button key={d} type="button"
                              onClick={() => setFilters({ filterCount: Math.min(8, Math.max(1, filterCount + d)) })}
                              className="w-5 h-5 rounded flex items-center justify-center font-bold transition text-sm"
                              style={{ color: C.dim }}
                              onMouseEnter={(e) => (e.currentTarget.style.color = C.white)}
                              onMouseLeave={(e) => (e.currentTarget.style.color = C.dim)}>
                              {d === -1 ? '−' : '+'}
                            </button>
                          )).reduce<React.ReactNode[]>((acc, btn, i) => {
                            if (i === 0) return [btn, <span key="n" className="text-xs font-bold" style={{ color: C.white, minWidth: 12, textAlign: 'center' }}>{filterCount}</span>];
                            return [...acc, btn];
                          }, [])}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] flex-1 min-w-[150px]" style={{ color: C.dim }}>
                        <span className="whitespace-nowrap">Max price</span>
                        <input type="range" min={5000} max={120000} step={5000} value={filterMaxPriceRwf}
                          onChange={(e) => setFilters({ filterMaxPriceRwf: Number(e.target.value) })}
                          className="flex-1 h-1" style={{ accentColor: C.gold }} />
                        <span className="font-bold whitespace-nowrap" style={{ color: C.gold }}>{formatRWF(filterMaxPriceRwf)}</span>
                      </div>
                    </div>
                  </ArenaBubble>
                </>
              )}

              {/* ── STEP 2: Side picker ── */}
              {step === 'side' && activeTier && (
                <>
                  {/* Previous answer */}
                  <div className="flex justify-end mb-2">
                    <div className="px-3 py-1.5 rounded-xl text-[12px] font-semibold"
                      style={{ background: C.blueBg, color: C.white, border: `1px solid ${C.blueBorder}` }}>
                      {activeTier.label}
                    </div>
                  </div>
                  <ArenaBubble>
                    <QuestionText text="Which side of the arena?" />
                    <div className="flex gap-4 items-start">
                      <ArenaDiagram
                        tierKey={activeTier.key}
                        activeSide={filterAreaSide}
                        onSideClick={(s) => { setFilters({ filterAreaSide: s }); setStep('section'); }}
                      />
                      <div className="flex-1 grid grid-cols-1 gap-1.5">
                        <motion.button type="button" whileTap={{ scale: 0.98 }}
                          onClick={() => { setFilters({ filterAreaSide: 'ANY' }); setStep('section'); }}
                          className="px-3.5 py-2.5 rounded-xl text-left transition"
                          style={{ background: C.dimmost, border: `1px solid ${C.border}` }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.borderHov; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; }}>
                          <div className="text-[12px] font-semibold" style={{ color: C.white }}>All sides</div>
                          <div className="text-[10px]" style={{ color: C.dimmer }}>Show all available sections</div>
                        </motion.button>
                        {availableSides.map((side) => {
                          const cnt = seatMap?.sections.filter((s) => s.tier === activeTier.key && s.areaSide === side.key).reduce((a, s) => a + s.availableSeats, 0) || 0;
                          return (
                            <motion.button key={side.key} type="button" whileTap={{ scale: 0.98 }}
                              onClick={() => { setFilters({ filterAreaSide: side.key }); setStep('section'); }}
                              className="px-3.5 py-2.5 rounded-xl text-left transition flex items-center justify-between"
                              style={{ background: C.dimmost, border: `1px solid ${C.border}` }}
                              onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.borderHov; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.background = C.dimmost; }}>
                              <span className="text-[12px] font-semibold" style={{ color: C.white }}>{side.label}</span>
                              <span className="text-[11px] font-medium" style={{ color: C.gold }}>{cnt} seats</span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                    {/* Back link */}
                    <button type="button" onClick={() => { setStep('tier'); setFilters({ filterTier: 'ANY', filterAreaSide: 'ANY' }); }}
                      className="mt-2 text-[11px] transition"
                      style={{ color: C.dimmer }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = C.white)}
                      onMouseLeave={(e) => (e.currentTarget.style.color = C.dimmer)}>
                      ← Change tier
                    </button>
                  </ArenaBubble>
                </>
              )}

              {/* ── STEP 3: Section list ── */}
              {step === 'section' && (
                <>
                  {/* Previous answers */}
                  <div className="flex justify-end gap-1.5 mb-2 flex-wrap">
                    {activeTier && (
                      <div className="px-3 py-1.5 rounded-xl text-[12px] font-semibold"
                        style={{ background: C.blueBg, color: C.white, border: `1px solid ${C.blueBorder}` }}>
                        {activeTier.label}
                      </div>
                    )}
                    {filterAreaSide !== 'ANY' && (
                      <div className="px-3 py-1.5 rounded-xl text-[12px] font-semibold"
                        style={{ background: C.blueBg, color: C.white, border: `1px solid ${C.blueBorder}` }}>
                        {filterAreaSide} Side
                      </div>
                    )}
                  </div>

                  <ArenaBubble>
                    <QuestionText text={`${filteredSections.length} sections available — tap one to zoom in`} />
                    <div className="max-h-52 overflow-y-auto space-y-1 pr-0.5 no-scrollbar">
                      {filteredSections.length === 0 ? (
                        <p className="text-[12px] py-4 text-center" style={{ color: C.dimmer }}>No sections match your filters.</p>
                      ) : filteredSections.map((sec) => (
                        <motion.button key={sec.id} type="button" whileTap={{ scale: 0.99 }}
                          onClick={() => { setSelectedSectionId(sec.id); setCameraStage('SECTION_ZOOM'); setOpen(false); }}
                          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition text-left"
                          style={{ background: C.dimmost, border: `1px solid ${C.border}` }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.borderHov; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.background = C.dimmost; }}>
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-1 h-6 rounded-full shrink-0" style={{ background: activeTier?.dot || C.gold }} />
                            <div className="min-w-0">
                              <div className="text-[12px] font-semibold truncate" style={{ color: C.white }}>{sec.name}</div>
                              <div className="text-[10px]" style={{ color: C.dimmer }}>{sec.gateLabel}</div>
                            </div>
                          </div>
                          <div className="text-right ml-3 shrink-0">
                            <div className="text-[12px] font-bold" style={{ color: C.gold }}>{formatRWF(sec.minPriceRwf)}+</div>
                            <div className="text-[10px]" style={{ color: C.dimmer }}>{sec.availableSeats} open</div>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                    <button type="button"
                      onClick={() => setStep(availableSides.length ? 'side' : 'tier')}
                      className="mt-2 text-[11px] transition"
                      style={{ color: C.dimmer }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = C.white)}
                      onMouseLeave={(e) => (e.currentTarget.style.color = C.dimmer)}>
                      ← {availableSides.length ? 'Change side' : 'Change tier'}
                    </button>
                  </ArenaBubble>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Collapsed pill ── */}
      <motion.button type="button"
        onClick={() => setOpen(!open)}
        whileTap={{ scale: 0.99 }}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left transition"
        style={{
          background: C.bg,
          border: open ? `1px solid ${C.goldBorder}` : `1px solid ${C.border}`,
          backdropFilter: 'blur(28px)',
        }}>
        {/* Status dot */}
        <div className="w-2 h-2 rounded-full shrink-0" style={{ background: open ? C.gold : C.dimmer }} />

        {/* Text */}
        <div className="flex-1 min-w-0">
          {chosenLabel ? (
            <span className="text-[12px] font-semibold" style={{ color: C.white }}>{chosenLabel}</span>
          ) : (
            <span className="text-[12px] font-medium" style={{ color: C.dim }}>Where do you want to sit?</span>
          )}
        </div>

        {/* Right: basket or step hint */}
        <div className="flex items-center gap-2 shrink-0">
          {basket.length > 0 ? (
            <button type="button"
              onClick={(e) => { e.stopPropagation(); setBasketOpen(true); }}
              className="flex items-center gap-1.5 h-7 px-2.5 rounded-xl text-[11px] font-bold"
              style={{ background: C.gold, color: '#071426' }}>
              <ShoppingBag className="w-3.5 h-3.5" />
              {basket.length} · {formatRWF(basketSubtotal)}
            </button>
          ) : (
            <span className="text-[10px] font-medium" style={{ color: C.dimmost.replace('0.08', '0.3') }}>
              Tap to browse
            </span>
          )}
        </div>
      </motion.button>
    </div>
  );
}
