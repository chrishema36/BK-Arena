import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  LayoutGrid,
  Search,
  MapPin,
  Clock,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Ticket,
} from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import { api } from '../services/api';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';
import { Footer } from '../components/Footer';
import type { EventCategoryDto, EventDto } from '../types';

export function EventsPage() {
  const navigate = useNavigate();
  const { setCameraStage, events: storeEvents, setEvents } = useArenaStore();
  const { t, locale } = useTranslation();

  const [categories, setCategories] = useState<EventCategoryDto[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'calendar'>('grid');
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setCameraStage('HERO_AERIAL');
    api.getCategories().then(setCategories).catch(() => {});
  }, [setCameraStage]);

  useEffect(() => {
    setLoading(true);
    api
      .getEvents({ category: selectedCategory, search })
      .then((res) => setEvents(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedCategory, search, setEvents]);

  const featured = useMemo(() => storeEvents.filter((e) => e.featured), [storeEvents]);
  const activeSlide: EventDto | undefined = featured[carouselIdx % Math.max(featured.length, 1)];

  const eventsByMonth = useMemo(() => {
    const groups = new Map<string, EventDto[]>();
    storeEvents.forEach((ev) => {
      const monthKey = new Date(ev.startsAt).toLocaleString(locale, {
        month: 'long',
        year: 'numeric',
      });
      const arr = groups.get(monthKey) ?? [];
      arr.push(ev);
      groups.set(monthKey, arr);
    });
    return Array.from(groups.entries());
  }, [storeEvents, locale]);

  return (
    <div className="relative z-20 min-h-screen pointer-events-auto bg-[#071426]/88 backdrop-blur-md flex flex-col justify-between">
      <div className="pt-24 pb-16 px-4 sm:px-8 max-w-[1440px] w-full mx-auto space-y-10">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#E9B94B]">
              {t.events.kicker}
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white mt-1">
              {t.events.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-2xl">
              {t.events.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 border transition ${
                viewMode === 'grid'
                  ? 'bg-[#1457A6] border-[#38BDF8] text-white'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> {t.events.gridBtn}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 border transition ${
                viewMode === 'calendar'
                  ? 'bg-[#1457A6] border-[#38BDF8] text-white'
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" /> {t.events.calendarBtn}
            </button>
          </div>
        </div>

        {/* Featured Event Carousel */}
        {activeSlide && (
          <div className="relative rounded-3xl overflow-hidden border border-white/15 bg-[#0B1B33] shadow-2xl grid lg:grid-cols-12">
            <div className="lg:col-span-7 relative h-64 lg:h-80">
              <img
                src={activeSlide.bannerUrl || activeSlide.posterUrl}
                alt={activeSlide.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#0B1B33]/40 to-[#0B1B33]" />
              <div className="absolute top-4 left-4 flex gap-2">
                <span className="px-3 py-1 rounded-full bg-[#E9B94B] text-[#071426] text-[10px] font-extrabold uppercase">
                  {t.events.featuredBadge}
                </span>
                <span className="px-3 py-1 rounded-full bg-[#071426]/80 border border-white/20 text-white text-[10px] font-bold uppercase">
                  {activeSlide.venueConfiguration.layoutType}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold text-[#38BDF8] uppercase tracking-wider">
                  {activeSlide.category.name}
                </p>
                <h2 className="text-2xl font-extrabold text-white mt-1 leading-tight">
                  {activeSlide.title}
                </h2>
                <p className="text-xs text-slate-300 mt-3 leading-relaxed">
                  {activeSlide.description}
                </p>
                <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#E9B94B]" />
                    {new Date(activeSlide.startsAt).toLocaleString(locale, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#38BDF8]" />
                    BK Arena, Kigali
                  </span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCarouselIdx((i) => (i - 1 + featured.length) % featured.length)
                    }
                    className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCarouselIdx((i) => (i + 1) % featured.length)}
                    className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-white"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/events/${activeSlide.slug}`)}
                    className="px-4 py-2.5 rounded-full border border-white/20 text-xs font-bold text-white hover:bg-white/10"
                  >
                    {t.home.detailsBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/events/${activeSlide.slug}/seats`)}
                    className="px-5 py-2.5 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-xs font-bold text-white flex items-center gap-1.5 shadow-glow"
                  >
                    <Ticket className="w-3.5 h-3.5 text-[#E9B94B]" />
                    {t.home.buyTicketsBtn}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Search & 8-Category Filter Bar */}
        <div className="glass-panel rounded-2xl p-4 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.events.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#071426]/80 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                selectedCategory === 'all'
                  ? 'bg-[#1457A6] text-white shadow-glow'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.events.allCategories}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                  selectedCategory === cat.slug
                    ? 'bg-[#1457A6] text-white shadow-glow'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Event Results */}
        {loading ? (
          <div className="grid md:grid-cols-3 gap-5">
            {[1, 2, 3].map((k) => (
              <div key={k} className="h-96 rounded-3xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : storeEvents.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center">
            <p className="text-lg font-bold text-white">{t.events.noEventsTitle}</p>
            <p className="text-xs text-slate-400 mt-1">{t.events.noEventsDesc}</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {storeEvents.map((ev) => (
              <div
                key={ev.id}
                className="glass-panel rounded-3xl overflow-hidden flex flex-col justify-between hover:border-[#38BDF8]/50 transition"
              >
                <div>
                  <div className="relative h-52 overflow-hidden">
                    <img
                      src={ev.posterUrl}
                      alt={ev.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-transparent to-black/35" />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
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

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span className="font-semibold text-[#93C5FD]">
                        {new Date(ev.startsAt).toLocaleDateString(locale, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                      <span>
                        {new Date(ev.startsAt).toLocaleTimeString(locale, {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-white leading-snug">{ev.title}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2">{ev.subtitle}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span>BK Arena · {ev.venueConfiguration.layoutType}</span>
                      <span className="text-emerald-400 font-semibold">
                        {ev.availability?.available ?? 0} {t.events.seatsOpen}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-white/10 flex items-center justify-between">
                  <div>
                    <span className="block text-[10px] uppercase text-slate-400">
                      {t.events.startingFrom}
                    </span>
                    <span className="text-sm font-extrabold text-[#E9B94B]">
                      {formatRWF(ev.availability?.startingPriceRwf ?? 10000)}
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
        ) : (
          <div className="space-y-6">
            {eventsByMonth.map(([month, items]) => (
              <div key={month} className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-extrabold text-[#E9B94B] border-b border-white/10 pb-2 capitalize">
                  {month}
                </h2>
                <div className="space-y-3">
                  {items.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-2xl bg-white/5 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-[#102C54] border border-white/15 flex flex-col items-center justify-center shrink-0">
                          <span className="text-[10px] uppercase font-bold text-[#E9B94B]">
                            {new Date(ev.startsAt).toLocaleString(locale, { month: 'short' })}
                          </span>
                          <span className="text-lg font-extrabold text-white">
                            {new Date(ev.startsAt).getDate()}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#38BDF8]">
                              {ev.category.name}
                            </span>
                            {ev.isDemonstration && (
                              <span className="px-2 py-0.5 rounded-full bg-[#E9B94B]/20 text-[#E9B94B] text-[10px] font-bold">
                                {t.home.demoEventBadge}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-white">{ev.title}</h3>
                          <p className="text-xs text-slate-400">
                            {formatRWF(ev.availability?.startingPriceRwf ?? 10000)} ·{' '}
                            {ev.availability?.available ?? 0} {t.events.seatsOpen}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => navigate(`/events/${ev.slug}`)}
                          className="px-4 py-2 rounded-full border border-white/15 text-xs font-semibold text-white"
                        >
                          {t.home.detailsBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/events/${ev.slug}/seats`)}
                          className="px-4 py-2 rounded-full bg-[#1457A6] text-xs font-bold text-white inline-flex items-center gap-1"
                        >
                          {t.home.buyTicketsBtn} <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
