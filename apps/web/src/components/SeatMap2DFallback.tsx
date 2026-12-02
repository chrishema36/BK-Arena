import { useState } from 'react';
import { Accessibility, Check, Eye } from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import type { SeatMapResponse, SeatNode, SeatingSectionNode } from '../types';
import { useArenaStore } from '../stores/useArenaStore';

interface SeatMap2DFallbackProps {
  seatMap: SeatMapResponse;
  onSelectSeat: (section: SeatingSectionNode, rowLabel: string, seat: SeatNode) => void;
}

export function SeatMap2DFallback({ seatMap, onSelectSeat }: SeatMap2DFallbackProps) {
  const { basket, filterTier, filterAreaSide, filterMaxPriceRwf, filterAccessibleOnly } =
    useArenaStore();
  const [focusedSectionId, setFocusedSectionId] = useState<string | null>(
    seatMap.sections[0]?.id ?? null
  );

  const basketIds = new Set(basket.map((b) => b.seatId));

  const visibleSections = seatMap.sections.filter(
    (s) =>
      (filterTier === 'ANY' || s.tier === filterTier) &&
      (filterAreaSide === 'ANY' || s.areaSide === filterAreaSide) &&
      (!filterAccessibleOnly || s.isAccessible) &&
      s.minPriceRwf <= filterMaxPriceRwf
  );

  const focusedSection =
    seatMap.sections.find((s) => s.id === focusedSectionId) ?? visibleSections[0] ?? null;

  return (
    <div className="relative z-20 pt-24 pb-24 px-4 max-w-6xl mx-auto">
      <div className="glass-panel rounded-3xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#E9B94B]">
              2D / Accessible Seat Map ({seatMap.event.layoutType})
            </span>
            <h2 className="text-xl font-bold text-white">{seatMap.event.title}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{seatMap.event.geometryNote}</p>
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> Available
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-blue-600 inline-block" /> Selected
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#E9B94B] inline-block" /> Reserved
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-slate-600 inline-block" /> Sold
            </span>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Section Selector Grid */}
          <div className="lg:col-span-5 space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {visibleSections.map((sec) => {
              const active = focusedSection?.id === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setFocusedSectionId(sec.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition flex items-center justify-between ${
                    active
                      ? 'bg-[#1457A6]/35 border-[#38BDF8] shadow-glow'
                      : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#071426] text-[10px] font-bold text-[#E9B94B]">
                        {sec.code}
                      </span>
                      <span className="text-sm font-bold text-white">{sec.name}</span>
                      {sec.isAccessible && <Accessibility className="w-3.5 h-3.5 text-cyan-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {sec.tier} · {sec.availableSeats} seats available
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-[#93C5FD]">{formatRWF(sec.minPriceRwf)}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Individual Row/Seat Matrix */}
          <div className="lg:col-span-7 rounded-2xl bg-[#071426]/80 border border-white/10 p-4 sm:p-5">
            {focusedSection ? (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-bold text-white">{focusedSection.name}</h3>
                    <p className="text-xs text-slate-400">{focusedSection.gateLabel}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white/5 text-[11px] text-[#E9B94B] font-semibold">
                    Court / Stage Direction ↓
                  </span>
                </div>

                <div className="space-y-2.5 overflow-x-auto pb-2">
                  {focusedSection.rows.map((row) => (
                    <div key={row.id} className="flex items-center gap-2">
                      <span className="w-7 text-xs font-mono font-bold text-slate-400 shrink-0">
                        {row.label}
                      </span>
                      <div className="flex gap-1.5">
                        {row.seats.map((seat) => {
                          const inBasket = basketIds.has(seat.id);
                          const avail = seat.status === 'AVAILABLE';
                          const colorCls = inBasket
                            ? 'bg-blue-600 border-blue-300 text-white'
                            : seat.status === 'SOLD' || seat.status === 'BLOCKED'
                            ? 'bg-slate-700 border-slate-600 text-slate-400 cursor-not-allowed'
                            : seat.status === 'RESERVED'
                            ? 'bg-amber-500/80 border-amber-300 text-[#071426] cursor-not-allowed'
                            : seat.isAccessible
                            ? 'bg-cyan-500/90 hover:bg-cyan-400 border-cyan-200 text-[#071426]'
                            : 'bg-emerald-500/90 hover:bg-emerald-400 border-emerald-200 text-[#071426]';
                          return (
                            <button
                              key={seat.id}
                              type="button"
                              disabled={!avail && !inBasket}
                              onClick={() => onSelectSeat(focusedSection, row.label, seat)}
                              title={`Row ${row.label} Seat ${seat.seatNumber} · ${formatRWF(seat.priceRwf)} (${seat.status})`}
                              className={`w-8 h-8 rounded-lg border text-[11px] font-bold flex items-center justify-center transition ${colorCls}`}
                            >
                              {inBasket ? <Check className="w-3.5 h-3.5" /> : seat.seatNumber}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-[11px] text-slate-400 mt-4 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-[#38BDF8]" />
                  Click any green seat to inspect its ticket options &amp; add to basket.
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-400 py-10 text-center">
                No sections match your current filters. Adjust filters to view available seats.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
