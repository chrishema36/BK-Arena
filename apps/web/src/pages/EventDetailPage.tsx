import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Layers, MapPin, Ticket, Info } from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import { api } from '../services/api';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';
import { Footer } from '../components/Footer';
import type { EventDto } from '../types';

export function EventDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { setActiveEvent, setArenaConfig, setCameraStage } = useArenaStore();
  const { t, locale } = useTranslation();
  const [event, setEvent] = useState<EventDto | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setCameraStage('HERO_AERIAL');
    if (!slug) return;
    api
      .getEventDetail(slug)
      .then((ev) => {
        setEvent(ev);
        setActiveEvent(ev);
        setArenaConfig(ev.venueConfiguration.layoutType);
      })
      .catch((e) => setError(e.message));
  }, [slug, setActiveEvent, setArenaConfig, setCameraStage]);

  if (error) {
    return (
      <div className="relative z-20 min-h-screen pointer-events-auto bg-[#071426]/90 pt-28 px-4 text-center">
        <p className="text-rose-400 font-semibold">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/events')}
          className="mt-4 px-5 py-2.5 rounded-full bg-[#1457A6] text-xs font-bold text-white"
        >
          Back to Events
        </button>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="relative z-20 min-h-screen pointer-events-auto bg-[#071426]/85 pt-28 px-4 flex justify-center">
        <div className="w-full max-w-4xl h-96 glass-panel rounded-3xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="relative z-20 min-h-screen pointer-events-auto bg-[#071426]/88 backdrop-blur-md flex flex-col justify-between">
      <div className="pt-24 pb-16 px-4 sm:px-8 max-w-5xl w-full mx-auto space-y-6">
        <button
          type="button"
          onClick={() => navigate('/events')}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> {t.events.backToEvents}
        </button>

        <div className="glass-panel rounded-3xl overflow-hidden">
          <div className="relative h-72 sm:h-96">
            <img
              src={event.bannerUrl || event.posterUrl}
              alt={event.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-[#071426]/40 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="flex flex-wrap gap-2 mb-2">
                  <span className="px-3 py-1 rounded-full bg-[#1457A6] text-[10px] font-bold uppercase text-white">
                    {event.category.name}
                  </span>
                  {event.isDemonstration && (
                    <span className="px-3 py-1 rounded-full bg-[#E9B94B] text-[#071426] text-[10px] font-extrabold uppercase">
                      {t.home.demoEventBadge}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-white">{event.title}</h1>
                <p className="text-sm text-slate-200 mt-1">{event.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/events/${event.slug}/seats`)}
                className="px-6 py-3.5 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-white text-sm font-bold flex items-center gap-2 shadow-glow shrink-0"
              >
                <Ticket className="w-4 h-4 text-[#E9B94B]" />
                {t.events.select3dSeats}
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8 grid md:grid-cols-12 gap-8">
            <div className="md:col-span-7 space-y-5">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-white/5 p-3.5 border border-white/10">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#E9B94B]" /> {t.events.dateLabel}
                  </span>
                  <strong className="block text-sm text-white mt-1">
                    {new Date(event.startsAt).toLocaleDateString(locale, {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </strong>
                </div>
                <div className="rounded-2xl bg-white/5 p-3.5 border border-white/10">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#38BDF8]" /> {t.events.doorsStartLabel}
                  </span>
                  <strong className="block text-sm text-white mt-1">
                    {new Date(event.doorsOpenAt).toLocaleTimeString(locale, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    ·{' '}
                    {new Date(event.startsAt).toLocaleTimeString(locale, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </strong>
                </div>
              </div>

              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#E9B94B]">
                  {t.events.configOverview}
                </h2>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">{event.description}</p>
              </div>

              <div className="rounded-2xl bg-[#102C54]/45 border border-[#38BDF8]/25 p-4 flex items-start gap-3">
                <Info className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300 space-y-1">
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#E9B94B]" />
                    {event.venueConfiguration.name}
                  </p>
                  <p>{event.venueConfiguration.geometryNote}</p>
                </div>
              </div>
            </div>

            <div className="md:col-span-5 space-y-4">
              <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#E9B94B]">
                  {t.events.ticketCategoriesTitle}
                </h3>
                <div className="space-y-2">
                  {event.ticketCategories.map((tc) => (
                    <div
                      key={tc.id}
                      className="flex items-center justify-between text-xs py-1.5 border-b border-white/5 last:border-0"
                    >
                      <div>
                        <span className="font-bold text-white">{tc.name}</span>
                        {tc.description && (
                          <p className="text-[11px] text-slate-400">{tc.description}</p>
                        )}
                      </div>
                      <span className="font-mono font-semibold text-[#93C5FD]">
                        ×{tc.priceMultiplier.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 block">
                      {t.events.startingFrom}
                    </span>
                    <span className="text-xl font-extrabold text-white">
                      {formatRWF(event.availability?.startingPriceRwf ?? 10000)}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-emerald-400">
                    {event.availability?.available ?? 0} {t.events.interactiveSeatsAvail}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/events/${event.slug}/seats`)}
                  className="w-full py-3 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-sm font-bold text-white flex items-center justify-center gap-2 shadow-glow"
                >
                  <MapPin className="w-4 h-4 text-[#E9B94B]" />
                  {t.events.openSeatMap}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
