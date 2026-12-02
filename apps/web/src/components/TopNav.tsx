import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShoppingBag,
  Volume2,
  VolumeX,
  Ticket,
  ShieldCheck,
  Globe,
  Clock,
  Menu,
  X,
} from 'lucide-react';
import { useArenaStore } from '../stores/useArenaStore';
import { arenaAudio } from '../services/audio';
import { useTranslation } from '../utils/i18n';
import type { SupportedLocale } from '@bk-arena/shared';

function formatCountdown(targetIso?: string) {
  if (!targetIso) return 'LIVE DEMO';
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) return 'DOORS OPEN';
  const days = Math.floor(diff / 86400000);
  const hrs = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${days}d : ${String(hrs).padStart(2, '0')}h : ${String(mins).padStart(2, '0')}m`;
}

export function TopNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    soundEnabled,
    setSoundEnabled,
    locale,
    setLocale,
    events,
    activeEvent,
    basket,
    setBasketOpen,
    setCameraStage,
  } = useArenaStore();

  const featuredEvent = activeEvent || events[0];
  const [countdown, setCountdown] = useState(() => formatCountdown(featuredEvent?.startsAt));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setCountdown(formatCountdown(featuredEvent?.startsAt));
    const timer = setInterval(() => {
      setCountdown(formatCountdown(featuredEvent?.startsAt));
    }, 30000);
    return () => clearInterval(timer);
  }, [featuredEvent?.startsAt]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const { t } = useTranslation();

  const toggleSound = () => {
    if (soundEnabled) {
      arenaAudio.disable();
      setSoundEnabled(false);
    } else {
      arenaAudio.enable();
      arenaAudio.playChime(659.25);
      setSoundEnabled(true);
    }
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

  const handleBuyTicketsClick = () => {
    const targetSlug = featuredEvent?.slug || 'demo-kigali-hoops-championship-2027';
    navigate(`/events/${targetSlug}/seats`);
  };

  return (
    <header className="no-print fixed top-0 left-0 right-0 z-40 px-3 sm:px-6 pt-2.5 sm:pt-3 pointer-events-none">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 sm:gap-3 pointer-events-auto">
        {/* Left: Official BK Arena Logo + Next Fixture Countdown Pill */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            onClick={() => setCameraStage('HERO_AERIAL')}
            className="glass-pill rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center gap-2 hover:border-[#38BDF8]/50 transition shrink-0"
          >
            <img
              src="/assets/brand/bk-arena-logo-white.png"
              alt="BK Arena"
              className="h-6 sm:h-7 w-auto object-contain"
            />
          </Link>

          {featuredEvent && (
            <button
              type="button"
              onClick={() => navigate(`/events/${featuredEvent.slug}`)}
              className="hidden xl:flex flex-col text-left glass-pill rounded-xl px-3.5 py-1.5 hover:border-[#E9B94B]/50 transition"
            >
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#E9B94B] flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {t.nav.nextDemoEvent} · {countdown}
              </span>
              <span className="text-xs font-semibold text-white truncate max-w-[230px]">
                {featuredEvent.title.replace(' (Demonstration Event)', '')}
              </span>
            </button>
          )}
        </div>

        {/* Center: Primary Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1 glass-pill rounded-full px-2.5 py-1.5">
          {navLinks.map((link) => {
            const active =
              link.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => {
                  if (link.to === '/') setCameraStage('HERO_AERIAL');
                  if (link.to === '/explore') setCameraStage('EXPLORE_BOWL');
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide whitespace-nowrap transition ${
                  active
                    ? 'bg-[#1457A6] text-white shadow-glow'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Locale, Sound, Basket, Admin, Buy Tickets CTA, Mobile Drawer Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language Selector (EN / RW / FR) */}
          <div className="hidden sm:flex items-center glass-pill rounded-full px-2 py-1 text-[11px] font-bold">
            <Globe className="w-3.5 h-3.5 text-[#E9B94B] mr-1" />
            {(['en', 'rw', 'fr'] as SupportedLocale[]).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLocale(loc)}
                className={`px-1.5 py-0.5 rounded-full uppercase transition ${
                  locale === loc ? 'bg-[#1457A6] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={toggleSound}
            title={soundEnabled ? 'Mute Arena Sound' : 'Enable Arena Sound'}
            className="hidden sm:flex glass-pill w-9 h-9 rounded-full items-center justify-center text-white hover:border-[#38BDF8] transition"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#E9B94B]" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {/* Basket Trigger */}
          <button
            type="button"
            onClick={() => setBasketOpen(true)}
            className="relative glass-pill h-8 sm:h-9 px-2.5 sm:px-3 rounded-full flex items-center gap-1.5 text-xs font-semibold text-white whitespace-nowrap hover:border-[#38BDF8] transition"
          >
            <ShoppingBag className="w-4 h-4 text-[#38BDF8]" />
            <span className="hidden sm:inline">{t.nav.basket}</span>
            {basket.length > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#E9B94B] text-[#071426]">
                {basket.length}
              </span>
            )}
          </button>

          {/* Admin Portal Link (Desktop) */}
          <Link
            to="/admin"
            title="BK Arena Staff & Admin Portal"
            className="hidden md:flex glass-pill h-9 px-3 rounded-full items-center gap-1.5 text-xs font-semibold text-slate-200 whitespace-nowrap hover:text-white hover:border-[#E9B94B]/60 transition"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#E9B94B]" />
            <span>{t.nav.admin}</span>
          </Link>

          {/* Buy Tickets CTA */}
          <button
            type="button"
            onClick={handleBuyTicketsClick}
            className="h-8 sm:h-9 px-3 sm:px-4 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-white text-[11px] sm:text-xs font-bold tracking-wide whitespace-nowrap shrink-0 flex items-center gap-1.5 shadow-glow transition active:scale-95"
          >
            <Ticket className="w-3.5 h-3.5 text-[#E9B94B] shrink-0" />
            <span>{t.nav.buyTickets}</span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Open Navigation Menu"
            className="lg:hidden glass-pill w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-white hover:border-[#E9B94B]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="lg:hidden pointer-events-auto mt-2.5 max-w-[1440px] mx-auto glass-panel rounded-3xl p-4 shadow-2xl border-white/15 space-y-4"
          >
            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((link) => {
                const active =
                  link.to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => {
                      if (link.to === '/') setCameraStage('HERO_AERIAL');
                      if (link.to === '/explore') setCameraStage('EXPLORE_BOWL');
                      setMobileMenuOpen(false);
                    }}
                    className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                      active
                        ? 'bg-[#1457A6] text-white shadow-glow'
                        : 'bg-white/5 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}

              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-2xl text-xs font-bold bg-white/5 text-[#E9B94B] flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {t.nav.admin}
              </Link>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              {/* Mobile Language Selector */}
              <div className="flex items-center gap-1 bg-white/5 rounded-full px-2.5 py-1 text-[11px] font-bold">
                <Globe className="w-3.5 h-3.5 text-[#E9B94B] mr-1" />
                {(['en', 'rw', 'fr'] as SupportedLocale[]).map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLocale(loc)}
                    className={`px-2 py-0.5 rounded-full uppercase transition ${
                      locale === loc ? 'bg-[#1457A6] text-white' : 'text-slate-400'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>

              {/* Mobile Sound Toggle */}
              <button
                type="button"
                onClick={toggleSound}
                className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#E9B94B]" /> Sound On
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-slate-400" /> Sound Off
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
