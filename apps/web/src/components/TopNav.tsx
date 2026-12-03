import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShoppingBag,
  Volume2,
  VolumeX,
  Ticket,
  Globe,
  Menu,
  X,
  ChevronDown,
  Zap,
  LogIn,
} from 'lucide-react';
import { useArenaStore } from '../stores/useArenaStore';
import { arenaAudio } from '../services/audio';
import { useTranslation } from '../utils/i18n';
import type { SupportedLocale } from '@bk-arena/shared';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  EVENT_MANAGER: 'Events',
  TICKETING_MANAGER: 'Ticketing',
  FINANCE_MANAGER: 'Finance',
  VENUE_MANAGER: 'Venue',
  SECURITY_STAFF: 'Security',
  GUEST: 'Guest',
};

const LOCALE_LABELS: Record<SupportedLocale, string> = {
  en: 'EN · English',
  rw: 'RW · Kinyarwanda',
  fr: 'FR · Français',
};

function formatCountdown(targetIso?: string) {
  if (!targetIso) return null;
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) return 'DOORS OPEN';
  const days = Math.floor(diff / 86400000);
  const hrs = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (days > 0) return `${days}d ${String(hrs).padStart(2, '0')}h`;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
}

function LangDropdown({ locale, setLocale }: { locale: SupportedLocale; setLocale: (l: SupportedLocale) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 glass-pill h-8 px-2.5 rounded-full text-[11px] font-bold text-white hover:border-[#38BDF8]/50 transition"
      >
        <Globe className="w-3.5 h-3.5 text-[#E9B94B]" />
        <span className="uppercase">{locale}</span>
        <ChevronDown className={`w-3 h-3 text-white/50 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 top-full mt-2 w-44 rounded-2xl overflow-hidden shadow-2xl z-50"
            style={{ background: 'rgba(5,10,20,0.97)', border: '1px solid rgba(255,255,255,0.1)' }}
          >
            {(['en', 'rw', 'fr'] as SupportedLocale[]).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => { setLocale(loc); setOpen(false); }}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold transition ${
                  locale === loc
                    ? 'text-[#E9B94B] bg-white/8'
                    : 'text-slate-300 hover:text-white hover:bg-white/6'
                }`}
              >
                <span>{LOCALE_LABELS[loc]}</span>
                {locale === loc && <span className="w-1.5 h-1.5 rounded-full bg-[#E9B94B]" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function TopNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    soundEnabled, setSoundEnabled,
    locale, setLocale,
    events, activeEvent,
    basket, setBasketOpen,
    setCameraStage,
    currentUser,
  } = useArenaStore();

  const featuredEvent = activeEvent || events[0];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t } = useTranslation();

  const isSeatPage = location.pathname.includes('/seats');

  useEffect(() => { setMobileMenuOpen(false); }, [location.pathname]);

  const toggleSound = () => {
    if (soundEnabled) { arenaAudio.disable(); setSoundEnabled(false); }
    else { arenaAudio.enable(); arenaAudio.playChime(659.25); setSoundEnabled(true); }
  };

  const navLinks = [
    { label: t.nav.home, to: '/' },
    { label: t.nav.events, to: '/events' },
    { label: t.nav.explore, to: '/explore' },
    { label: t.nav.experiences, to: '/experiences' },
    { label: t.nav.about, to: '/about' },
    { label: t.nav.contact, to: '/contact' },
    { label: t.nav.myTickets, to: '/my-tickets' },
  ];

  const handleBuyTickets = () => {
    navigate(`/events/${featuredEvent?.slug || 'demo-kigali-hoops-championship-2027'}/seats`);
  };

  // On the seat-selection page the nav is slimmer — fewer items visible to avoid crowding the 3D view
  const visibleNavLinks = isSeatPage
    ? navLinks.filter((l) => ['/', '/events', '/my-tickets'].includes(l.to))
    : navLinks;

  return (
    <header className="no-print fixed top-0 left-0 right-0 z-40 pointer-events-none">
      {/* ── Main bar ── */}
      <div className="px-3 sm:px-5 pt-2 sm:pt-2.5 max-w-[1600px] mx-auto">
        <div
          className="pointer-events-auto flex items-center justify-between gap-2 rounded-2xl px-3 py-1.5 sm:px-4 sm:py-2"
          style={{ background: 'rgba(5,10,20,0.82)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(20px)' }}
        >
          {/* ── LEFT: Logo + event badge ── */}
          <div className="flex items-center gap-2 min-w-0">
            <Link
              to="/"
              onClick={() => setCameraStage('HERO_AERIAL')}
              className="flex items-center gap-2 shrink-0 group"
            >
              <img
                src="/assets/brand/bk-arena-logo-white.png"
                alt="BK Arena"
                className="h-6 sm:h-7 w-auto object-contain"
              />
            </Link>

  
          </div>

          {/* ── CENTER: Nav links ── */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {visibleNavLinks.map((link) => {
              const active = link.to === '/' ? location.pathname === '/' : location.pathname.startsWith(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => {
                    if (link.to === '/') setCameraStage('HERO_AERIAL');
                    if (link.to === '/explore') setCameraStage('EXPLORE_BOWL');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold tracking-wide whitespace-nowrap transition ${
                    active ? 'bg-[#1457A6]/70 text-white' : 'text-slate-300 hover:text-white hover:bg-white/8'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* ── RIGHT: Controls ── */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Language dropdown */}
            <div className="hidden sm:block">
              <LangDropdown locale={locale} setLocale={setLocale} />
            </div>

            {/* Sound toggle */}
            <button
              type="button"
              onClick={toggleSound}
              title={soundEnabled ? 'Mute sound' : 'Enable sound'}
              className="hidden sm:flex glass-pill w-8 h-8 rounded-full items-center justify-center transition hover:border-[#38BDF8]/50"
            >
              {soundEnabled
                ? <Volume2 className="w-3.5 h-3.5 text-[#E9B94B]" />
                : <VolumeX className="w-3.5 h-3.5 text-slate-500" />
              }
            </button>

            {/* Basket */}
            <button
              type="button"
              onClick={() => setBasketOpen(true)}
              className="relative flex items-center gap-1.5 glass-pill h-8 px-2.5 rounded-full text-[11px] font-semibold text-white hover:border-[#38BDF8]/50 transition"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span className="hidden sm:inline">Basket</span>
              {basket.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E9B94B] text-[#071426] text-[9px] font-extrabold flex items-center justify-center">
                  {basket.length}
                </span>
              )}
            </button>

            {/* Admin — only when logged in */}
            {currentUser ? (
              <Link
                to="/admin"
                className="hidden md:flex items-center gap-1.5 h-8 px-2.5 rounded-xl text-[11px] font-bold transition"
                style={{ background: 'rgba(233,185,75,0.12)', border: '1px solid rgba(233,185,75,0.25)', color: '#E9B94B' }}
              >
                <Zap className="w-3 h-3" />
                <span>{ROLE_LABELS[currentUser.role] || 'Admin'}</span>
              </Link>
            ) : (
              <Link
                to="/admin"
                title="Staff login"
                className="hidden md:flex items-center gap-1 h-8 px-2.5 rounded-xl text-[11px] font-semibold text-slate-400 hover:text-white transition"
                style={{ border: '1px solid rgba(255,255,255,0.07)' }}
              >
                <LogIn className="w-3.5 h-3.5" />
              </Link>
            )}

            {/* Buy Tickets CTA */}
            <button
              type="button"
              onClick={handleBuyTickets}
              className="flex items-center gap-1.5 h-8 px-3 sm:px-4 rounded-xl bg-[#1457A6] hover:bg-[#1968C4] text-white text-[11px] font-bold tracking-wide whitespace-nowrap transition active:scale-95 shadow-glow"
            >
              <Ticket className="w-3.5 h-3.5 text-[#E9B94B] shrink-0" />
              <span className="hidden sm:inline">{t.nav.buyTickets}</span>
            </button>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Menu"
              className="lg:hidden glass-pill w-8 h-8 rounded-full flex items-center justify-center text-white hover:border-[#E9B94B]/50 transition"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile drawer ── */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.16 }}
            className="lg:hidden pointer-events-auto mx-3 mt-1.5 rounded-2xl p-4 shadow-2xl space-y-3"
            style={{ background: 'rgba(5,10,20,0.96)', border: '1px solid rgba(255,255,255,0.1)' }}
          >
            <div className="grid grid-cols-2 gap-1.5">
              {navLinks.map((link) => {
                const active = link.to === '/' ? location.pathname === '/' : location.pathname.startsWith(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => {
                      if (link.to === '/') setCameraStage('HERO_AERIAL');
                      if (link.to === '/explore') setCameraStage('EXPLORE_BOWL');
                      setMobileMenuOpen(false);
                    }}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold transition text-center ${
                      active ? 'bg-[#1457A6] text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/8 gap-2">
              {/* Mobile locale */}
              <div className="flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold" style={{ background: 'rgba(255,255,255,0.05)' }}>
                <Globe className="w-3.5 h-3.5 text-[#E9B94B]" />
                {(['en', 'rw', 'fr'] as SupportedLocale[]).map((loc) => (
                  <button key={loc} type="button" onClick={() => setLocale(loc)}
                    className={`px-2 py-0.5 rounded-lg uppercase transition ${locale === loc ? 'bg-[#1457A6] text-white' : 'text-slate-400 hover:text-white'}`}>
                    {loc}
                  </button>
                ))}
              </div>

              {/* Mobile sound */}
              <button type="button" onClick={toggleSound}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                {soundEnabled
                  ? <><Volume2 className="w-3.5 h-3.5 text-[#E9B94B]" /> On</>
                  : <><VolumeX className="w-3.5 h-3.5 text-slate-400" /> Off</>
                }
              </button>

              {/* Mobile admin */}
              {currentUser ? (
                <Link to="/admin" onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold"
                  style={{ background: 'rgba(233,185,75,0.12)', border: '1px solid rgba(233,185,75,0.2)', color: '#E9B94B' }}>
                  <Zap className="w-3.5 h-3.5" />
                  {ROLE_LABELS[currentUser.role] || 'Admin'}
                </Link>
              ) : (
                <Link to="/admin" onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-400"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <LogIn className="w-3.5 h-3.5" /> Admin
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
