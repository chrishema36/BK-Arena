import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Compass,
  MapPin,
  Sparkles,
  Ticket,
  ChevronDown,
  Building2,
  Layers,
} from 'lucide-react';
import { BK_ARENA_SPACES, formatRWF } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';
import { ImigongoChevron, ImigongoDiamond, ImigongoSpiral } from '../components/ImigongoMotif';
import { Footer } from '../components/Footer';

export function HomePage() {
  const navigate = useNavigate();
  const { events, heroContent, setCameraStage, setArenaConfig } = useArenaStore();
  const { t, locale } = useTranslation();

  useEffect(() => {
    setCameraStage('HERO_AERIAL');
    setArenaConfig('BASKETBALL');
  }, [setCameraStage, setArenaConfig]);

  const featuredEvents = events.slice(0, 3);
  const displayHeadline = locale === 'en' ? heroContent.headline : t.hero.headline;
  const displaySub = locale === 'en' ? heroContent.subheadline : t.hero.subheadline;
  const displayPrimary = locale === 'en' ? heroContent.primaryCta : t.hero.primaryCta;
  const displaySecondary = locale === 'en' ? heroContent.secondaryCta : t.hero.secondaryCta;

  const scrollToDetails = () => {
    document.getElementById('arena-highlights')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative z-10 pointer-events-none">
      {/* FULL-SCREEN CINEMATIC HERO OVER 3D NIGHTTIME BK ARENA */}
      <section className="min-h-[100dvh] flex flex-col justify-end pb-20 sm:pb-24 lg:pb-14 pt-24 px-4 sm:px-8 max-w-[1440px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            className="max-w-2xl pointer-events-auto"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-pill text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-[#E9B94B] mb-3.5 sm:mb-5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.hero.positioning}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.02] whitespace-pre-line drop-shadow-2xl">
              {displayHeadline}
            </h1>

            <p className="mt-3 sm:mt-4 text-xs sm:text-base lg:text-lg text-slate-200 max-w-xl leading-relaxed">
              {displaySub}
            </p>

            <div className="mt-5 sm:mt-7 flex flex-wrap items-center gap-2.5 sm:gap-3.5">
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="px-4 sm:px-6 py-3 sm:py-3.5 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-white text-[11px] sm:text-sm font-bold tracking-wider uppercase flex items-center gap-2 shadow-glow transition active:scale-95"
              >
                <Compass className="w-4 h-4 text-[#E9B94B]" />
                {displayPrimary}
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = events[0]?.slug || 'demo-kigali-hoops-championship-2027';
                  navigate(`/events/${target}/seats`);
                }}
                className="px-4 sm:px-5 py-3 sm:py-3.5 rounded-full border border-[#E9B94B]/70 bg-[#071426]/85 backdrop-blur-md hover:bg-[#102C54] text-[#E9B94B] text-[11px] sm:text-sm font-bold tracking-wider uppercase flex items-center gap-2 shadow-lg transition"
              >
                <Ticket className="w-4 h-4" />
                {t.hero.seatMapCta}
              </button>

              <button
                type="button"
                onClick={() => navigate('/events')}
                className="px-4 sm:px-6 py-3 sm:py-3.5 rounded-full glass-pill hover:bg-white/15 text-white text-[11px] sm:text-sm font-bold tracking-wider uppercase flex items-center gap-2 transition active:scale-95"
              >
                {displaySecondary}
                <ArrowRight className="w-4 h-4 text-[#E9B94B]" />
              </button>
            </div>
          </motion.div>

          {/* Right Animated Scroll / Explore Indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="pointer-events-auto flex lg:flex-col items-center lg:items-end gap-4"
          >
            <button
              type="button"
              onClick={scrollToDetails}
              className="glass-pill rounded-full px-4 py-2 flex items-center gap-2 text-[10px] sm:text-[11px] font-bold tracking-[0.2em] uppercase text-slate-200 hover:border-[#E9B94B]/60 transition"
            >
              <span>{t.hero.scrollPrompt}</span>
              <ChevronDown className="w-4 h-4 text-[#E9B94B] animate-bounce" />
            </button>
          </motion.div>
        </div>
      </section>

      {/* ARCHITECTURAL STATS, IMIGONGO HERITAGE & UPCOMING DEMO EVENTS */}
      <section
        id="arena-highlights"
        className="pointer-events-auto bg-gradient-to-b from-transparent via-[#050A14]/95 to-[#050A14] pt-12 sm:pt-16 pb-16 px-4 sm:px-8"
      >
        <div className="max-w-[1440px] mx-auto space-y-12 sm:space-y-16">
          {/* Verified Architectural Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: t.home.statLargeLabel, value: '10,000', sub: t.home.statLargeSub, Icon: ImigongoSpiral },
              { label: t.home.statMediumLabel, value: '5,516', sub: t.home.statMediumSub, Icon: ImigongoDiamond },
              { label: t.home.statFloorLabel, value: '1,800 m²', sub: t.home.statFloorSub, Icon: ImigongoChevron },
              { label: t.home.statFootprintLabel, value: '28,620 m²', sub: t.home.statFootprintSub, Icon: ImigongoSpiral },
            ].map((stat) => {
              const Motif = stat.Icon;
              return (
                <div key={stat.label} className="glass-panel rounded-2xl p-4 sm:p-5 relative overflow-hidden">
                  <Motif className="w-12 h-12 sm:w-16 sm:h-16 text-[#E9B94B]/10 absolute -right-2 -bottom-2" />
                  <p className="text-[10px] sm:text-[11px] uppercase tracking-widest text-[#E9B94B] font-bold">
                    {stat.label}
                  </p>
                  <p className="text-xl sm:text-3xl font-extrabold text-white mt-1.5">
                    {stat.value}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-400 mt-1">{stat.sub}</p>
                </div>
              );
            })}
          </div>

          {/* Imigongo Heritage + Bowl Scale Bento */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 glass-panel rounded-3xl overflow-hidden grid sm:grid-cols-12">
              <div className="sm:col-span-6 relative h-52 sm:h-auto">
                <img
                  src="/assets/venue/exterior-aerial.jpg"
                  alt="BK Arena Kigali Imigongo Facade"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/80 via-transparent to-transparent" />
              </div>
              <div className="sm:col-span-6 p-5 sm:p-6 flex flex-col justify-center space-y-3">
                <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#E9B94B]">
                  <ImigongoSpiral className="w-4 h-4" />
                  {t.home.imigongoTag}
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white">{t.home.imigongoTitle}</h2>
                <p className="text-xs text-slate-300 leading-relaxed">{t.home.imigongoDesc}</p>
              </div>
            </div>

            <div className="lg:col-span-5 glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
              <div>
                <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#38BDF8]">
                  <Layers className="w-4 h-4" />
                  {t.home.bowlConfigsTag}
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                  {t.home.bowlConfigsTitle}
                </h2>
              </div>
              <div className="space-y-2.5 text-xs">
                {[
                  { title: 'Large Bowl', cap: '10,000 Seated', mode: 'BASKETBALL' as const },
                  { title: 'Medium Bowl', cap: '5,516 Seated', mode: 'CONFERENCE' as const },
                  { title: 'Small Bowl / Floor', cap: '1,800 m² Floor', mode: 'CONCERT' as const },
                ].map((cfg) => (
                  <button
                    key={cfg.title}
                    type="button"
                    onClick={() => {
                      setArenaConfig(cfg.mode);
                      navigate('/explore');
                    }}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-white/5 hover:bg-[#1457A6]/35 border border-white/10 transition"
                  >
                    <span className="font-bold text-white">{cfg.title}</span>
                    <span className="text-[#E9B94B] font-bold">{cfg.cap}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Demonstration Events Strip */}
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#E9B94B] flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  {t.home.smartTicketingTag}
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                  {t.home.upcomingTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/events')}
                className="text-xs font-bold uppercase tracking-wider text-[#93C5FD] hover:text-white flex items-center gap-1.5"
              >
                {t.home.viewAllEvents} <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="glass-panel rounded-3xl overflow-hidden flex flex-col justify-between group hover:border-[#38BDF8]/50 transition"
                >
                  <div>
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={ev.posterUrl}
                        alt={ev.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-transparent to-black/40" />
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-[#1457A6] text-[10px] font-bold uppercase text-white">
                          {ev.category.name}
                        </span>
                        {ev.isDemonstration && (
                          <span className="px-2.5 py-1 rounded-full bg-[#E9B94B] text-[#071426] text-[10px] font-extrabold uppercase">
                            {t.home.demoEventBadge}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="flex items-center gap-2 text-xs text-[#93C5FD] font-semibold">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(ev.startsAt).toLocaleDateString(locale, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}{' '}
                        · {ev.venueConfiguration.layoutType}
                      </div>
                      <h3 className="text-lg font-bold text-white mt-1.5 line-clamp-2">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-slate-400 mt-2 line-clamp-2">{ev.subtitle}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <div>
                      <span className="block text-[10px] uppercase text-slate-400">
                        {t.home.fromLabel}
                      </span>
                      <span className="text-sm font-extrabold text-[#E9B94B]">
                        {formatRWF(ev.availability?.startingPriceRwf || 10000)}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/events/${ev.slug}`)}
                        className="px-3.5 py-2 rounded-full border border-white/15 text-xs font-semibold text-white hover:bg-white/10"
                      >
                        {t.home.detailsBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/events/${ev.slug}/seats`)}
                        className="px-4 py-2 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-xs font-bold text-white"
                      >
                        {t.home.buyTicketsBtn}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Authentic BK Arena Spaces Highlight */}
          <div className="glass-panel rounded-3xl p-5 sm:p-8 flex flex-col lg:flex-row items-center gap-6 sm:gap-8">
            <div className="lg:w-1/2 space-y-4">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#E9B94B]">
                <Building2 className="w-4 h-4" /> {t.home.archTag}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                {t.home.spacesTitle}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">{t.home.spacesDesc}</p>
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="px-6 py-3 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-xs font-bold uppercase tracking-wider text-white inline-flex items-center gap-2 shadow-glow"
              >
                {t.home.launchExplorer} <ArrowRight className="w-4 h-4 text-[#E9B94B]" />
              </button>
            </div>
            <div className="lg:w-1/2 grid grid-cols-2 gap-3 w-full">
              {BK_ARENA_SPACES.slice(0, 4).map((sp) => {
                const localized = t.spaces[sp.id];
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => navigate(`/explore?space=${sp.id}`)}
                    className="group relative rounded-2xl overflow-hidden h-32 sm:h-36 border border-white/10 text-left"
                  >
                    <img
                      src={sp.imageUrl}
                      alt={localized?.name || sp.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-[#071426]/40 to-transparent p-3 flex flex-col justify-end">
                      <span className="text-xs font-bold text-white">
                        {localized?.name || sp.name}
                      </span>
                      <span className="text-[10px] text-[#E9B94B] truncate">{sp.levelLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="pointer-events-auto">
        <Footer />
      </div>
    </div>
  );
}
