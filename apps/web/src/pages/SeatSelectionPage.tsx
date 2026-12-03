import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  Grid2x2,
  Layers,
  Map as MapIcon,
  Palette,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import { api, getOrCreateSessionToken } from '../services/api';
import { useArenaStore } from '../stores/useArenaStore';
import { SeatCommandBar } from '../components/SeatCommandBar';
import { SeatMap2DFallback } from '../components/SeatMap2DFallback';
import type { BasketSeatEntry, SeatNode, SeatingSectionNode } from '../types';

export function SeatSelectionPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const {
    cameraStage, setCameraStage,
    setArenaConfig, setActiveEvent,
    seatMap, setSeatMap,
    selectedSectionId, setSelectedSectionId,
    seatViewTarget, setSeatViewTarget,
    filterTier, filterAreaSide, filterMaxPriceRwf, filterCount, filterAccessibleOnly,
    setFilters,
    basket, setBasket, setBasketOpen,
    use2DMapFallback, setUse2DMapFallback,
    quickMultiSelect, setQuickMultiSelect,
    showAvailabilityOverlay, setShowAvailabilityOverlay,
    pushToast,
  } = useArenaStore();

  const [loading, setLoading]                       = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [reserving, setReserving]                   = useState(false);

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
  }, [slug, setActiveEvent, setArenaConfig, setCameraStage, setSeatMap,
      setSelectedSectionId, setSeatViewTarget, setBasket, pushToast]);

  /* ── Derived ── */
  const selectedCategory = useMemo(
    () => seatMap?.ticketCategories.find((c) => c.id === selectedCategoryId) || seatMap?.ticketCategories[0] || null,
    [seatMap, selectedCategoryId]
  );

  const computedSeatPriceRwf = useMemo(() => {
    if (!seatViewTarget || !selectedCategory) return 0;
    return Math.round(seatViewTarget.seat.priceRwf * selectedCategory.priceMultiplier + selectedCategory.fixedSurchargeRwf);
  }, [seatViewTarget, selectedCategory]);

  const basketSubtotal = useMemo(() => basket.reduce((s, i) => s + i.unitPriceRwf, 0), [basket]);

  /* ── Best Available ── */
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
      const targetSec = seatMap.sections.find((s: any) => s.id === rec.sectionId);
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

  /* ── Add seat to basket ── */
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

  /* ── Loading ── */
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

  const inOverhead = cameraStage === 'SEAT_MAP_OVERHEAD';
  const inSeatView = cameraStage === 'SEAT_VIEW';

  return (
    <div className="relative z-20 pointer-events-none min-h-[100dvh] flex flex-col pt-14 sm:pt-16 pb-2 px-2 sm:px-4 max-w-[1600px] mx-auto">

      {/* ── TOP STRIP ── */}
      <div className="pointer-events-auto flex items-center gap-2 mt-1">
        {/* Back */}
        <button type="button"
          onClick={() => {
            if (inSeatView) { setSeatViewTarget(null); setCameraStage('SECTION_ZOOM'); }
            else if (cameraStage === 'SECTION_ZOOM') { setSelectedSectionId(null); setCameraStage('SEAT_MAP_OVERHEAD'); }
            else navigate(`/events/${slug}`);
          }}
          className="flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] font-semibold text-white/70 hover:text-white transition shrink-0"
          style={{ background: 'rgba(5,10,20,0.75)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <ArrowLeft className="w-3.5 h-3.5 text-[#E9B94B]" />
          <span className="hidden sm:inline">
            {inSeatView ? 'Section' : cameraStage === 'SECTION_ZOOM' ? 'Overview' : 'Event'}
          </span>
        </button>

        {/* Breadcrumb */}
        {seatMap && (
          <div className="hidden md:flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] overflow-hidden"
            style={{ background: 'rgba(5,10,20,0.6)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <span className="font-extrabold text-[#E9B94B] uppercase tracking-widest text-[9px]">
              {seatMap.event.layoutType}
            </span>
            <span className="text-white/20">›</span>
            <span className="font-medium text-white/50 truncate max-w-[200px]">
              {seatMap.event.title.replace(/\s*\(Demonstration Event\)/i, '')}
            </span>
          </div>
        )}

        <div className="flex-1" />

        {/* Tool icons */}
        <div className="flex items-center gap-1">
          {!use2DMapFallback && !inSeatView && (
            <button type="button" onClick={() => setQuickMultiSelect(!quickMultiSelect)}
              title="Multi-pick mode"
              className="h-8 w-8 sm:w-auto sm:px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-semibold border transition"
              style={quickMultiSelect
                ? { background: 'rgba(20,87,166,0.5)', color: '#38BDF8', border: '1px solid rgba(56,189,248,0.4)' }
                : { background: 'rgba(5,10,20,0.6)', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.08)' }
              }>
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{quickMultiSelect ? 'Multi ON' : 'Multi'}</span>
            </button>
          )}

          {!use2DMapFallback && (
            <button type="button" onClick={() => setShowAvailabilityOverlay(!showAvailabilityOverlay)}
              title="Toggle view mode"
              className="h-8 w-8 sm:w-auto sm:px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-semibold border transition"
              style={showAvailabilityOverlay
                ? { background: 'rgba(16,78,47,0.5)', color: '#34D399', border: '1px solid rgba(52,211,153,0.3)' }
                : { background: 'rgba(5,10,20,0.6)', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.08)' }
              }>
              <Palette className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{showAvailabilityOverlay ? 'Avail.' : 'Studio'}</span>
            </button>
          )}

          <button type="button"
            onClick={() => { setSeatViewTarget(null); setSelectedSectionId(null); setCameraStage('SEAT_MAP_OVERHEAD'); }}
            title="Reset camera"
            className="h-8 w-8 sm:w-auto sm:px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-semibold border transition"
            style={{ background: 'rgba(5,10,20,0.6)', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Reset</span>
          </button>

          <button type="button" onClick={() => setUse2DMapFallback(!use2DMapFallback)}
            className="h-8 w-8 sm:w-auto sm:px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-semibold border transition"
            style={use2DMapFallback
              ? { background: 'rgba(233,185,75,0.12)', color: '#E9B94B', border: '1px solid rgba(233,185,75,0.3)' }
              : { background: 'rgba(5,10,20,0.6)', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.08)' }
            }>
            {use2DMapFallback
              ? <><MapIcon className="w-3.5 h-3.5 shrink-0" /><span className="hidden sm:inline">3D</span></>
              : <><Grid2x2 className="w-3.5 h-3.5 shrink-0" /><span className="hidden sm:inline">2D</span></>
            }
          </button>
        </div>
      </div>

      {/* Seat-view hint */}
      {!use2DMapFallback && inSeatView && (
        <div className="pointer-events-none self-center mt-2">
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-semibold text-slate-300"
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

      {/* ── BOTTOM: Command Bar ── */}
      <div className="mt-auto pt-2 flex flex-col items-center gap-2 pointer-events-auto">
        <SeatCommandBar
          onAddToBasket={handleAddCurrentSeatToBasket}
          onBestAvailable={handleBestAvailable}
          reserving={reserving}
          selectedCategoryId={selectedCategoryId}
          setSelectedCategoryId={setSelectedCategoryId}
          computedSeatPriceRwf={computedSeatPriceRwf}
          basketSubtotal={basketSubtotal}
        />

        {/* Legend — overhead only */}
        {inOverhead && (
          <div className="hidden sm:flex items-center gap-3 text-[10px] text-white/20 pb-0.5">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#009DAA]" /> Bowl</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#C9A87A]" /> VIP</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#38BDF8]" /> Selected</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#232D40] border border-white/10" /> Sold</span>
            <span className="text-white/10">·</span>
            <span>Provisional layout · RWF</span>
          </div>
        )}
      </div>
    </div>
  );
}
