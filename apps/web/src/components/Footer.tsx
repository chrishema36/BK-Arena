import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { BK_ARENA_INFO } from '@bk-arena/shared';
import { useTranslation } from '../utils/i18n';
import { ImigongoPatternBar } from './ImigongoMotif';

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="no-print relative z-20 bg-[#050D1A] border-t border-white/10 pb-20 lg:pb-0">
      <ImigongoPatternBar />
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 grid md:grid-cols-12 gap-8 text-xs text-slate-300">
        {/* Brand & Positioning */}
        <div className="md:col-span-5 space-y-4">
          <img
            src="/assets/brand/bk-arena-logo-white.png"
            alt="BK Arena Official Logo"
            className="h-9 w-auto object-contain"
          />
          <p className="text-slate-300 leading-relaxed max-w-md">{t.footer.tagline}</p>
          <div className="flex flex-wrap gap-3 pt-1">
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-[#E9B94B] font-semibold">
              {t.footer.operatedBy}
            </span>
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-[#93C5FD] font-semibold">
              {t.footer.partnerWith}
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="md:col-span-3 space-y-2.5">
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#E9B94B]">
            {t.footer.quickLinks}
          </h3>
          <ul className="space-y-2 text-slate-300">
            <li>
              <Link to="/events" className="hover:text-white transition">
                {t.nav.events}
              </Link>
            </li>
            <li>
              <Link to="/explore" className="hover:text-white transition">
                {t.nav.explore}
              </Link>
            </li>
            <li>
              <Link to="/experiences" className="hover:text-white transition">
                {t.nav.experiences}
              </Link>
            </li>
            <li>
              <Link to="/my-tickets" className="hover:text-white transition">
                {t.nav.myTickets}
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-white transition">
                {t.nav.about}
              </Link>
            </li>
            <li>
              <Link to="/admin" className="inline-flex items-center gap-1 text-[#93C5FD] hover:text-white transition">
                <ShieldCheck className="w-3.5 h-3.5" /> {t.nav.admin}
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact Info */}
        <div className="md:col-span-4 space-y-3">
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-[#E9B94B]">
            {t.footer.visitHeading}
          </h3>
          <div className="space-y-2.5">
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#E9B94B] shrink-0" />
              <span>{BK_ARENA_INFO.location} ({BK_ARENA_INFO.plusCode})</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#38BDF8] shrink-0" />
              <span>{BK_ARENA_INFO.phone}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#E9B94B] shrink-0" />
              <span>{BK_ARENA_INFO.email}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-4 sm:px-8 text-[11px] text-slate-400">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} BK Arena · Kigali, Rwanda.</span>
          <span className="text-center sm:text-right text-slate-400">
            {t.footer.demoNotice}
          </span>
        </div>
      </div>
    </footer>
  );
}
