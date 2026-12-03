import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Send,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { BK_ARENA_INFO, BK_ARENA_SPACES } from '@bk-arena/shared';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';
import { Footer } from '../components/Footer';

export function ExperiencesPage() {
  const navigate = useNavigate();
  const { setCameraStage } = useArenaStore();
  const { t } = useTranslation();
  useEffect(() => setCameraStage('HERO_AERIAL'), [setCameraStage]);

  return (
    <div className="relative z-20 min-h-screen pointer-events-auto bg-[#071426]/90 backdrop-blur-md flex flex-col justify-between">
      <div className="pt-24 pb-16 px-4 sm:px-8 max-w-[1440px] w-full mx-auto space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#E9B94B]">
              {t.info.expKicker}
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white mt-1">
              {t.info.expTitle}
            </h1>
            <p className="text-sm text-slate-300 mt-2 max-w-2xl">{t.info.expSub}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="px-5 py-3 rounded-full bg-[#1457A6] text-xs font-bold text-white flex items-center gap-2 shadow-glow"
          >
            {t.info.tour3d} <ArrowRight className="w-4 h-4 text-[#E9B94B]" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {BK_ARENA_SPACES.map((space) => {
            const loc = t.spaces[space.id];
            return (
              <div
                key={space.id}
                className="glass-panel rounded-3xl overflow-hidden flex flex-col justify-between hover:border-[#38BDF8]/50 transition"
              >
                <div>
                  <div className="relative h-48">
                    <img
                      src={space.imageUrl}
                      alt={loc?.name || space.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-transparent to-black/30" />
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-[#071426]/85 border border-white/15 text-[10px] font-bold text-[#E9B94B]">
                      {space.levelLabel}
                    </span>
                  </div>
                  <div className="p-5 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
                      {loc?.tagline || space.tagline}
                    </p>
                    <h2 className="text-xl font-extrabold text-white">
                      {loc?.name || space.name}
                    </h2>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {loc?.description || space.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-400">
                    {space.capacityLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/explore?space=${space.id}`)}
                    className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-[#1457A6] text-xs font-bold text-white transition"
                  >
                    {t.info.inspect3d}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <Footer />
    </div>
  );
}

export function AboutPage() {
  const { setCameraStage } = useArenaStore();
  const { t } = useTranslation();
  useEffect(() => setCameraStage('HERO_AERIAL'), [setCameraStage]);

  return (
    <div className="relative z-20 min-h-screen pointer-events-auto bg-[#071426]/90 backdrop-blur-md flex flex-col justify-between">
      <div className="pt-24 pb-16 px-4 sm:px-8 max-w-5xl w-full mx-auto space-y-8">
        <div className="glass-panel rounded-3xl overflow-hidden">
          <div className="relative h-72">
            <img
              src="/assets/venue/commons-exterior-day.jpg"
              alt="BK Arena Kigali Exterior"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-[#071426]/40 to-transparent" />
            <div className="absolute bottom-6 left-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[#E9B94B]">
                {t.info.aboutKicker}
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-white mt-1">
                {t.info.aboutTitle}
              </h1>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6 text-sm text-slate-300 leading-relaxed">
            <p>{t.home.spacesDesc}</p>
            <p>{t.home.imigongoDesc}</p>

            <div className="grid sm:grid-cols-3 gap-4 pt-2">
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <Sparkles className="w-4 h-4 text-[#E9B94B] mb-2" />
                <p className="text-xs font-bold text-white">{t.home.bowlConfigsTitle}</p>
                <p className="text-xs text-slate-400 mt-1">
                  10,000 Large Bowl · 5,516 Medium Bowl · 1,800 m² Small Bowl floor.
                </p>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <Building2 className="w-4 h-4 text-[#38BDF8] mb-2" />
                <p className="text-xs font-bold text-white">{t.footer.operatedBy}</p>
                <p className="text-xs text-slate-400 mt-1">{t.footer.partnerWith}</p>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <MapPin className="w-4 h-4 text-[#E9B94B] mb-2" />
                <p className="text-xs font-bold text-white">{BK_ARENA_INFO.positioning}</p>
                <p className="text-xs text-slate-400 mt-1">{BK_ARENA_INFO.location}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export function ContactPage() {
  const { contactContent, setCameraStage, pushToast } = useArenaStore();
  const { t } = useTranslation();
  useEffect(() => setCameraStage('HERO_AERIAL'), [setCameraStage]);

  const [sent, setSent] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('VIP Suites & Hospitality');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
    pushToast({
      type: 'success',
      title: t.info.inquiryDone,
      detail: `${name} → ${contactContent.email}`,
    });
  };

  return (
    <div className="relative z-20 min-h-screen pointer-events-auto bg-[#071426]/90 backdrop-blur-md flex flex-col justify-between">
      <div className="pt-24 pb-16 px-4 sm:px-8 max-w-5xl w-full mx-auto grid md:grid-cols-12 gap-6">
        <div className="md:col-span-5 glass-panel rounded-3xl p-6 space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#E9B94B]">
              {t.info.contactKicker}
            </p>
            <h1 className="text-3xl font-extrabold text-white mt-1">BK Arena Kigali</h1>
          </div>

          <div className="space-y-4 text-xs text-slate-300">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#E9B94B] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">{t.info.addressLabel}</p>
                <p>{contactContent.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">{t.info.phoneLabel}</p>
                <p>{contactContent.phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#E9B94B] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">{t.info.emailLabel}</p>
                <p>{contactContent.email}</p>
              </div>
            </div>
          </div>

          <img
            src="/assets/venue/plaza.jpg"
            alt="BK Arena Plaza"
            className="w-full h-44 object-cover rounded-2xl border border-white/10"
          />
        </div>

        <form onSubmit={handleSubmit} className="md:col-span-7 glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-white">{t.info.inquiryTitle}</h2>

          {sent ? (
            <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/50 p-6 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-sm font-bold text-white">{t.info.inquiryDone}</p>
              <p className="text-xs text-slate-300">
                {contactContent.email} · {contactContent.phone}
              </p>
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.checkout.fullName}
                  className="px-3.5 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.checkout.email}
                  className="px-3.5 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
                />
              </div>

              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
              >
                <option>VIP Suites &amp; Hospitality</option>
                <option>Event &amp; Arena Bowl Booking</option>
                <option>CIP Event Space / Banqueting</option>
                <option>Sponsorship &amp; LED Advertising</option>
                <option>Ticketing &amp; Accessibility Support</option>
              </select>

              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
              />

              <button
                type="submit"
                className="px-6 py-3 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-xs font-bold text-white inline-flex items-center gap-2 shadow-glow"
              >
                <Send className="w-3.5 h-3.5 text-[#E9B94B]" /> {t.info.sendInquiry}
              </button>
            </>
          )}
        </form>
      </div>
      <Footer />
    </div>
  );
}
