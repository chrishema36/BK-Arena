import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Accessibility,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Grid2x2,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  SlidersHorizontal,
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
    hoveredSection,
    selectedSectionId,
    setSelectedSectionId,
    hoveredSeat,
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
    pushToast,
  } = useArenaStore();

  const [loading, setLoading] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [reserving, setReserving] = useState(false);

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

        // Restore any active reservation for this session & event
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

      // Reserve the recommended contiguous block immediately on the server!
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
        detail: `${selectedCategory.name} · ${formatRWF(computedSeatPriceRwf)} (Held for 10 min)`,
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
      <div className="relative z-20 min-h-screen flex items-center justify-center bg-[#071426]/65">
        <div className="glass-panel rounded-2xl px-6 py-4 text-sm font-bold text-white">
          Loading Event-Specific BK Arena Seat Map...
        </div>
      </div>
    );
  }

  const currentStep = cameraStage === 'SEAT_MAP_OVERHEAD' ? 1 : 2;

  return (
    <div className="relative z-20 pointer-events-none min-h-screen flex flex-col justify-between pt-20 pb-24 lg:pb-6 px-4 sm:px-6 max-w-[1440px] mx-auto">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (cameraStage === 'SEAT_VIEW') {
                setSeatViewTarget(null);
                setCameraStage('SECTION_ZOOM');
              } else if (cameraStage === 'SECTION_ZOOM') {
                setSelectedSectionId(null);
                setCameraStage('SEAT_MAP_OVERHEAD');
              } else {
                navigate(`/events/${slug}`);
              }
            }}
            className="glass-pill px-3.5 py-2 rounded-full text-xs font-bold text-white flex items-center gap-1.5 hover:border-[#38BDF8]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {cameraStage === 'SEAT_VIEW'
              ? t.ticketing.backToSection
              : cameraStage === 'SECTION_ZOOM'
              ? t.ticketing.allSections
              : t.ticketing.eventDetails}
          </button>

          {seatMap && (
            <div className="hidden md:flex items-center gap-2 glass-pill px-4 py-2 rounded-full text-xs">
              <span className="font-bold text-[#E9B94B]">{seatMap.event.layoutType}</span>
              <span className="text-slate-400">|</span>
              <span className="font-semibold text-white truncate max-w-[260px]">
                {seatMap.event.title}
              </span>
            </div>
          )}
        </div>

        {/* Camera / Fallback Controls */}
        <div className="flex items-center gap-2">
          {cameraStage === 'SEAT_VIEW' && seatMap?.event.layoutType === 'BASKETBALL' && (
            <button
              type="button"
              onClick={() => setPlayCourtAnimation(!playCourtAnimation)}
              className="glass-pill px-3.5 py-2 rounded-full text-xs font-semibold text-white flex items-center gap-1.5"
            >
              {playCourtAnimation ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-[#E9B94B]" /> {t.explore.pausePlay}
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-400" /> {t.explore.playSequence}
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setSeatViewTarget(null);
              setSelectedSectionId(null);
              setCameraStage('SEAT_MAP_OVERHEAD');
            }}
            className="glass-pill px-3 py-2 rounded-full text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span className="hidden sm:inline">{t.ticketing.resetCamera}</span>
          </button>

          <button
            type="button"
            onClick={() => setUse2DMapFallback(!use2DMapFallback)}
            className={`glass-pill px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 ${
              use2DMapFallback ? 'border-[#E9B94B] text-[#E9B94B]' : 'text-white'
            }`}
          >
            {use2DMapFallback ? (
              <>
                <MapIcon className="w-3.5 h-3.5" /> {t.ticketing.view3d}
              </>
            ) : (
              <>
                <Grid2x2 className="w-3.5 h-3.5" /> {t.ticketing.view2d}
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2D Map Fallback when enabled or on unsupported WebGL */}
      {use2DMapFallback && seatMap && (
        <div className="pointer-events-auto">
          <SeatMap2DFallback seatMap={seatMap} onSelectSeat={handle2DSeatSelect} />
        </div>
      )}

      {/* Center Interactive Floating Hover Cards (3D Mode) */}
      {!use2DMapFallback && cameraStage === 'SEAT_MAP_OVERHEAD' && hoveredSection && (
        <div className="pointer-events-none self-center my-auto">
          <div className="glass-panel rounded-2xl px-5 py-3.5 shadow-2xl border-[#38BDF8]/60 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#E9B94B]">
              {hoveredSection.tier} · {hoveredSection.areaSide}
            </p>
            <p className="text-base font-extrabold text-white mt-0.5">{hoveredSection.name}</p>
            <p className="text-xs text-slate-300 mt-0.5">
              {hoveredSection.availableSeats} seats available · from{' '}
              <strong className="text-[#93C5FD]">{formatRWF(hoveredSection.minPriceRwf)}</strong>
            </p>
          </div>
        </div>
      )}

      {!use2DMapFallback && cameraStage === 'SECTION_ZOOM' && hoveredSeat && (
        <div className="pointer-events-none self-center my-auto">
          <div className="glass-panel rounded-2xl px-4 py-2.5 shadow-2xl border-emerald-400/50 text-center">
            <p className="text-xs font-extrabold text-white">
              Row {hoveredSeat.rowLabel} · Seat {hoveredSeat.seat.seatNumber}
            </p>
            <p className="text-[11px] text-[#E9B94B] font-bold">
              {formatRWF(hoveredSeat.seat.priceRwf)} ·{' '}
              <span className="uppercase">{hoveredSeat.seat.status}</span>
            </p>
          </div>
        </div>
      )}

      {!use2DMapFallback && cameraStage === 'SEAT_VIEW' && (
        <div className="pointer-events-none self-center mt-2">
          <div className="glass-pill rounded-full px-4 py-1.5 text-[11px] font-bold tracking-widest uppercase text-slate-200 flex items-center gap-2">
            <Eye className="w-3.5 h-3.5 text-[#E9B94B]" />
            {t.ticketing.movePointer}
          </div>
        </div>
      )}

      {/* Bottom Panels */}
      <div className="mt-auto pt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="pointer-events-auto w-full lg:w-[340px]">
          <button
            type="button"
            onClick={() => setMobilePanelOpen(!mobilePanelOpen)}
            className="lg:hidden w-full glass-panel rounded-2xl px-4 py-3 flex items-center justify-between text-xs font-bold text-white mb-2"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#E9B94B]" />
              {seatViewTarget
                ? `Row ${seatViewTarget.rowLabel} · Seat ${seatViewTarget.seat.seatNumber}`
                : selectedSection
                ? selectedSection.name
                : `${t.ticketing.pickSection} · ${t.ticketing.bestAvailable}`}
            </span>
            {mobilePanelOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>

          <div
            className={`glass-panel rounded-3xl p-4 sm:p-5 space-y-4 ${
              mobilePanelOpen || seatViewTarget ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
              <span className={currentStep === 1 ? 'text-[#E9B94B]' : 'text-slate-400'}>
                {t.ticketing.stepSection}
              </span>
              <span className="text-slate-600">·</span>
              <span className={currentStep === 2 ? 'text-[#E9B94B]' : 'text-slate-400'}>
                {t.ticketing.stepSeat}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400">{t.ticketing.stepCheckout}</span>
            </div>

            {seatViewTarget ? (
              <div className="space-y-3.5">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#38BDF8]">
                    {seatViewTarget.section.tier} · {seatViewTarget.section.gateLabel}
                  </span>
                  <h2 className="text-xl font-extrabold text-white mt-0.5">
                    Row {seatViewTarget.rowLabel} · Seat {seatViewTarget.seat.seatNumber}
                  </h2>
                  <p className="text-xs text-slate-400">{seatViewTarget.section.name}</p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1.5">
                    {t.ticketing.ticketType}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {seatMap?.ticketCategories.map((tc) => (
                      <button
                        key={tc.id}
                        type="button"
                        onClick={() => setSelectedCategoryId(tc.id)}
                        className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border text-left transition ${
                          selectedCategoryId === tc.id
                            ? 'bg-[#1457A6] border-[#38BDF8] text-white'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {tc.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <span className="text-xs text-slate-300">{t.ticketing.ticketPrice}</span>
                  <span className="text-xl font-extrabold text-[#E9B94B]">
                    {formatRWF(computedSeatPriceRwf)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={reserving}
                  onClick={handleAddCurrentSeatToBasket}
                  className="w-full py-3 rounded-full bg-[#1457A6] hover:bg-[#1968C4] disabled:opacity-50 text-xs font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-2 shadow-glow transition"
                >
                  <Check className="w-4 h-4 text-[#E9B94B]" />
                  {reserving
                    ? t.ticketing.holdingSeat
                    : basket.some((b) => b.seatId === seatViewTarget.seat.id)
                    ? t.ticketing.inBasketView
                    : `${t.ticketing.addToBasket} · ${formatRWF(computedSeatPriceRwf)}`}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSeatViewTarget(null);
                    setCameraStage('SECTION_ZOOM');
                  }}
                  className="w-full py-2 rounded-full border border-white/15 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  {t.ticketing.pickAnother}
                </button>
              </div>
            ) : selectedSection && cameraStage === 'SECTION_ZOOM' ? (
              <div className="space-y-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#E9B94B]">
                    {selectedSection.tier} · {selectedSection.gateLabel}
                  </span>
                  <h2 className="text-xl font-extrabold text-white">{selectedSection.name}</h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {selectedSection.availableSeats} {t.events.seatsOpen} · {t.home.fromLabel}{' '}
                    {formatRWF(selectedSection.minPriceRwf)}
                  </p>
                  {selectedSection.accessibilityNote && (
                    <p className="text-[11px] text-cyan-300 mt-1">
                      {selectedSection.accessibilityNote}
                    </p>
                  )}
                </div>

                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {selectedSection.rows.map((row) => (
                    <div key={row.id} className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-mono text-slate-400 w-5">{row.label}</span>
                      {row.seats.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          disabled={st.status !== 'AVAILABLE' && !basket.some((b) => b.seatId === st.id)}
                          onClick={() => {
                            setSeatViewTarget({
                              section: selectedSection,
                              rowLabel: row.label,
                              seat: st,
                            });
                            setCameraStage('SEAT_VIEW');
                          }}
                          className={`w-6 h-6 rounded text-[10px] font-bold ${
                            basket.some((b) => b.seatId === st.id)
                              ? 'bg-blue-600 text-white'
                              : st.status === 'AVAILABLE'
                              ? 'bg-emerald-500/80 hover:bg-emerald-400 text-[#071426]'
                              : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {st.seatNumber}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div>
                  <h2 className="text-lg font-extrabold text-white">{t.ticketing.pickSection}</h2>
                  <p className="text-[11px] text-slate-400">{t.ticketing.pickSectionSub}</p>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">
                    {t.ticketing.ticketsCount}
                  </span>
                  <div className="flex items-center gap-2 bg-white/5 rounded-full px-2 py-1 border border-white/10">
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

                <div>
                  <span className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                    {t.ticketing.seatingArea}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { k: 'ANY', label: t.ticketing.areaAny },
                      { k: 'LOWER', label: t.ticketing.areaLower },
                      { k: 'UPPER', label: t.ticketing.areaUpper },
                      { k: 'VIP', label: t.ticketing.areaVip },
                      { k: 'COURTSIDE', label: t.ticketing.areaCourtside },
                      { k: 'FLOOR', label: t.ticketing.areaFloor },
                    ].map((opt) => (
                      <button
                        key={opt.k}
                        type="button"
                        onClick={() => setFilters({ filterTier: opt.k })}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                          filterTier === opt.k
                            ? 'bg-[#1457A6] text-white'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer pt-1">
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

                <button
                  type="button"
                  disabled={reserving}
                  onClick={handleBestAvailable}
                  className="w-full py-3 rounded-full bg-white text-[#071426] hover:bg-[#E9B94B] text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition"
                >
                  <Sparkles className="w-4 h-4 text-[#1457A6]" />
                  {reserving ? t.ticketing.findingSeats : t.ticketing.bestAvailable}
                </button>
              </div>
            )}

            {basket.length > 0 && (
              <button
                type="button"
                onClick={() => setBasketOpen(true)}
                className="w-full py-2.5 rounded-full bg-[#E9B94B] text-[#071426] text-xs font-extrabold flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                {t.nav.basket} ({basket.length}) · {t.ticketing.stepCheckout.replace(/^\d+\.\s*/, '')}
              </button>
            )}
          </div>
        </div>

        {/* Bottom Legend */}
        <div className="pointer-events-auto flex flex-col items-center lg:items-end gap-2">
          <div className="glass-pill rounded-full px-4 py-2 flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-[11px] text-slate-200">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" /> {t.ticketing.available}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" /> {t.ticketing.selected}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E9B94B]" /> {t.ticketing.reserved}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#475569]" /> {t.ticketing.sold}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#06B6D4]" /> {t.ticketing.accessible}
            </span>
          </div>
          <p className="glass-pill rounded-full px-3 py-1 text-[10px] text-slate-300 text-center lg:text-right max-w-md">
            {t.ticketing.provisionalNote}
          </p>
        </div>
      </div>
    </div>
  );
}
