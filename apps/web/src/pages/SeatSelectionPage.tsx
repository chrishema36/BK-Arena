import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Accessibility,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Grid2x2,
  Layers,
  Map as MapIcon,
  Palette,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import { api, getOrCreateSessionToken } from '../services/api';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';
import { SeatMap2DFallback } from '../components/SeatMap2DFallback';
import type { BasketSeatEntry, SeatNode, SeatingSectionNode } from '../types';

export function SeatSelectionPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const {
    cameraStage,
    setCameraStage,
    setArenaConfig,
    setActiveEvent,
    seatMap,
    setSeatMap,
    selectedSectionId,
    setSelectedSectionId,
    seatViewTarget,
    setSeatViewTarget,
    filterCount,
    filterMaxPriceRwf,
    filterTier,
    filterAreaSide,
    filterAccessibleOnly,
    setFilters,
    basket,
    setBasket,
    setBasketOpen,
    use2DMapFallback,
    setUse2DMapFallback,
    playCourtAnimation,
    setPlayCourtAnimation,
    quickMultiSelect,
    setQuickMultiSelect,
    showAvailabilityOverlay,
    setShowAvailabilityOverlay,
    pushToast,
  } = useArenaStore();

  const [loading, setLoading] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [rowDrawerOpen, setRowDrawerOpen] = useState(false);
  const [reserving, setReserving] = useState(false);
  // Mobile dock: auto-collapse in SECTION_ZOOM so chairs are not covered
  const [dockCollapsed, setDockCollapsed] = useState(false);

  // Auto-collapse dock on mobile when entering section zoom
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isMobile = window.innerWidth < 768;
    if (isMobile && cameraStage === 'SECTION_ZOOM') {
      setDockCollapsed(true);
    } else if (cameraStage === 'SEAT_MAP_OVERHEAD' || cameraStage === 'SEAT_VIEW') {
      setDockCollapsed(false);
    }
  }, [cameraStage]);

  // Load event-specific seat map and active reservation hold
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
        const std =
          map.ticketCategories.find((c: any) => c.slug === 'standard') ||
          map.ticketCategories[0];
        if (std) setSelectedCategoryId(std.id);

        api
          .getActiveReservation(getOrCreateSessionToken(), ev.id)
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
      .catch((err) =>
        pushToast({ type: 'error', title: 'Could not load seat map', detail: err.message })
      )
      .finally(() => mounted && setLoading(false));

    return () => {
      mounted = false;
    };
  }, [
    slug,
    setActiveEvent,
    setArenaConfig,
    setCameraStage,
    setSeatMap,
    setSelectedSectionId,
    setSeatViewTarget,
    setBasket,
    pushToast,
  ]);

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
    () =>
      seatMap?.ticketCategories.find((c) => c.id === selectedCategoryId) ||
      seatMap?.ticketCategories[0] ||
      null,
    [seatMap, selectedCategoryId]
  );

  const computedSeatPriceRwf = useMemo(() => {
    if (!seatViewTarget || !selectedCategory) return 0;
    return Math.round(
      seatViewTarget.seat.priceRwf * selectedCategory.priceMultiplier +
        selectedCategory.fixedSurchargeRwf
    );
  }, [seatViewTarget, selectedCategory]);

  const basketSubtotal = useMemo(
    () => basket.reduce((sum, item) => sum + item.unitPriceRwf, 0),
    [basket]
  );

  const stepSectionByOffset = (dir: -1 | 1) => {
    if (!seatMap || seatMap.sections.length === 0) return;
    const pool = filteredSections.length > 0 ? filteredSections : seatMap.sections;
    const curIdx = pool.findIndex((s) => s.id === selectedSectionId);
    const nextIdx = curIdx < 0 ? 0 : (curIdx + dir + pool.length) % pool.length;
    setSelectedSectionId(pool[nextIdx].id);
    setRowDrawerOpen(false);
  };

  // Step left/right between seats while inside First-Person SEAT_VIEW
  const stepSeatInView = (dir: -1 | 1) => {
    if (!seatViewTarget) return;
    const flatSeats: Array<{ rowLabel: string; seat: SeatNode }> = [];
    for (const r of seatViewTarget.section.rows) {
      for (const st of r.seats) {
        if (st.status === 'AVAILABLE' || basket.some((b) => b.seatId === st.id)) {
          flatSeats.push({ rowLabel: r.label, seat: st });
        }
      }
    }
    if (flatSeats.length === 0) return;
    const idx = flatSeats.findIndex((x) => x.seat.id === seatViewTarget.seat.id);
    const next = flatSeats[(idx + dir + flatSeats.length) % flatSeats.length];
    if (next) {
      setSeatViewTarget({
        section: seatViewTarget.section,
        rowLabel: next.rowLabel,
        seat: next.seat,
      });
    }
  };

  // "Best Available" smart seat recommender
  const handleBestAvailable = async () => {
    if (!seatMap) return;
    try {
      const res = await api.findBestAvailable(seatMap.event.slug, {
        count: filterCount,
        maxPriceRwf: filterMaxPriceRwf,
        tier: filterTier,
        areaSide: filterAreaSide,
        accessible: filterAccessibleOnly,
      });
      if (!res.recommended) {
        pushToast({
          type: 'warning',
          title: 'No contiguous seats match your filters',
          detail: 'Try increasing your max price or choosing Any area.',
        });
        return;
      }

      const rec = res.recommended;
      const targetSec = seatMap.sections.find((s) => s.id === rec.sectionId);
      const firstSeatMeta = rec.seats[0];
      const stdCat =
        seatMap.ticketCategories.find((c) => c.slug === 'standard') ||
        seatMap.ticketCategories[0];

      setReserving(true);
      const holdRes = await api.holdReservation({
        eventId: seatMap.event.id,
        sessionToken: getOrCreateSessionToken(),
        items: rec.seats.map((s: any) => ({
          inventoryId: s.inventoryId,
          ticketCategoryId: stdCat.id,
        })),
      });

      const entries: BasketSeatEntry[] = holdRes.items.map((it: any) => ({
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
      setBasket(entries, holdRes.id, holdRes.expiresAt);
      setFiltersOpen(false);

      const refreshedMap = await api.getSeatMap(seatMap.event.slug);
      setSeatMap(refreshedMap);

      if (targetSec && firstSeatMeta) {
        const refreshedSec = refreshedMap.sections.find((s: any) => s.id === targetSec.id);
        const refreshedRow = refreshedSec?.rows.find((r: any) => r.label === firstSeatMeta.rowLabel);
        const refreshedSeat = refreshedRow?.seats.find((st: any) => st.id === firstSeatMeta.seatId);
        if (refreshedSec && refreshedSeat) {
          setSelectedSectionId(refreshedSec.id);
          setSeatViewTarget({
            section: refreshedSec,
            rowLabel: firstSeatMeta.rowLabel,
            seat: refreshedSeat,
          });
          setCameraStage('SEAT_VIEW');
        }
      }

      pushToast({
        type: 'success',
        title: `Best Available Held: ${rec.sectionName}`,
        detail: `${rec.seats.length} contiguous seats reserved for 10 minutes (${formatRWF(rec.totalPriceRwf)})`,
      });
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Best Available failed', detail: err.message });
    } finally {
      setReserving(false);
    }
  };

  // Add the currently inspected seat (in SEAT_VIEW) to server-held basket
  const handleAddCurrentSeatToBasket = async () => {
    if (!seatMap || !seatViewTarget || !selectedCategory || !seatViewTarget.seat.inventoryId) return;

    const alreadyInBasket = basket.some((b) => b.seatId === seatViewTarget.seat.id);
    if (alreadyInBasket) {
      setBasketOpen(true);
      return;
    }

    const nextItems = [
      ...basket.map((b) => ({
        inventoryId: b.inventoryId,
        ticketCategoryId: b.ticketCategoryId,
      })),
      {
        inventoryId: seatViewTarget.seat.inventoryId,
        ticketCategoryId: selectedCategory.id,
      },
    ];

    try {
      setReserving(true);
      const holdRes = await api.holdReservation({
        eventId: seatMap.event.id,
        sessionToken: getOrCreateSessionToken(),
        items: nextItems,
      });

      const entries: BasketSeatEntry[] = holdRes.items.map((it: any) => ({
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
      setBasket(entries, holdRes.id, holdRes.expiresAt);

      const updatedMap = await api.getSeatMap(seatMap.event.slug);
      setSeatMap(updatedMap);

      pushToast({
        type: 'success',
        title: `Added ${seatViewTarget.section.name} · Row ${seatViewTarget.rowLabel} Seat ${seatViewTarget.seat.seatNumber}`,
        detail: `${selectedCategory.name} · ${formatRWF(computedSeatPriceRwf)} (Held 10 min)`,
      });
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Seat could not be held', detail: err.message });
    } finally {
      setReserving(false);
    }
  };

  const handle2DSeatSelect = (section: SeatingSectionNode, rowLabel: string, seat: SeatNode) => {
    setSelectedSectionId(section.id);
    setSeatViewTarget({ section, rowLabel, seat });
  };

  if (loading) {
    return (
      <div className="relative z-20 min-h-[100dvh] flex items-center justify-center bg-[#050A14]/75 px-4">
        <div className="glass-panel rounded-2xl px-6 py-4 text-xs sm:text-sm font-bold text-white flex items-center gap-3">
          <Sparkles className="w-4 h-4 text-[#E9B94B] animate-pulse" />
          Loading Event-Specific BK Arena 3D Seat Map...
        </div>
      </div>
    );
  }

  const currentStep = cameraStage === 'SEAT_MAP_OVERHEAD' ? 1 : 2;

  return (
    <div className="relative z-20 pointer-events-none min-h-[100dvh] flex flex-col justify-between pt-14 sm:pt-18 pb-3 sm:pb-4 px-3 sm:px-5 max-w-[1440px] mx-auto">
      {/* Top Action Strip — slim, modern, Halden-style */}
      <div className="flex items-center justify-between gap-2 pointer-events-auto">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (cameraStage === 'SEAT_VIEW') {
                setSeatViewTarget(null);
                setCameraStage('SECTION_ZOOM');
              } else if (cameraStage === 'SECTION_ZOOM') {
                setSelectedSectionId(null);
                setRowDrawerOpen(false);
                setCameraStage('SEAT_MAP_OVERHEAD');
              } else {
                navigate(`/events/${slug}`);
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 border border-white/12 text-[11px] font-bold text-white hover:bg-white/14 transition shrink-0"
          >
            <ArrowLeft className="w-3 h-3 text-[#E9B94B]" />
            <span>
              {cameraStage === 'SEAT_VIEW'
                ? t.ticketing.backToSection
                : cameraStage === 'SECTION_ZOOM'
                ? t.ticketing.allSections
                : t.ticketing.eventDetails}
            </span>
          </button>

          {seatMap && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/6 border border-white/10 text-[11px]">
              <span className="font-extrabold text-[#E9B94B] tracking-widest uppercase text-[10px]">{seatMap.event.layoutType}</span>
              <span className="text-white/20">·</span>
              <span className="font-semibold text-white/80 truncate max-w-[260px]">
                {seatMap.event.title.replace(/\s*\(Demonstration Event\)/i, '')}
              </span>
            </div>
          )}
        </div>

        {/* Right Controls — icon-first, minimal */}
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {!use2DMapFallback && cameraStage !== 'SEAT_VIEW' && (
            <button
              type="button"
              onClick={() => setQuickMultiSelect(!quickMultiSelect)}
              title="Multi-Pick"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition ${
                quickMultiSelect
                  ? 'border-[#38BDF8]/60 bg-[#1457A6]/50 text-white'
                  : 'border-white/10 bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{quickMultiSelect ? 'Multi-Pick ON' : 'Multi-Pick'}</span>
            </button>
          )}

          {!use2DMapFallback && (
            <button
              type="button"
              onClick={() => setShowAvailabilityOverlay(!showAvailabilityOverlay)}
              title="Toggle colors"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition ${
                showAvailabilityOverlay
                  ? 'border-emerald-400/50 bg-emerald-900/30 text-emerald-300'
                  : 'border-white/10 bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{showAvailabilityOverlay ? 'Availability' : 'Studio'}</span>
            </button>
          )}

          {cameraStage === 'SEAT_VIEW' && seatMap?.event.layoutType === 'BASKETBALL' && (
            <button
              type="button"
              onClick={() => setPlayCourtAnimation(!playCourtAnimation)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-white/10 bg-white/5 text-[11px] font-semibold text-white/70 hover:text-white hover:bg-white/10 transition"
            >
              {playCourtAnimation ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span className="hidden sm:inline">{playCourtAnimation ? t.explore.pausePlay : t.explore.playSequence}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setSeatViewTarget(null);
              setSelectedSectionId(null);
              setRowDrawerOpen(false);
              setCameraStage('SEAT_MAP_OVERHEAD');
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-white/10 bg-white/5 text-[11px] font-semibold text-white/60 hover:text-white hover:bg-white/10 transition"
            title={t.ticketing.resetCamera}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t.ticketing.resetCamera}</span>
          </button>

          <button
            type="button"
            onClick={() => setUse2DMapFallback(!use2DMapFallback)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[11px] font-bold transition ${
              use2DMapFallback
                ? 'border-[#E9B94B]/60 text-[#E9B94B] bg-[#E9B94B]/10'
                : 'border-white/10 bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
            }`}
          >
            {use2DMapFallback ? (
              <><MapIcon className="w-3.5 h-3.5" /> <span>{t.ticketing.view3d}</span></>
            ) : (
              <><Grid2x2 className="w-3.5 h-3.5" /> <span>{t.ticketing.view2d}</span></>
            )}
          </button>
        </div>
      </div>

      {/* Subtle First-Person Sightline Guidance Pill */}
      {!use2DMapFallback && cameraStage === 'SEAT_VIEW' && (
        <div className="pointer-events-none self-center mt-1.5">
          <div className="glass-pill rounded-full px-3.5 py-1 text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-slate-200 flex items-center gap-2">
            <Eye className="w-3.5 h-3.5 text-[#E9B94B]" />
            <span>{t.ticketing.movePointer}</span>
          </div>
        </div>
      )}

      {/* 2D Map Fallback when toggled or WebGL unavailable */}
      {use2DMapFallback && seatMap && (
        <div className="pointer-events-auto my-auto">
          <SeatMap2DFallback seatMap={seatMap} onSelectSeat={handle2DSeatSelect} />
        </div>
      )}

      {/* ===================================================================== */}
      {/* BOTTOM FLOATING DOCK — collapses on mobile in SECTION_ZOOM           */}
      {/* ===================================================================== */}
      <div className="mt-auto pt-2 flex flex-col items-center gap-2">
        {/* Mobile collapsed pull-tab — only shown when dock is collapsed */}
        {dockCollapsed && (
          <button
            type="button"
            onClick={() => setDockCollapsed(false)}
            className="pointer-events-auto flex items-center gap-2 px-5 py-2 rounded-full glass-panel border border-white/20 text-xs font-bold text-white shadow-xl"
          >
            <ChevronUp className="w-3.5 h-3.5 text-[#E9B94B]" />
            <span>
              {selectedSection
                ? `${selectedSection.name} · ${selectedSection.availableSeats} seats`
                : 'Show Dock'}
            </span>
            {basket.length > 0 && (
              <span className="bg-[#E9B94B] text-[#071426] rounded-full px-2 py-0.5 text-[10px] font-extrabold">
                {basket.length}
              </span>
            )}
          </button>
        )}

        {/* Full dock — hidden on mobile when collapsed */}
        <div className={dockCollapsed ? 'hidden' : 'w-full flex flex-col items-center gap-2'}>
        {/* Expandable Filters & Best Available Drawer (Overhead Stage) */}
        {filtersOpen && cameraStage === 'SEAT_MAP_OVERHEAD' && (
          <div className="pointer-events-auto w-full max-w-xl glass-panel rounded-3xl p-4 sm:p-5 space-y-3.5 shadow-2xl border-[#E9B94B]/35">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-white">{t.ticketing.pickSection}</h3>
                <p className="text-[11px] text-slate-400">{t.ticketing.pickSectionSub}</p>
              </div>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="flex items-center justify-between bg-white/5 rounded-2xl px-3.5 py-2.5 border border-white/10">
                <span className="text-xs font-semibold text-slate-300">
                  {t.ticketing.ticketsCount}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFilters({ filterCount: Math.max(1, filterCount - 1) })}
                    className="w-6 h-6 rounded-full bg-white/10 text-white text-xs font-bold"
                  >
                    -
                  </button>
                  <span className="w-5 text-center text-xs font-bold text-white">
                    {filterCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFilters({ filterCount: Math.min(8, filterCount + 1) })}
                    className="w-6 h-6 rounded-full bg-white/10 text-white text-xs font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between bg-white/5 rounded-2xl px-3.5 py-2.5 border border-white/10 text-xs text-slate-200 cursor-pointer">
                <span className="flex items-center gap-1.5">
                  <Accessibility className="w-4 h-4 text-cyan-400" />
                  {t.ticketing.accessibleOnly}
                </span>
                <input
                  type="checkbox"
                  checked={filterAccessibleOnly}
                  onChange={(e) => setFilters({ filterAccessibleOnly: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300 font-semibold">{t.ticketing.maxPrice}</span>
                <span className="font-bold text-[#E9B94B]">{formatRWF(filterMaxPriceRwf)}</span>
              </div>
              <input
                type="range"
                min={5000}
                max={120000}
                step={5000}
                value={filterMaxPriceRwf}
                onChange={(e) => setFilters({ filterMaxPriceRwf: Number(e.target.value) })}
                className="w-full accent-[#1457A6]"
              />
            </div>

            <button
              type="button"
              disabled={reserving}
              onClick={handleBestAvailable}
              className="w-full py-3 rounded-full bg-[#E9B94B] hover:bg-[#f2c866] text-[#071426] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition"
            >
              <Sparkles className="w-4 h-4" />
              {reserving ? t.ticketing.findingSeats : t.ticketing.bestAvailable}
            </button>
          </div>
        )}

        {/* Expandable Row/Seat Quick-Pick Drawer (SECTION_ZOOM) */}
        {rowDrawerOpen && selectedSection && cameraStage === 'SECTION_ZOOM' && (
          <div className="pointer-events-auto w-full max-w-xl glass-panel rounded-3xl p-4 space-y-3 shadow-2xl border-[#38BDF8]/40">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#E9B94B]">
                {selectedSection.name} · Quick Seat Matrix
              </span>
              <button
                type="button"
                onClick={() => setRowDrawerOpen(false)}
                className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {selectedSection.rows.map((row) => (
                <div key={row.id} className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-mono font-bold text-slate-400 w-5">
                    {row.label}
                  </span>
                  {row.seats.map((st) => {
                    const inB = basket.some((b) => b.seatId === st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        disabled={st.status !== 'AVAILABLE' && !inB}
                        onClick={() => {
                          setSeatViewTarget({
                            section: selectedSection,
                            rowLabel: row.label,
                            seat: st,
                          });
                          setRowDrawerOpen(false);
                          setCameraStage('SEAT_VIEW');
                        }}
                        className={`w-7 h-7 rounded-lg text-[10px] font-bold transition ${
                          inB
                            ? 'bg-[#38BDF8] text-[#071426]'
                            : st.status === 'AVAILABLE'
                            ? 'bg-[#1D5CC2] hover:bg-[#E9B94B] hover:text-[#071426] text-white'
                            : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        {st.seatNumber}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Primary Floating Bottom Dock — slim modern bar */}
        <div className="pointer-events-auto w-full max-w-5xl rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-2xl"
          style={{ background: 'rgba(5,10,20,0.88)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(20px)' }}>
          {seatViewTarget ? (
            /* STAGE 3: SEAT VIEW — compact horizontal bar */
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-1 h-10 rounded-full bg-[#E9B94B] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#E9B94B]/80">
                    {seatViewTarget.section.tier} · {seatViewTarget.section.gateLabel}
                  </div>
                  <div className="text-sm font-extrabold text-white truncate">
                    {seatViewTarget.section.name} · Row {seatViewTarget.rowLabel} · Seat {seatViewTarget.seat.seatNumber}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={() => stepSeatInView(-1)}
                  className="w-8 h-8 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => stepSeatInView(1)}
                  className="w-8 h-8 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition">
                  <ChevronRight className="w-4 h-4" />
                </button>

                <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto">
                  {seatMap?.ticketCategories.map((tc) => (
                    <button key={tc.id} type="button" onClick={() => setSelectedCategoryId(tc.id)}
                      className={`px-3 py-1.5 rounded-full text-[10px] font-bold whitespace-nowrap border transition ${
                        selectedCategoryId === tc.id
                          ? 'bg-[#1457A6] border-[#38BDF8]/60 text-white'
                          : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10 hover:text-white'
                      }`}>
                      {tc.name}
                    </button>
                  ))}
                </div>

                <button type="button" onClick={() => { setSeatViewTarget(null); setCameraStage('SECTION_ZOOM'); }}
                  className="px-3 py-1.5 rounded-full border border-white/10 text-[11px] font-semibold text-white/60 hover:text-white hover:bg-white/8 transition whitespace-nowrap">
                  {t.ticketing.pickAnother}
                </button>

                <button type="button" disabled={reserving} onClick={handleAddCurrentSeatToBasket}
                  className="px-4 py-2 rounded-full bg-[#E9B94B] hover:bg-[#f2c866] disabled:opacity-50 text-[#071426] text-xs font-extrabold uppercase tracking-wide flex items-center gap-1.5 shadow-lg transition whitespace-nowrap">
                  <Check className="w-3.5 h-3.5" />
                  {reserving
                    ? t.ticketing.holdingSeat
                    : basket.some((b) => b.seatId === seatViewTarget.seat.id)
                    ? t.ticketing.inBasketView
                    : `${t.ticketing.addToBasket} · ${formatRWF(computedSeatPriceRwf)}`}
                </button>

                {basket.length > 0 && (
                  <button type="button" onClick={() => setBasketOpen(true)}
                    className="w-8 h-8 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-white flex items-center justify-center relative">
                    <ShoppingBag className="w-4 h-4" />
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E9B94B] text-[#071426] text-[9px] font-extrabold flex items-center justify-center">
                      {basket.length}
                    </span>
                  </button>
                )}
              </div>
            </div>
          ) : selectedSection && cameraStage === 'SECTION_ZOOM' ? (
            /* STAGE 2: SECTION ZOOM — single row with section info + seat grid toggle */
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-1 h-10 rounded-full bg-[#38BDF8] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#E9B94B]/80">
                    {selectedSection.tier} · {selectedSection.gateLabel}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-extrabold text-white">{selectedSection.name}</span>
                    <span className="text-[11px] text-white/50">{selectedSection.availableSeats} open · <span className="text-[#E9B94B]">{formatRWF(selectedSection.minPriceRwf)}+</span></span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={() => stepSectionByOffset(-1)}
                  className="w-8 h-8 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => stepSectionByOffset(1)}
                  className="w-8 h-8 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition">
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => setRowDrawerOpen(!rowDrawerOpen)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-bold transition ${
                    rowDrawerOpen ? 'border-[#E9B94B]/60 text-[#E9B94B] bg-[#E9B94B]/10' : 'border-white/10 bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
                  }`}>
                  <Grid2x2 className="w-3.5 h-3.5" /> Seat Grid
                </button>
                {basket.length > 0 && (
                  <button type="button" onClick={() => setBasketOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#E9B94B] text-[#071426] text-xs font-extrabold shadow-lg">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Checkout ({basket.length}) · {formatRWF(basketSubtotal)}</span>
                  </button>
                )}
                <span className="hidden md:inline text-[10px] text-white/30 max-w-[180px] leading-tight">
                  {quickMultiSelect ? 'Click seats to hold multiple' : 'Click a seat to preview view'}
                </span>
              </div>
            </div>
          ) : (
            /* STAGE 1: OVERHEAD — step pills + filter button, all in one slim row */
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest">
                  <span className={currentStep === 1 ? 'text-[#E9B94B]' : 'text-white/25'}>{t.ticketing.stepSection}</span>
                  <span className="text-white/15">·</span>
                  <span className={currentStep === 2 ? 'text-[#E9B94B]' : 'text-white/25'}>{t.ticketing.stepSeat}</span>
                  <span className="text-white/15">·</span>
                  <span className="text-white/25">{t.ticketing.stepCheckout}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setFiltersOpen(!filtersOpen)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                      filtersOpen ? 'bg-[#1457A6]/60 border-[#38BDF8]/60 text-white' : 'border-white/10 bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
                    }`}>
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Filters &amp; Best Available</span>
                  </button>
                  {basket.length > 0 && (
                    <button type="button" onClick={() => setBasketOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E9B94B] text-[#071426] text-[11px] font-extrabold">
                      <ShoppingBag className="w-3.5 h-3.5" />
                      {basket.length} · {formatRWF(basketSubtotal)}
                    </button>
                  )}
                </div>
              </div>

              {/* Tier pills + section chips — single scrollable row */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {[
                  { k: 'ANY', label: t.ticketing.areaAny },
                  { k: 'COURTSIDE', label: t.ticketing.areaCourtside },
                  { k: 'VIP', label: t.ticketing.areaVip },
                  { k: 'LOWER', label: t.ticketing.areaLower },
                  { k: 'UPPER', label: t.ticketing.areaUpper },
                  { k: 'FLOOR', label: t.ticketing.areaFloor },
                ].map((opt) => (
                  <button key={opt.k} type="button" onClick={() => setFilters({ filterTier: opt.k })}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border transition shrink-0 ${
                      filterTier === opt.k
                        ? 'bg-[#1457A6] border-[#38BDF8]/60 text-white'
                        : 'bg-white/5 border-white/8 text-white/50 hover:bg-white/10 hover:text-white'
                    }`}>
                    {opt.label}
                  </button>
                ))}
                <span className="text-white/15 px-1 shrink-0">|</span>
                {filteredSections.slice(0, 6).map((sec) => (
                  <button key={sec.id} type="button"
                    onClick={() => { setSelectedSectionId(sec.id); setCameraStage('SECTION_ZOOM'); }}
                    className="px-2.5 py-1.5 rounded-full bg-white/4 hover:bg-[#1457A6]/40 border border-white/8 text-[10px] font-semibold text-white/40 hover:text-white whitespace-nowrap shrink-0 transition">
                    {sec.code} · {formatRWF(sec.minPriceRwf)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Minimal legend pill */}
        <div className="pointer-events-auto hidden sm:flex items-center gap-3 text-[10px] text-white/30">
          {showAvailabilityOverlay ? (
            <>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#22C55E]" /> {t.ticketing.available}
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#38BDF8]" /> {t.ticketing.selected}
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#E9B94B]" /> {t.ticketing.reserved}
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#334155]" /> {t.ticketing.sold}
              </span>
            </>
          ) : (
            <>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#009DAA]" /> Bowl Available
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#B8936A]" /> VIP Suites
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#38BDF8]" /> {t.ticketing.selected}
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#182130] border border-white/20" /> {t.ticketing.sold}
              </span>
            </>
          )}
          <span className="text-slate-600">·</span>
          <span>{t.ticketing.provisionalNote}</span>
        </div>
      </div>
      </div>
    </div>
  );
}
