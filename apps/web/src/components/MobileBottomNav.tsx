import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Compass, Calendar, Home, Ticket, QrCode } from 'lucide-react';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';

export function MobileBottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { activeEvent, events, setCameraStage } = useArenaStore();
  const { t } = useTranslation();

  // Hide bottom bar on interactive 3D Seat Selection so the 3D Seat Dock owns the viewport cleanly
  if (location.pathname.endsWith('/seats')) {
    return null;
  }

  const targetSlug = (activeEvent || events[0])?.slug || 'demo-kigali-hoops-championship-2027';

  const items = [
    { label: t.nav.home, to: '/', icon: Home, onClick: () => setCameraStage('HERO_AERIAL') },
    { label: t.nav.events, to: '/events', icon: Calendar },
    { label: t.nav.explore, to: '/explore', icon: Compass, onClick: () => setCameraStage('EXPLORE_BOWL') },
    { label: t.nav.myTickets, to: '/my-tickets', icon: QrCode },
  ];

  return (
    <nav className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 glass-panel border-t border-white/15 px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={item.onClick}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-semibold transition ${
                active ? 'text-[#E9B94B]' : 'text-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[64px]">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => navigate(`/events/${targetSlug}/seats`)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#1457A6] text-white text-[11px] font-bold whitespace-nowrap shadow-glow"
        >
          <Ticket className="w-3.5 h-3.5 text-[#E9B94B]" />
          <span>{t.hero.seatMapCta}</span>
        </button>
      </div>
    </nav>
  );
}
