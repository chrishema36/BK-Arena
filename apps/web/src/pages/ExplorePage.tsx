import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Compass,
  Layers,
  CheckCircle2,
  Ticket,
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { ArenaLayoutType, BK_ARENA_SPACES } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';

const LAYOUT_TYPES: ArenaLayoutType[] = [
  'BASKETBALL',
  'VOLLEYBALL',
  'CONCERT',
  'CONFERENCE',
  'EXHIBITION',
];

export function ExplorePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    arenaConfig,
    setArenaConfig,
    activeSpaceId,
    setActiveSpaceId,
    setCameraStage,
    playCourtAnimation,
    setPlayCourtAnimation,
    events,
  } = useArenaStore();
  const { t } = useTranslation();
  const [drawerCollapsed, setDrawerCollapsed] = useState(false);

  useEffect(() => {
    const requestedSpace = searchParams.get('space');
    if (requestedSpace && BK_ARENA_SPACES.some((s) => s.id === requestedSpace)) {
      setActiveSpaceId(requestedSpace);
      setCameraStage('EXPLORE_AREA');
    } else {
      setCameraStage('EXPLORE_BOWL');
    }
  }, [searchParams, setActiveSpaceId, setCameraStage]);

  const currentSpace =
    BK_ARENA_SPACES.find((s) => s.id === activeSpaceId) ?? BK_ARENA_SPACES[0];
  const localizedSpace = t.spaces[currentSpace.id];

  const matchingEvent =
    events.find((e) => e.venueConfiguration.layoutType === arenaConfig) ?? events[0];

  return (
    <div className="relative z-20 pointer-events-none min-h-screen flex flex-col justify-between pt-20 pb-24 lg:pb-6 px-4 sm:px-6 max-w-[1440px] mx-auto">
      {/* Top Bar: Sleek Arena Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
        <div className="glass-panel rounded-2xl p-1.5 flex flex-wrap items-center gap-1">
          <span className="px-2.5 text-[11px] font-bold uppercase tracking-wider text-[#E9B94B] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" /> {t.explore.arenaMode}:
          </span>
          {LAYOUT_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setArenaConfig(type);
                setCameraStage('EXPLORE_BOWL');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                arenaConfig === type
                  ? 'bg-[#1457A6] text-white shadow-glow'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              {t.explore.modes[type]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {arenaConfig === 'BASKETBALL' && (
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
              setActiveSpaceId('arena-bowl');
              setCameraStage('EXPLORE_BOWL');
            }}
            className="glass-pill px-3.5 py-2 rounded-full text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#38BDF8]" /> {t.explore.resetView}
          </button>
        </div>
      </div>

      {/* Slim Floating HUD leaving >75% of the 3D Arena Scene Unobstructed */}
      <div className="mt-auto flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        {/* Compact Left Facility Dock */}
        <div className="pointer-events-auto glass-panel rounded-2xl p-3 lg:w-64">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[11px] font-bold uppercase tracking-widest text-[#E9B94B] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" /> {t.explore.facilitiesHeading}
            </h2>
            <span className="text-[10px] text-slate-400 hidden sm:inline">{t.explore.dragHint}</span>
          </div>

          <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-y-auto lg:max-h-64 pb-1 lg:pb-0">
            {BK_ARENA_SPACES.map((space) => {
              const active = space.id === activeSpaceId;
              const loc = t.spaces[space.id];
              return (
                <button
                  key={space.id}
                  type="button"
                  onClick={() => {
                    setActiveSpaceId(space.id);
                    setCameraStage('EXPLORE_AREA');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-left text-[11px] font-semibold border whitespace-nowrap transition shrink-0 ${
                    active
                      ? 'bg-[#1457A6] border-[#38BDF8] text-white shadow-glow'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {loc?.name || space.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsible Slim Right Info Card */}
        <div className="pointer-events-auto flex items-end gap-2 self-end">
          <button
            type="button"
            onClick={() => setDrawerCollapsed(!drawerCollapsed)}
            className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0"
            title={drawerCollapsed ? 'Expand Info' : 'Minimize Info'}
          >
            {drawerCollapsed ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>

          {!drawerCollapsed && (
            <div className="glass-panel rounded-3xl overflow-hidden max-w-md w-full grid sm:grid-cols-12 shadow-2xl">
              <div className="sm:col-span-4 relative h-32 sm:h-auto">
                <img
                  src={currentSpace.imageUrl}
                  alt={localizedSpace?.name || currentSpace.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/80 via-transparent to-transparent" />
              </div>

              <div className="sm:col-span-8 p-4 space-y-2.5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
                    {localizedSpace?.tagline || currentSpace.tagline}
                  </p>
                  <h3 className="text-base font-extrabold text-white">
                    {localizedSpace?.name || currentSpace.name}
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-1 line-clamp-3 leading-relaxed">
                    {localizedSpace?.description || currentSpace.description}
                  </p>
                </div>

                <ul className="space-y-1">
                  {currentSpace.highlights.slice(0, 2).map((h) => (
                    <li key={h} className="text-[10px] text-slate-300 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-[#E9B94B] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <span className="text-[10px] font-semibold text-[#E9B94B]">
                    {currentSpace.levelLabel}
                  </span>
                  {matchingEvent && (
                    <button
                      type="button"
                      onClick={() => navigate(`/events/${matchingEvent.slug}/seats`)}
                      className="px-3.5 py-1.5 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-[11px] font-bold text-white flex items-center gap-1.5"
                    >
                      <Ticket className="w-3 h-3 text-[#E9B94B]" />
                      {t.explore.chooseSeatsFor}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
