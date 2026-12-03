import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Accessibility,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Eye,
  Grid2x2,
  Layers,
  Map as MapIcon,
  Palette,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatRWF } from '@bk-arena/shared';
import { api, getOrCreateSessionToken } from '../services/api';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';
import { SeatMap2DFallback } from '../components/SeatMap2DFallback';
import type { BasketSeatEntry, SeatNode, SeatingSectionNode } from '../types';

/* ─── Tier metadata ─────────────────────────────────────────────────── */
const TIER_META: Record<string, { color: string; bg: string; label: string }> = {
  COURTSIDE: { color: '#E9B94B', bg: 'rgba(233,185,75,0.12)', label: 'Courtside' },
  VIP:       { color: '#C9A87A', bg: 'rgba(201,168,122,0.12)', label: 'VIP Suites' },
  LOWER:     { color: '#38BDF8', bg: 'rgba(56,189,248,0.10)', label: 'Lower Bowl' },
  UPPER:     { color: '#818CF8', bg: 'rgba(129,140,248,0.10)', label: 'Upper Bowl' },
  FLOOR:     { color: '#34D399', bg: 'rgba(52,211,153,0.10)', label: 'Floor' },
};

/* ─── Sides that need a direction choice per tier ───────────────────── */
const TIER_SIDES: Record<string, { key: string; label: string }[]> = {
  COURTSIDE: [{ key: 'NORTH', label: 'North' }, { key: 'SOUTH', label: 'South' }],
  LOWER:     [{ key: 'NORTH', label: 'North' }, { key: 'SOUTH', label: 'South' }, { key: 'WEST', label: 'West' }, { key: 'EAST', label: 'East' }],
  UPPER:     [{ key: 'NORTH', label: 'North' }, { key: 'SOUTH', label: 'South' }, { key: 'WEST', label: 'West' }, { key: 'EAST', label: 'East' }],
  VIP:       [{ key: 'NORTH', label: 'North' }, { key: 'SOUTH', label: 'South' }],
};

export function SeatSelectionPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const {
    cameraStage, setCameraStage,
    setArenaConfig, setActiveEvent,
    seatMap, setSeatMap,
    selectedSectionId, setSelectedSectionId,
    seatViewTarget, setSeatViewTarget,
    filterCount, filterMaxPriceRwf, filterTier, filterAreaSide, filterAccessibleOnly,
    setFilters,
    basket, setBasket, setBasketOpen,
    use2DMapFallback, setUse2DMapFallback,
    quickMultiSelect, setQuickMultiSelect,
    showAvailabilityOverlay, setShowAvailabilityOverlay,
    pushToast,
  } = useArenaStore();

  const [loading, setLoading]                 = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [filtersOpen, setFiltersOpen]         = useState(false);
  const [rowDrawerOpen, setRowDrawerOpen]     = useState(false);
  const [reserving, setReserving]             = useState(false);
  const [bottomExpanded, setBottomExpanded]   = useState(false);

  /* Auto-collapse bottom on section zoom */
  useEffect(() => {
    if (cameraStage === 'SECTION_ZOOM' || cameraStage === 'SEAT_VIEW') {
      setBottomExpanded(false);
      setFiltersOpen(false);
    } else {
      setBottomExpanded(false);
    }
  }, [cameraStage]);

  /* ── Load seat map ── */
  useEffect(() => {
    if (!slug) return;
    let mounted = true;
    setLoading(true);
    setSelectedSectionId(null);
    setSeatViewTarget(null);
    setCameraStage('SEAT_MAP_OVERHEAD');

    Promise.all([api.getEventDetail(slug), api.getSeatMap(slug)])
      .then(([ev, map]) => {
        if (!mounted) return;
        setActiveEvent(ev);
        setArenaConfig(map.event.layoutType);
        setSeatMap(map);
        const std = map.ticketCategories.find((c: any) => c.slug === 'standard') || map.ticketCategories[0];
        if (std) setSelectedCategoryId(std.id);

        api.getActiveReservation(getOrCreateSessionToken(), ev.id)
          .then((res) => {
            if (!mounted || !res) return;
            const entries: BasketSeatEntry[] = res.items.map((it: any) => ({
              inventoryId: it.inventoryId,
              seatId: it.inventory.seatId,
              sectionId: it.inventory.seat.row.section.id,
              sectionName: it.inventory.seat.row.section.name,
              sectionCode: it.inventory.seat.row.section.code,
              rowLabel: it.inventory.seat.row.label,
              seatNumber: it.inventory.seat.seatNumber,
              gateLabel: it.inventory.seat.row.section.gateLabel,
              basePriceRwf: it.inventory.priceRwf,
              ticketCategoryId: it.ticketCategoryId,
              ticketCategoryName: it.ticketCategory.name,
              unitPriceRwf: it.unitPriceRwf,
              isAccessible: it.inventory.seat.isAccessible,
            }));
            setBasket(entries, res.id, res.expiresAt);
          })
          .catch(() => {});
      })
      .catch((err) => pushToast({ type: 'error', title: 'Could not load seat map', detail: err.message }))
      .finally(() => mounted && setLoading(false));

    return () => { mounted = false; };
  }, [slug, setActiveEvent, setArenaConfig, setCameraStage, setSeatMap, setSelectedSectionId, setSeatViewTarget, setBasket, pushToast]);

  /* ── Derived state ── */
  const selectedSection = useMemo(
    () => seatMap?.sections.find((s) => s.id === selectedSectionId) ?? null,
    [seatMap, selectedSectionId]
  );

  const filteredSections = useMemo(() => {
    if (!seatMap) return [];
    return seatMap.sections.filter(
      (s) =>
        (filterTier === 'ANY' || s.tier === filterTier) &&
        (filterAreaSide === 'ANY' || s.areaSide === filterAreaSide) &&
        (!filterAccessibleOnly || s.isAccessible) &&
        s.minPriceRwf <= filterMaxPriceRwf
    );
  }, [seatMap, filterTier, filterAreaSide, filterAccessibleOnly, filterMaxPriceRwf]);

  const selectedCategory = useMemo(
    () => seatMap?.ticketCategories.find((c) => c.id === selectedCategoryId) || seatMap?.ticketCategories[0] || null,
    [seatMap, selectedCategoryId]
  );

  const computedSeatPriceRwf = useMemo(() => {
    if (!seatViewTarget || !selectedCategory) return 0;
    return Math.round(seatViewTarget.seat.priceRwf * selectedCategory.priceMultiplier + selectedCategory.fixedSurchargeRwf);
  }, [seatViewTarget, selectedCategory]);

  const basketSubtotal = useMemo(() => basket.reduce((s, i) => s + i.unitPriceRwf, 0), [basket]);

  /* sides available in this tier's dataset */
  const availableSidesForTier = useMemo(() => {
    if (!seatMap || filterTier === 'ANY') return [];
    const sides = new Set(seatMap.sections.filter((s) => s.tier === filterTier).map((s) => s.areaSide));
    return (TIER_SIDES[filterTier] || []).filter((s) => sides.has(s.key));
  }, [seatMap, filterTier]);

  /* when tier changes, reset side unless it's still valid */
  useEffect(() => {
    if (filterTier === 'ANY') { setFilters({ filterAreaSide: 'ANY' }); return; }
    const valid = availableSidesForTier.map((s) => s.key);
    if (valid.length > 0 && filterAreaSide !== 'ANY' && !valid.includes(filterAreaSide)) {
      setFilters({ filterAreaSide: 'ANY' });
    }
  }, [filterTier, availableSidesForTier, filterAreaSide, setFilters]);

  const stepSectionByOffset = (dir: -1 | 1) => {
    if (!seatMap) return;
    const pool = filteredSections.length > 0 ? filteredSections : seatMap.sections;
    const curIdx = pool.findIndex((s) => s.id === selectedSectionId);
    const nextIdx = curIdx < 0 ? 0 : (curIdx + dir + pool.length) % pool.length;
    setSelectedSectionId(pool[nextIdx].id);
    setRowDrawerOpen(false);
  };

  const stepSeatInView = (dir: -1 | 1) => {
    if (!seatViewTarget) return;
    const flatSeats: Array<{ rowLabel: string; seat: SeatNode }> = [];
    for (const r of seatViewTarget.section.rows) {
      for (const st of r.seats) {
        if (st.status === 'AVAILABLE' || basket.some((b) => b.seatId === st.id))
          flatSeats.push({ rowLabel: r.label, seat: st });
      }
    }
    if (!flatSeats.length) return;
    const idx = flatSeats.findIndex((x) => x.seat.id === seatViewTarget.seat.id);
    const next = flatSeats[(idx + dir + flatSeats.length) % flatSeats.length];
    if (next) setSeatViewTarget({ section: seatViewTarget.section, rowLabel: next.rowLabel, seat: next.seat });
  };

  const handleBestAvailable = async () => {
    if (!seatMap) return;
    try {
      const res = await api.findBestAvailable(seatMap.event.slug, {
        count: filterCount, maxPriceRwf: filterMaxPriceRwf,
        tier: filterTier, areaSide: filterAreaSide, accessible: filterAccessibleOnly,
      });
      if (!res.recommended) {
        pushToast({ type: 'warning', title: 'No seats match your filters', detail: 'Try wider price or tier.' });
        return;
      }
      const rec = res.recommended;
      const targetSec = seatMap.sections.find((s) => s.id === rec.sectionId);
      const firstSeatMeta = rec.seats[0];
      const stdCat = seatMap.ticketCategories.find((c: any) => c.slug === 'standard') || seatMap.ticketCategories[0];
      setReserving(true);
      const holdRes = await api.holdReservation({
        eventId: seatMap.event.id,
        sessionToken: getOrCreateSessionToken(),
        items: rec.seats.map((s: any) => ({ inventoryId: s.inventoryId, ticketCategoryId: stdCat.id })),
      });
      const entries: BasketSeatEntry[] = holdRes.items.map((it: any) => ({
        inventoryId: it.inventoryId, seatId: it.inventory.seatId,
        sectionId: it.inventory.seat.row.section.id, sectionName: it.inventory.seat.row.section.name,
        sectionCode: it.inventory.seat.row.section.code, rowLabel: it.inventory.seat.row.label,
        seatNumber: it.inventory.seat.seatNumber, gateLabel: it.inventory.seat.row.section.gateLabel,
        basePriceRwf: it.inventory.priceRwf, ticketCategoryId: it.ticketCategoryId,
        ticketCategoryName: it.ticketCategory.name, unitPriceRwf: it.unitPriceRwf,
        isAccessible: it.inventory.seat.isAccessible,
      }));
      setBasket(entries, holdRes.id, holdRes.expiresAt);
      setFiltersOpen(false);
      const refreshedMap = await api.getSeatMap(seatMap.event.slug);
      setSeatMap(refreshedMap);
      if (targetSec && firstSeatMeta) {
        const rSec = refreshedMap.sections.find((s: any) => s.id === targetSec.id);
        const rRow = rSec?.rows.find((r: any) => r.label === firstSeatMeta.rowLabel);
        const rSeat = rRow?.seats.find((st: any) => st.id === firstSeatMeta.seatId);
        if (rSec && rSeat) {
          setSelectedSectionId(rSec.id);
          setSeatViewTarget({ section: rSec, rowLabel: firstSeatMeta.rowLabel, seat: rSeat });
          setCameraStage('SEAT_VIEW');
        }
      }
      pushToast({ type: 'success', title: `${rec.sectionName} · ${rec.seats.length} seats held`, detail: formatRWF(rec.totalPriceRwf) });
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Best Available failed', detail: err.message });
    } finally { setReserving(false); }
  };

  const handleAddCurrentSeatToBasket = async () => {
    if (!seatMap || !seatViewTarget || !selectedCategory || !seatViewTarget.seat.inventoryId) return;
    if (basket.some((b) => b.seatId === seatViewTarget.seat.id)) { setBasketOpen(true); return; }
    const nextItems = [
      ...basket.map((b) => ({ inventoryId: b.inventoryId, ticketCategoryId: b.ticketCategoryId })),
      { inventoryId: seatViewTarget.seat.inventoryId, ticketCategoryId: selectedCategory.id },
    ];
    try {
      setReserving(true);
      const holdRes = await api.holdReservation({ eventId: seatMap.event.id, sessionToken: getOrCreateSessionToken(), items: nextItems });
      const entries: BasketSeatEntry[] = holdRes.items.map((it: any) => ({
        inventoryId: it.inventoryId, seatId: it.inventory.seatId,
        sectionId: it.inventory.seat.row.section.id, sectionName: it.inventory.seat.row.section.name,
        sectionCode: it.inventory.seat.row.section.code, rowLabel: it.inventory.seat.row.label,
        seatNumber: it.inventory.seat.seatNumber, gateLabel: it.inventory.seat.row.section.gateLabel,
        basePriceRwf: it.inventory.priceRwf, ticketCategoryId: it.ticketCategoryId,
        ticketCategoryName: it.ticketCategory.name, unitPriceRwf: it.unitPriceRwf,
        isAccessible: it.inventory.seat.isAccessible,
      }));
      setBasket(entries, holdRes.id, holdRes.expiresAt);
      const updatedMap = await api.getSeatMap(seatMap.event.slug);
      setSeatMap(updatedMap);
      pushToast({ type: 'success', title: `Held — Row ${seatViewTarget.rowLabel} Seat ${seatViewTarget.seat.seatNumber}`, detail: `${selectedCategory.name} · ${formatRWF(computedSeatPriceRwf)}` });
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Could not hold seat', detail: err.message });
    } finally { setReserving(false); }
  };

  const handle2DSeatSelect = (section: SeatingSectionNode, rowLabel: string, seat: SeatNode) => {
    setSelectedSectionId(section.id);
    setSeatViewTarget({ section, rowLabel, seat });
  };

  /* ── Loading screen ── */
  if (loading) {
    return (
      <div className="relative z-20 min-h-[100dvh] flex items-center justify-center">
        <div className="flex items-center gap-3 px-6 py-4 rounded-2xl text-xs font-bold text-white"
          style={{ background: 'rgba(5,10,20,0.85)', border: '1px solid rgba(255,255,255,0.1)' }}>
          <Sparkles className="w-4 h-4 text-[#E9B94B] animate-pulse" />
          Loading seat map…
        </div>
      </div>
    );
  }

  const inOverhead  = cameraStage === 'SEAT_MAP_OVERHEAD';
  const inZoom      = cameraStage === 'SECTION_ZOOM';
  const inSeatView  = cameraStage === 'SEAT_VIEW';
  const tierMeta    = filterTier !== 'ANY' ? TIER_META[filterTier] : null;

  return (
    <div className="relative z-20 pointer-events-none min-h-[100dvh] flex flex-col pt-14 sm:pt-16 pb-2 px-2 sm:px-4 max-w-[1600px] mx-auto">

      {/* ════════════════════════════════════════════════════════════════
          TOP CONTROLS — slim strip just below main nav
          ════════════════════════════════════════════════════════════════ */}
      <div className="pointer-events-auto flex items-center gap-2 mt-1">
        {/* Back button */}
        <button
          type="button"
          onClick={() => {
            if (inSeatView) { setSeatViewTarget(null); setCameraStage('SECTION_ZOOM'); }
            else if (inZoom) { setSelectedSectionId(null); setRowDrawerOpen(false); setCameraStage('SEAT_MAP_OVERHEAD'); }
            else navigate(`/events/${slug}`);
          }}
          className="flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] font-semibold text-white/80 hover:text-white transition shrink-0"
          style={{ background: 'rgba(5,10,20,0.75)', border: '1px solid rgba(255,255,255,0.09)' }}
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#E9B94B]" />
          <span>
            {inSeatView ? 'Section' : inZoom ? 'Overview' : 'Event'}
          </span>
        </button>

        {/* Breadcrumb */}
        {seatMap && (
          <div className="hidden md:flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] overflow-hidden"
            style={{ background: 'rgba(5,10,20,0.6)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <span className="font-extrabold text-[#E9B94B] uppercase tracking-widest text-[9px]">
              {seatMap.event.layoutType}
            </span>
            <span className="text-white/20 text-xs">›</span>
            <span className="font-medium text-white/60 truncate max-w-[220px]">
              {seatMap.event.title.replace(/\s*\(Demonstration Event\)/i, '')}
            </span>
            {selectedSection && (
              <>
                <span className="text-white/20 text-xs">›</span>
                <span className="font-semibold text-white/80">{selectedSection.name}</span>
              </>
            )}
          </div>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Tool buttons — compact icon row */}
        <div className="flex items-center gap-1">
          {/* Multi-pick */}
          {!use2DMapFallback && !inSeatView && (
            <button type="button" onClick={() => setQuickMultiSelect(!quickMultiSelect)}
              title={quickMultiSelect ? 'Multi-Pick ON' : 'Multi-Pick'}
              className={`h-8 w-8 sm:w-auto sm:px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-semibold transition ${
                quickMultiSelect
                  ? 'bg-[#1457A6]/60 text-[#38BDF8] border border-[#38BDF8]/40'
                  : 'text-white/50 hover:text-white border border-white/8 hover:border-white/20'
              }`}
              style={!quickMultiSelect ? { background: 'rgba(5,10,20,0.6)' } : {}}>
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{quickMultiSelect ? 'Multi ON' : 'Multi'}</span>
            </button>
          )}

          {/* Studio / Availability toggle */}
          {!use2DMapFallback && (
            <button type="button" onClick={() => setShowAvailabilityOverlay(!showAvailabilityOverlay)}
              title={showAvailabilityOverlay ? 'Availability view' : 'Studio view'}
              className={`h-8 w-8 sm:w-auto sm:px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-semibold transition ${
                showAvailabilityOverlay
                  ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-500/30'
                  : 'text-white/50 hover:text-white border border-white/8 hover:border-white/20'
              }`}
              style={!showAvailabilityOverlay ? { background: 'rgba(5,10,20,0.6)' } : {}}>
              <Palette className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{showAvailabilityOverlay ? 'Avail.' : 'Studio'}</span>
            </button>
          )}

          {/* Reset camera */}
          <button type="button"
            onClick={() => { setSeatViewTarget(null); setSelectedSectionId(null); setRowDrawerOpen(false); setCameraStage('SEAT_MAP_OVERHEAD'); }}
            title="Reset camera"
            className="h-8 w-8 sm:w-auto sm:px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-semibold text-white/50 hover:text-white border border-white/8 hover:border-white/20 transition"
            style={{ background: 'rgba(5,10,20,0.6)' }}>
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Reset</span>
          </button>

          {/* 2D / 3D toggle */}
          <button type="button" onClick={() => setUse2DMapFallback(!use2DMapFallback)}
            className={`h-8 w-8 sm:w-auto sm:px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-semibold transition ${
              use2DMapFallback
                ? 'bg-[#E9B94B]/15 text-[#E9B94B] border border-[#E9B94B]/30'
                : 'text-white/50 hover:text-white border border-white/8 hover:border-white/20'
            }`}
            style={!use2DMapFallback ? { background: 'rgba(5,10,20,0.6)' } : {}}>
            {use2DMapFallback
              ? <><MapIcon className="w-3.5 h-3.5 shrink-0" /><span className="hidden sm:inline">3D</span></>
              : <><Grid2x2 className="w-3.5 h-3.5 shrink-0" /><span className="hidden sm:inline">2D</span></>
            }
          </button>
        </div>
      </div>

      {/* Seat-view guidance hint */}
      {!use2DMapFallback && inSeatView && (
        <div className="pointer-events-none self-center mt-2">
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-semibold tracking-wide text-slate-300"
            style={{ background: 'rgba(5,10,20,0.7)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Eye className="w-3.5 h-3.5 text-[#E9B94B]" />
            Drag to look around · scroll to zoom
          </div>
        </div>
      )}

      {/* 2D fallback */}
      {use2DMapFallback && seatMap && (
        <div className="pointer-events-auto my-auto">
          <SeatMap2DFallback seatMap={seatMap} onSelectSeat={handle2DSeatSelect} />
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          BOTTOM DOCK
          ════════════════════════════════════════════════════════════════ */}
      <div className="mt-auto pt-2 flex flex-col items-center gap-2">

        {/* ── Filters panel (overhead only) ── */}
        <AnimatePresence>
          {filtersOpen && inOverhead && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto w-full max-w-lg rounded-2xl p-4 shadow-2xl"
              style={{ background: 'rgba(5,10,20,0.95)', border: '1px solid rgba(233,185,75,0.2)' }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-extrabold text-white uppercase tracking-wider">Filters & Best Available</span>
                <button type="button" onClick={() => setFiltersOpen(false)}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-white transition"
                  style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-3">
                {/* Ticket count */}
                <div className="flex items-center justify-between rounded-xl px-3 py-2.5"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <span className="text-[11px] font-semibold text-slate-300">Tickets</span>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setFilters({ filterCount: Math.max(1, filterCount - 1) })}
                      className="w-6 h-6 rounded-lg bg-white/10 text-white text-xs font-bold hover:bg-white/20 transition">−</button>
                    <span className="w-4 text-center text-xs font-bold text-white">{filterCount}</span>
                    <button type="button" onClick={() => setFilters({ filterCount: Math.min(8, filterCount + 1) })}
                      className="w-6 h-6 rounded-lg bg-white/10 text-white text-xs font-bold hover:bg-white/20 transition">+</button>
                  </div>
                </div>

                {/* Accessible */}
                <label className="flex items-center justify-between rounded-xl px-3 py-2.5 cursor-pointer"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <span className="flex items-center gap-1.5 text-[11px] text-slate-300">
                    <Accessibility className="w-3.5 h-3.5 text-cyan-400" /> Accessible
                  </span>
                  <input type="checkbox" checked={filterAccessibleOnly}
                    onChange={(e) => setFilters({ filterAccessibleOnly: e.target.checked })}
                    className="accent-cyan-400 w-4 h-4" />
                </label>
              </div>

              {/* Price range */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <span className="text-slate-400 font-semibold">Max price</span>
                  <span className="font-bold text-[#E9B94B]">{formatRWF(filterMaxPriceRwf)}</span>
                </div>
                <input type="range" min={5000} max={120000} step={5000} value={filterMaxPriceRwf}
                  onChange={(e) => setFilters({ filterMaxPriceRwf: Number(e.target.value) })}
                  className="w-full accent-[#1457A6]" />
              </div>

              <button type="button" disabled={reserving} onClick={handleBestAvailable}
                className="w-full py-2.5 rounded-xl bg-[#E9B94B] hover:bg-[#f2c866] disabled:opacity-50 text-[#071426] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition">
                <Sparkles className="w-4 h-4" />
                {reserving ? 'Finding…' : t.ticketing.bestAvailable}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Row/seat quick-pick drawer (section zoom) ── */}
        <AnimatePresence>
          {rowDrawerOpen && selectedSection && inZoom && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.16 }}
              className="pointer-events-auto w-full max-w-lg rounded-2xl p-4 shadow-2xl"
              style={{ background: 'rgba(5,10,20,0.95)', border: '1px solid rgba(56,189,248,0.2)' }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-extrabold text-[#38BDF8] uppercase tracking-wide">
                  {selectedSection.name} · Seat Grid
                </span>
                <button type="button" onClick={() => setRowDrawerOpen(false)}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-white"
                  style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                {selectedSection.rows.map((row) => (
                  <div key={row.id} className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono font-bold text-slate-500 w-5">{row.label}</span>
                    {row.seats.map((st) => {
                      const inB = basket.some((b) => b.seatId === st.id);
                      return (
                        <button key={st.id} type="button"
                          disabled={st.status !== 'AVAILABLE' && !inB}
                          onClick={() => { setSeatViewTarget({ section: selectedSection, rowLabel: row.label, seat: st }); setRowDrawerOpen(false); setCameraStage('SEAT_VIEW'); }}
                          className={`w-7 h-7 rounded-lg text-[10px] font-bold transition ${
                            inB ? 'bg-[#38BDF8] text-[#071426]'
                              : st.status === 'AVAILABLE' ? 'bg-[#1D5CC2] hover:bg-[#E9B94B] hover:text-[#071426] text-white'
                              : 'bg-white/5 text-white/20 cursor-not-allowed'
                          }`}>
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

        {/* ═══════════════════════════════════════════════════════════════
            PRIMARY BOTTOM BAR
            ═══════════════════════════════════════════════════════════════ */}
        <div className="pointer-events-auto w-full max-w-5xl rounded-2xl shadow-2xl overflow-hidden"
          style={{ background: 'rgba(5,10,20,0.92)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(24px)' }}>

          {/* ── STAGE 3: Seat view ── */}
          {inSeatView && seatViewTarget ? (
            <div className="px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-1 h-10 rounded-full shrink-0" style={{ background: '#E9B94B' }} />
                <div className="min-w-0">
                  <div className="text-[9px] font-extrabold uppercase tracking-widest mb-0.5"
                    style={{ color: TIER_META[seatViewTarget.section.tier]?.color || '#E9B94B' }}>
                    {seatViewTarget.section.tier} · {seatViewTarget.section.gateLabel}
                  </div>
                  <div className="text-sm font-extrabold text-white truncate">
                    {seatViewTarget.section.name} · Row {seatViewTarget.rowLabel} · Seat {seatViewTarget.seat.seatNumber}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                <button type="button" onClick={() => stepSeatInView(-1)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white/50 hover:text-white border border-white/8 hover:border-white/20 transition"
                  style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => stepSeatInView(1)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white/50 hover:text-white border border-white/8 hover:border-white/20 transition"
                  style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* Category chips */}
                <div className="hidden sm:flex items-center gap-1 overflow-x-auto max-w-[200px]">
                  {seatMap?.ticketCategories.map((tc) => (
                    <button key={tc.id} type="button" onClick={() => setSelectedCategoryId(tc.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition border ${
                        selectedCategoryId === tc.id ? 'bg-[#1457A6] border-[#38BDF8]/40 text-white' : 'border-white/8 text-white/40 hover:text-white hover:border-white/20'
                      }`} style={selectedCategoryId !== tc.id ? { background: 'rgba(255,255,255,0.03)' } : {}}>
                      {tc.name}
                    </button>
                  ))}
                </div>

                <button type="button" onClick={() => { setSeatViewTarget(null); setCameraStage('SECTION_ZOOM'); }}
                  className="h-8 px-3 rounded-xl text-[11px] font-semibold text-white/50 hover:text-white border border-white/8 hover:border-white/20 transition"
                  style={{ background: 'rgba(255,255,255,0.04)' }}>
                  Pick another
                </button>

                <button type="button" disabled={reserving} onClick={handleAddCurrentSeatToBasket}
                  className="h-8 px-4 rounded-xl bg-[#E9B94B] hover:bg-[#f2c866] disabled:opacity-50 text-[#071426] text-xs font-extrabold flex items-center gap-1.5 shadow-lg transition whitespace-nowrap">
                  <Check className="w-3.5 h-3.5" />
                  {reserving ? 'Holding…'
                    : basket.some((b) => b.seatId === seatViewTarget.seat.id) ? 'In basket ✓'
                    : `Add · ${formatRWF(computedSeatPriceRwf)}`}
                </button>

                {basket.length > 0 && (
                  <button type="button" onClick={() => setBasketOpen(true)}
                    className="relative w-8 h-8 rounded-xl bg-[#1457A6] hover:bg-[#1968C4] flex items-center justify-center transition">
                    <ShoppingBag className="w-4 h-4 text-white" />
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E9B94B] text-[#071426] text-[9px] font-extrabold flex items-center justify-center">
                      {basket.length}
                    </span>
                  </button>
                )}
              </div>
            </div>

          /* ── STAGE 2: Section zoom ── */
          ) : inZoom && selectedSection ? (
            <div className="px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-1 h-10 rounded-full shrink-0"
                  style={{ background: TIER_META[selectedSection.tier]?.color || '#38BDF8' }} />
                <div className="min-w-0">
                  <div className="text-[9px] font-extrabold uppercase tracking-widest mb-0.5"
                    style={{ color: TIER_META[selectedSection.tier]?.color || '#38BDF8' }}>
                    {selectedSection.tier} · {selectedSection.gateLabel}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-extrabold text-white">{selectedSection.name}</span>
                    <span className="text-[11px] text-white/40">
                      {selectedSection.availableSeats} open ·{' '}
                      <span className="text-[#E9B94B] font-bold">{formatRWF(selectedSection.minPriceRwf)}+</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" onClick={() => stepSectionByOffset(-1)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white/50 hover:text-white border border-white/8 hover:border-white/20 transition"
                  style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => stepSectionByOffset(1)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white/50 hover:text-white border border-white/8 hover:border-white/20 transition"
                  style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => setRowDrawerOpen(!rowDrawerOpen)}
                  className={`flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] font-bold transition border ${
                    rowDrawerOpen ? 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]' : 'border-white/8 text-white/50 hover:text-white hover:border-white/20'
                  }`} style={!rowDrawerOpen ? { background: 'rgba(255,255,255,0.04)' } : {}}>
                  <Grid2x2 className="w-3.5 h-3.5" /> Seats
                </button>
                {basket.length > 0 && (
                  <button type="button" onClick={() => setBasketOpen(true)}
                    className="flex items-center gap-1.5 h-8 px-3 rounded-xl bg-[#E9B94B] text-[#071426] text-[11px] font-extrabold">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    {basket.length} · {formatRWF(basketSubtotal)}
                  </button>
                )}
              </div>
            </div>

          /* ── STAGE 1: Overhead — collapsed by default, expandable ── */
          ) : (
            <div>
              {/* Always-visible summary row */}
              <div className="px-4 py-2.5 flex items-center gap-2 justify-between">
                {/* Step indicator */}
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest shrink-0">
                  <span className="text-[#E9B94B]">1. Section</span>
                  <span className="text-white/20">·</span>
                  <span className="text-white/30">2. Seat</span>
                  <span className="text-white/20">·</span>
                  <span className="text-white/30">3. Pay</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Active filter summary pill */}
                  {filterTier !== 'ANY' && (
                    <span className="flex items-center gap-1 h-7 px-2.5 rounded-lg text-[10px] font-bold"
                      style={{ background: tierMeta?.bg, color: tierMeta?.color, border: `1px solid ${tierMeta?.color}30` }}>
                      {tierMeta?.label}
                      {filterAreaSide !== 'ANY' && ` · ${filterAreaSide}`}
                      <button type="button" onClick={() => setFilters({ filterTier: 'ANY', filterAreaSide: 'ANY' })}
                        className="ml-1 opacity-60 hover:opacity-100">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}

                  <button type="button" onClick={() => { setFiltersOpen(!filtersOpen); setBottomExpanded(true); }}
                    className={`flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[11px] font-semibold transition border ${
                      filtersOpen ? 'bg-[#1457A6]/50 border-[#38BDF8]/40 text-white' : 'border-white/8 text-white/50 hover:text-white hover:border-white/20'
                    }`} style={!filtersOpen ? { background: 'rgba(255,255,255,0.04)' } : {}}>
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Filters</span>
                  </button>

                  {basket.length > 0 && (
                    <button type="button" onClick={() => setBasketOpen(true)}
                      className="flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[10px] font-extrabold bg-[#E9B94B] text-[#071426]">
                      <ShoppingBag className="w-3 h-3" />
                      {basket.length} · {formatRWF(basketSubtotal)}
                    </button>
                  )}

                  <button type="button" onClick={() => setBottomExpanded(!bottomExpanded)}
                    className="h-7 w-7 rounded-lg flex items-center justify-center text-white/40 hover:text-white border border-white/8 hover:border-white/20 transition"
                    style={{ background: 'rgba(255,255,255,0.04)' }}>
                    {bottomExpanded
                      ? <ChevronDown className="w-3.5 h-3.5" />
                      : <ChevronUp className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Expandable section: tier + side pickers + section chips */}
              <AnimatePresence>
                {bottomExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-3 space-y-2 border-t border-white/6 pt-2">
                      {/* Tier pills */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        <span className="text-[9px] font-extrabold uppercase tracking-widest text-white/30 shrink-0 mr-1">Tier</span>
                        {[
                          { k: 'ANY',       label: 'All',       color: undefined },
                          { k: 'COURTSIDE', label: 'Courtside', color: TIER_META.COURTSIDE },
                          { k: 'VIP',       label: 'VIP',       color: TIER_META.VIP },
                          { k: 'LOWER',     label: 'Lower Bowl',color: TIER_META.LOWER },
                          { k: 'UPPER',     label: 'Upper Bowl',color: TIER_META.UPPER },
                          { k: 'FLOOR',     label: 'Floor',     color: TIER_META.FLOOR },
                        ].map((opt) => {
                          const active = filterTier === opt.k;
                          return (
                            <button key={opt.k} type="button"
                              onClick={() => setFilters({ filterTier: opt.k, filterAreaSide: 'ANY' })}
                              className="h-7 px-3 rounded-lg text-[11px] font-bold whitespace-nowrap transition border shrink-0"
                              style={active
                                ? { background: opt.color?.bg || 'rgba(20,87,166,0.6)', color: opt.color?.color || 'white', border: `1px solid ${opt.color?.color || '#38BDF8'}40` }
                                : { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.07)' }
                              }>
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Side guidance — only shown when tier needs it */}
                      {availableSidesForTier.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex items-center gap-1.5"
                        >
                          <Compass className="w-3 h-3 text-white/30 shrink-0" />
                          <span className="text-[9px] font-extrabold uppercase tracking-widest text-white/30 mr-1">Side</span>
                          <button
                            type="button"
                            onClick={() => setFilters({ filterAreaSide: 'ANY' })}
                            className="h-6 px-2.5 rounded-lg text-[10px] font-bold transition border shrink-0"
                            style={filterAreaSide === 'ANY'
                              ? { background: 'rgba(20,87,166,0.5)', color: 'white', border: '1px solid rgba(56,189,248,0.3)' }
                              : { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.35)', border: '1px solid rgba(255,255,255,0.07)' }
                            }>
                            Any
                          </button>
                          {availableSidesForTier.map((side) => {
                            const active = filterAreaSide === side.key;
                            const tm = filterTier !== 'ANY' ? TIER_META[filterTier] : null;
                            return (
                              <button key={side.key} type="button"
                                onClick={() => setFilters({ filterAreaSide: side.key })}
                                className="h-6 px-2.5 rounded-lg text-[10px] font-bold transition border shrink-0"
                                style={active
                                  ? { background: tm?.bg || 'rgba(20,87,166,0.5)', color: tm?.color || 'white', border: `1px solid ${tm?.color || '#38BDF8'}40` }
                                  : { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.35)', border: '1px solid rgba(255,255,255,0.07)' }
                                }>
                                {side.label}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}

                      {/* Section chips */}
                      {filteredSections.length > 0 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                          <span className="text-[9px] font-extrabold uppercase tracking-widest text-white/30 shrink-0 mr-1">Jump</span>
                          {filteredSections.slice(0, 10).map((sec) => (
                            <button key={sec.id} type="button"
                              onClick={() => { setSelectedSectionId(sec.id); setCameraStage('SECTION_ZOOM'); setBottomExpanded(false); }}
                              className="h-7 px-2.5 rounded-lg text-[10px] font-semibold whitespace-nowrap border transition shrink-0 hover:text-white"
                              style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.07)' }}>
                              {sec.code} <span className="text-white/25">·</span> {formatRWF(sec.minPriceRwf)}
                            </button>
                          ))}
                          {filteredSections.length > 10 && (
                            <span className="text-[10px] text-white/25 shrink-0">+{filteredSections.length - 10} more</span>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="pointer-events-auto hidden sm:flex items-center gap-3 text-[10px] text-white/25 pb-0.5">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#009DAA]" /> Bowl</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#C9A87A]" /> VIP</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#38BDF8]" /> Selected</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#232D40] border border-white/10" /> Sold</span>
          <span className="text-white/15">·</span>
          <span className="text-white/20">Provisional configurable geometry (101–129, 201–222, VIP A1–H1) · RWF</span>
        </div>
      </div>
    </div>
  );
}
