import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarPlus,
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Grid,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Percent,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { formatRWF } from '@bk-arena/shared';
import { api, getAuthToken, setAuthToken } from '../services/api';
import { useArenaStore } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';

type AdminTab =
  | 'overview'
  | 'events'
  | 'tickets'
  | 'gate'
  | 'seating'
  | 'sponsors'
  | 'promotions'
  | 'content'
  | 'staff'
  | 'analytics';

const ROLE_ALLOWED_TABS: Record<string, AdminTab[]> = {
  SUPER_ADMIN: [
    'overview',
    'events',
    'tickets',
    'gate',
    'seating',
    'sponsors',
    'promotions',
    'content',
    'staff',
    'analytics',
  ],
  EVENT_MANAGER: ['overview', 'events', 'promotions', 'analytics'],
  TICKETING_MANAGER: ['overview', 'tickets', 'gate', 'seating', 'promotions', 'analytics'],
  FINANCE_MANAGER: ['overview', 'tickets', 'promotions', 'analytics'],
  VENUE_MANAGER: ['overview', 'seating', 'sponsors', 'content'],
  GATE_STAFF: ['gate', 'tickets'],
};

const DEMO_STAFF = [
  { label: 'Super Admin', email: 'superadmin@bkarena.rw', pass: 'BKArena!2026', scope: 'Full System Control' },
  { label: 'Event Manager', email: 'events@bkarena.rw', pass: 'Events!2026', scope: 'Events & Promos' },
  { label: 'Ticketing Mgr', email: 'ticketing@bkarena.rw', pass: 'Tickets!2026', scope: 'Bookings, Tickets & Gate' },
  { label: 'Finance Mgr', email: 'finance@bkarena.rw', pass: 'Finance!2026', scope: 'Revenue, Refunds & Reports' },
  { label: 'Venue Mgr', email: 'venue@bkarena.rw', pass: 'Venue!2026', scope: 'Seating, LED & CMS' },
  { label: 'Gate Staff', email: 'gate@bkarena.rw', pass: 'Gate!2026', scope: 'QR Entry Scanning' },
];

export function AdminPage() {
  const { setCameraStage, pushToast, setSponsors, setSiteContent, setCurrentUser } = useArenaStore();
  const { t } = useTranslation();

  const [user, setUser] = useState<any | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<any | null>(null);
  const [adminEvents, setAdminEvents] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [configs, setConfigs] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [adminTickets, setAdminTickets] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [sponsors, setLocalSponsors] = useState<any[]>([]);
  const [promotions, setPromotions] = useState<any[]>([]);
  const [contentRows, setContentRows] = useState<any[]>([]);
  const [rbacData, setRbacData] = useState<{ roles: any[]; users: any[] } | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  const [bookingSearch, setBookingSearch] = useState('');
  const [ticketsViewMode, setTicketsViewMode] = useState<'bookings' | 'tickets'>('bookings');

  // Create Event State
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCatId, setNewCatId] = useState('');
  const [newConfigId, setNewConfigId] = useState('');
  const [newPoster, setNewPoster] = useState('/assets/venue/arena-bowl.jpg');
  const [newStartsAt, setNewStartsAt] = useState('2027-06-15T19:00');
  const [editingEvent, setEditingEvent] = useState<any | null>(null);

  // Gate Scanner State
  const [scanInput, setScanInput] = useState('');
  const [scanResult, setScanResult] = useState<any | null>(null);

  // Seating State
  const [selectedConfigIdx, setSelectedConfigIdx] = useState(0);
  const [selectedSectionForSeats, setSelectedSectionForSeats] = useState<any | null>(null);
  const [editingSection, setEditingSection] = useState<any | null>(null);
  const [secCode, setSecCode] = useState('');
  const [secName, setSecName] = useState('');
  const [secTier, setSecTier] = useState('LOWER');
  const [secSide, setSecSide] = useState('NORTH');
  const [secGate, setSecGate] = useState('Gate A · New Portal');
  const [secPrice, setSecPrice] = useState(20000);
  const [secRows, setSecRows] = useState(3);
  const [secCols, setSecCols] = useState(8);

  // Sponsor State
  const [spName, setSpName] = useState('');
  const [spCategory, setSpCategory] = useState('Partner Slot (Demo)');
  const [spLed, setSpLed] = useState('');
  const [spPlacement, setSpPlacement] = useState('COURTSIDE_LED');
  const [editingSponsor, setEditingSponsor] = useState<any | null>(null);

  // Promotion State
  const [promoCode, setPromoCode] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(10);
  const [promoMax, setPromoMax] = useState(300);

  // Staff User State (SUPER_ADMIN)
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPass, setStaffPass] = useState('');
  const [staffRole, setStaffRole] = useState('EVENT_MANAGER');

  const allowedTabs = useMemo<AdminTab[]>(
    () => (user ? ROLE_ALLOWED_TABS[user.role] || ['overview'] : []),
    [user]
  );

  const can = useCallback(
    (perm: string) => {
      if (!user) return false;
      if (user.role === 'SUPER_ADMIN') return true;
      return (user.permissions || []).includes('*') || (user.permissions || []).includes(perm);
    },
    [user]
  );

  useEffect(() => {
    setCameraStage('HERO_AERIAL');
    if (getAuthToken()) {
      api
        .me()
        .then((u) => {
          if (u.role === 'GUEST') {
            setAuthToken(null);
          } else {
            setUser(u);
            setCurrentUser(u);
            const firstAllowed = ROLE_ALLOWED_TABS[u.role]?.[0] || 'overview';
            setTab(firstAllowed);
          }
        })
        .catch(() => { setAuthToken(null); setCurrentUser(null); });
    }
  }, [setCameraStage]);

  const loadTabData = useCallback(async () => {
    if (!user) return;
    try {
      const [cats, cfgs] = await Promise.all([api.getCategories(), api.getSeatingConfigurations()]);
      setCategories(cats);
      setConfigs(cfgs);
      if (!newCatId && cats[0]) setNewCatId(cats[0].id);
      if (!newConfigId && cfgs[0]) setNewConfigId(cfgs[0].id);

      if (tab === 'overview' || tab === 'analytics') {
        api.getAdminOverview().then(setOverview).catch(() => {});
        if (can('audit:read') || user.role === 'FINANCE_MANAGER' || user.role === 'TICKETING_MANAGER') {
          api.getAdminAuditLogs().then(setAuditLogs).catch(() => {});
        }
      }
      if (tab === 'events') {
        api.getAdminEvents().then(setAdminEvents).catch(() => {});
      }
      if (tab === 'tickets') {
        if (user.role !== 'GATE_STAFF') {
          api.getAdminBookings(bookingSearch).then(setBookings).catch(() => {});
          if (user.role === 'TICKETING_MANAGER' || user.role === 'SUPER_ADMIN') {
            api.getAdminReservations().then(setReservations).catch(() => {});
          }
        }
        api.getAdminTickets(bookingSearch).then(setAdminTickets).catch(() => {});
      }
      if (tab === 'sponsors') {
        api.getAdminSponsors().then(setLocalSponsors).catch(() => {});
      }
      if (tab === 'promotions') {
        api.getAdminPromotions().then(setPromotions).catch(() => {});
      }
      if (tab === 'content') {
        api.getAdminContent().then(setContentRows).catch(() => {});
      }
      if (tab === 'staff' && user.role === 'SUPER_ADMIN') {
        api.getAdminRbac().then(setRbacData).catch(() => {});
      }
    } catch {
      // handled per request
    }
  }, [user, tab, bookingSearch, newCatId, newConfigId, can]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const performLogin = async (em: string, pw: string) => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await api.login(em, pw);
      if (res.user.role === 'GUEST') {
        setAuthError('Staff or administrative role required for /admin.');
        return;
      }
      setAuthToken(res.accessToken);
      setUser(res.user);
      setCurrentUser(res.user);
      const firstAllowed = ROLE_ALLOWED_TABS[res.user.role]?.[0] || 'overview';
      setTab(firstAllowed);
      pushToast({ type: 'success', title: `Signed in: ${res.user.roleName}` });
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    performLogin(email, password);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setCurrentUser(null);
    setOverview(null);
  };

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const start = new Date(newStartsAt);
      const doors = new Date(start.getTime() - 90 * 60000);
      const end = new Date(start.getTime() + 180 * 60000);
      await api.createEvent({
        title: `${newTitle} (Demonstration Event)`,
        subtitle: newSubtitle || 'BK Arena Configurable Event',
        description: newDesc || 'Created via BK Arena Administration Portal.',
        startsAt: start.toISOString(),
        doorsOpenAt: doors.toISOString(),
        endsAt: end.toISOString(),
        posterUrl: newPoster,
        categoryId: newCatId,
        venueConfigurationId: newConfigId,
        status: 'PUBLISHED',
        isDemonstration: true,
      });
      setNewTitle('');
      setNewSubtitle('');
      setNewDesc('');
      pushToast({ type: 'success', title: 'Event created & inventory generated' });
      loadTabData();
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Failed to create event', detail: err.message });
    }
  };

  const handleSaveEditedEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    try {
      await api.updateEvent(editingEvent.id, {
        title: editingEvent.title,
        subtitle: editingEvent.subtitle,
        description: editingEvent.description,
        posterUrl: editingEvent.posterUrl,
        categoryId: editingEvent.categoryId,
        featured: editingEvent.featured,
        status: editingEvent.status,
        ticketCategories: editingEvent.ticketCategories?.map((tc: any) => ({
          id: tc.id,
          name: tc.name,
          priceMultiplier: Number(tc.priceMultiplier),
          fixedSurchargeRwf: Number(tc.fixedSurchargeRwf),
        })),
      });
      setEditingEvent(null);
      pushToast({ type: 'success', title: 'Event & pricing updated' });
      loadTabData();
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Failed to update event', detail: err.message });
    }
  };

  const handleCreateSection = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeConfig) return;
    try {
      await api.createSection({
        venueConfigurationId: activeConfig.id,
        code: secCode,
        name: secName,
        tier: secTier,
        areaSide: secSide,
        gateLabel: secGate,
        basePriceRwf: Number(secPrice),
        rows: Number(secRows),
        seatsPerRow: Number(secCols),
      });
      setSecCode('');
      setSecName('');
      pushToast({ type: 'success', title: 'Section & seats added to configuration' });
      loadTabData();
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Could not add section', detail: err.message });
    }
  };

  const handleSaveEditedSection = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;
    try {
      await api.updateSection(editingSection.id, {
        name: editingSection.name,
        basePriceRwf: Number(editingSection.basePriceRwf),
        capacity: Number(editingSection.capacity),
        gateLabel: editingSection.gateLabel,
        isAccessible: Boolean(editingSection.isAccessible),
      });
      setEditingSection(null);
      pushToast({ type: 'success', title: 'Section updated' });
      loadTabData();
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Update failed', detail: err.message });
    }
  };

  const handleDeleteSection = async (id: string) => {
    try {
      await api.deleteSection(id);
      if (selectedSectionForSeats?.id === id) setSelectedSectionForSeats(null);
      pushToast({ type: 'info', title: 'Section deleted' });
      loadTabData();
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Cannot delete section', detail: err.message });
    }
  };

  const handleBookingAction = async (id: string, action: 'cancel' | 'refund' | 'reissue') => {
    try {
      if (action === 'cancel') await api.cancelBooking(id);
      if (action === 'refund') await api.refundBooking(id);
      if (action === 'reissue') await api.reissueBooking(id);
      pushToast({ type: 'success', title: `Booking ${action} completed` });
      loadTabData();
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Action denied', detail: err.message });
    }
  };

  const handleGateScan = async (e: FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;
    try {
      const res = await api.gateScanTicket(scanInput.trim(), true);
      setScanResult(res);
    } catch (err: any) {
      setScanResult({ valid: false, reason: 'ERROR', message: err.message });
    }
  };

  const handleCreateSponsor = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.createSponsor({
        name: spName,
        category: spCategory,
        ledMessage: spLed,
        placement: spPlacement,
        isPlaceholder: true,
        isActive: true,
      });
      setSpName('');
      setSpLed('');
      const refreshed = await api.getSponsors();
      setSponsors(refreshed);
      loadTabData();
      pushToast({ type: 'success', title: 'LED Sponsor added & synced to 3D Arena' });
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Sponsor creation failed', detail: err.message });
    }
  };

  const handleSaveEditedSponsor = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingSponsor) return;
    try {
      await api.updateSponsor(editingSponsor.id, {
        name: editingSponsor.name,
        category: editingSponsor.category,
        ledMessage: editingSponsor.ledMessage,
        placement: editingSponsor.placement,
        isActive: editingSponsor.isActive,
      });
      setEditingSponsor(null);
      const refreshed = await api.getSponsors();
      setSponsors(refreshed);
      loadTabData();
      pushToast({ type: 'success', title: 'Sponsor updated & synced to 3D Arena' });
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Failed to update sponsor', detail: err.message });
    }
  };

  const handleCreatePromotion = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.createPromotion({
        code: promoCode,
        description: promoDesc,
        discountPercent: Number(promoDiscount),
        maxUses: Number(promoMax),
      });
      setPromoCode('');
      setPromoDesc('');
      pushToast({ type: 'success', title: 'Promotion code created' });
      loadTabData();
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Promotion failed', detail: err.message });
    }
  };

  const handleCreateStaff = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.createStaffUser({
        fullName: staffName,
        email: staffEmail,
        password: staffPass,
        roleSlug: staffRole,
      });
      setStaffName('');
      setStaffEmail('');
      setStaffPass('');
      pushToast({ type: 'success', title: 'Staff user provisioned' });
      loadTabData();
    } catch (err: any) {
      pushToast({ type: 'error', title: 'User creation failed', detail: err.message });
    }
  };

  const handleDownloadCsv = async () => {
    try {
      const csvText = await api.exportAdminCsv();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bk-arena-bookings-report.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      pushToast({ type: 'error', title: 'Export denied', detail: err.message });
    }
  };

  if (!user) {
    return (
      <div className="relative z-20 min-h-screen pointer-events-auto bg-[#071426]/95 pt-28 pb-24 px-4 flex items-center justify-center">
        <div className="glass-panel rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-6">
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#1457A6]/30 border border-[#38BDF8]/40 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6 text-[#E9B94B]" />
            </div>
            <h1 className="text-2xl font-extrabold text-white">{t.admin.portalTitle}</h1>
            <p className="text-xs text-slate-400 mt-1">{t.admin.portalSub}</p>
          </div>

          {authError && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/50 p-3 text-xs text-rose-200 font-semibold">
              {authError}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-3.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Staff email (e.g. superadmin@bkarena.rw)"
              className="w-full px-4 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-4 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm text-white"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-full bg-[#1457A6] hover:bg-[#1968C4] text-sm font-bold text-white shadow-glow"
            >
              {authLoading ? '...' : t.admin.signIn}
            </button>
          </form>

          <div className="pt-4 border-t border-white/10">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#E9B94B] mb-2.5">
              {t.admin.demoCreds}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMO_STAFF.map((s) => (
                <button
                  key={s.email}
                  type="button"
                  onClick={() => performLogin(s.email, s.pass)}
                  className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-[#1457A6]/40 border border-white/10 text-[11px] font-semibold text-slate-200 transition text-left"
                >
                  <span className="block font-bold text-white">{s.label}</span>
                  <span className="block text-[10px] text-[#38BDF8] truncate">{s.scope}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const allTabDefs: Array<{ id: AdminTab; label: string; icon: any }> = [
    { id: 'overview', label: t.admin.tabs.overview, icon: LayoutDashboard },
    { id: 'events', label: t.admin.tabs.events, icon: CalendarPlus },
    { id: 'tickets', label: t.admin.tabs.tickets, icon: Ticket },
    { id: 'gate', label: t.admin.tabs.gate, icon: QrCode },
    { id: 'seating', label: t.admin.tabs.seating, icon: Grid },
    { id: 'sponsors', label: t.admin.tabs.sponsors, icon: Megaphone },
    { id: 'promotions', label: t.admin.tabs.promotions, icon: Percent },
    { id: 'content', label: t.admin.tabs.content, icon: FileText },
    { id: 'staff', label: t.admin.tabs.staff, icon: Users },
    { id: 'analytics', label: t.admin.tabs.analytics, icon: BarChart3 },
  ];

  // STRICT RBAC NAV FILTERING: each role ONLY sees modules it is permitted to access!
  const visibleTabs = allTabDefs.filter((item) => allowedTabs.includes(item.id));
  const activeConfig = configs[selectedConfigIdx];

  return (
    <div className="relative z-20 min-h-screen pointer-events-auto bg-[#06101E] pt-20 pb-24 px-4 sm:px-6">
      <div className="max-w-[1440px] mx-auto grid lg:grid-cols-12 gap-6 items-start">
        {/* ENTERPRISE LEFT SIDEBAR */}
        <aside className="lg:col-span-3 min-w-0 w-full glass-panel rounded-3xl p-4 space-y-4 lg:sticky lg:top-20">
          <div className="p-3 rounded-2xl bg-[#0B1C34] border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-[#E9B94B] text-[#071426] text-[10px] font-extrabold uppercase">
                {user.roleName}
              </span>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-sm font-bold text-white truncate">{user.fullName}</p>
            <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
            <p className="text-[10px] text-[#38BDF8] font-semibold">
              {t.admin.roleScopePrefix}: {visibleTabs.length} module(s)
            </p>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
            {visibleTabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 whitespace-nowrap transition text-left ${
                    active
                      ? 'bg-[#1457A6] text-white shadow-glow'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E9B94B]' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-white/10 flex gap-2">
            <button
              type="button"
              onClick={loadTabData}
              className="flex-1 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#38BDF8]" /> {t.admin.refresh}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl border border-rose-400/40 text-xs font-bold text-rose-300 hover:bg-rose-500/15 flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> {t.admin.signOut}
            </button>
          </div>
        </aside>

        {/* MAIN WORKSPACE */}
        <div className="lg:col-span-9 min-w-0 w-full space-y-6">
          <div className="glass-panel rounded-3xl px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#E9B94B]">
                {t.admin.opsTitle}
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                {visibleTabs.find((x) => x.id === tab)?.label}
              </h1>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(user.permissions || []).slice(0, 4).map((p: string) => (
                <span
                  key={p}
                  className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 font-mono text-[10px] text-[#93C5FD]"
                >
                  {p}
                </span>
              ))}
            </div>
          </div>

          {/* TAB: OVERVIEW */}
          {tab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total Events', val: overview.kpis.totalEvents, accent: 'text-[#38BDF8]' },
                  { label: 'Published Upcoming', val: overview.kpis.upcomingEvents, accent: 'text-emerald-400' },
                  { label: 'Tickets Sold', val: overview.kpis.ticketsSold, accent: 'text-[#E9B94B]' },
                  { label: 'Available Seats', val: overview.kpis.availableTickets, accent: 'text-white' },
                  { label: 'Confirmed Revenue', val: formatRWF(overview.kpis.revenueRwf), accent: 'text-[#E9B94B]' },
                  { label: 'Confirmed Bookings', val: overview.kpis.confirmedBookings, accent: 'text-emerald-400' },
                  { label: 'Gate Checked In', val: overview.kpis.attendanceCheckedIn, accent: 'text-[#38BDF8]' },
                  { label: 'Active Seat Holds', val: overview.kpis.reservedTickets, accent: 'text-amber-300' },
                ].map((k) => (
                  <div key={k.label} className="glass-panel rounded-2xl p-4">
                    <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                      {k.label}
                    </span>
                    <p className={`text-xl sm:text-2xl font-extrabold mt-1 ${k.accent}`}>{k.val}</p>
                  </div>
                ))}
              </div>

              {/* Visual Sales Chart across Events */}
              <div className="glass-panel rounded-3xl p-5 space-y-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#E9B94B]">
                  Event Revenue &amp; Seat Occupancy
                </h2>
                <div className="space-y-3">
                  {overview.salesByEvent.map((ev: any) => (
                    <div key={ev.eventId} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white truncate">{ev.title}</span>
                        <span className="font-mono font-bold text-[#E9B94B] shrink-0">
                          {formatRWF(ev.revenueRwf)} · {ev.occupancyPercent}%
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#1457A6] to-[#E9B94B]"
                          style={{ width: `${Math.max(3, Math.min(100, ev.occupancyPercent))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Transactions */}
              <div className="glass-panel rounded-3xl p-5 overflow-x-auto">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#E9B94B] mb-4">
                  Recent Transactions (PostgreSQL Live)
                </h2>
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-400 border-b border-white/10">
                    <tr>
                      <th className="py-2 pr-4">Booking Ref</th>
                      <th className="py-2 pr-4">Customer</th>
                      <th className="py-2 pr-4">Event</th>
                      <th className="py-2 pr-4">Tickets</th>
                      <th className="py-2 pr-4">Provider</th>
                      <th className="py-2 pr-4">Amount</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-slate-200">
                    {overview.recentTransactions.map((tx: any) => (
                      <tr key={tx.id}>
                        <td className="py-2.5 pr-4 font-mono font-bold text-[#93C5FD]">
                          {tx.bookingReference}
                        </td>
                        <td className="py-2.5 pr-4">{tx.customerName}</td>
                        <td className="py-2.5 pr-4 max-w-xs truncate">{tx.eventTitle}</td>
                        <td className="py-2.5 pr-4">{tx.ticketCount}</td>
                        <td className="py-2.5 pr-4">{tx.provider}</td>
                        <td className="py-2.5 pr-4 font-bold text-[#E9B94B]">
                          {formatRWF(tx.totalRwf)}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              tx.status === 'CONFIRMED'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : tx.status === 'REFUNDED'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: EVENTS (CREATE, EDIT MODAL + PRICING TIERS, PUBLISH/UNPUBLISH, DELETE) */}
          {tab === 'events' && (
            <div className="grid xl:grid-cols-12 gap-6">
              {can('events:write') && (
                <form
                  onSubmit={handleCreateEvent}
                  className="xl:col-span-4 glass-panel rounded-3xl p-5 space-y-3 self-start"
                >
                  <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                    <Plus className="w-4 h-4 text-[#E9B94B]" /> Create Event
                  </h2>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Event Title"
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                    placeholder="Subtitle / Tagline"
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  />
                  <select
                    value={newCatId}
                    onChange={(e) => setNewCatId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        Category: {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newConfigId}
                    onChange={(e) => setNewConfigId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  >
                    {configs.map((cfg) => (
                      <option key={cfg.id} value={cfg.id}>
                        Layout: {cfg.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newPoster}
                    onChange={(e) => setNewPoster(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  >
                    <option value="/assets/venue/arena-bowl.jpg">Poster: Arena Bowl Court</option>
                    <option value="/assets/venue/interior-crowd.jpg">Poster: Concert Crowd</option>
                    <option value="/assets/venue/commons-exterior-day.jpg">Poster: BK Arena Exterior</option>
                    <option value="/assets/venue/cip-space.jpg">Poster: CIP Gala Hall</option>
                  </select>
                  <input
                    type="datetime-local"
                    value={newStartsAt}
                    onChange={(e) => setNewStartsAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  />
                  <textarea
                    rows={3}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Event description..."
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full bg-[#1457A6] text-xs font-bold text-white shadow-glow"
                  >
                    Publish Event &amp; Generate Seats
                  </button>
                </form>
              )}

              <div className={can('events:write') ? 'xl:col-span-8 space-y-3' : 'xl:col-span-12 space-y-3'}>
                {adminEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="glass-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            ev.status === 'PUBLISHED'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {ev.status}
                        </span>
                        <span className="text-[11px] text-[#38BDF8] font-semibold">
                          {ev.venueConfiguration.layoutType}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white mt-1">{ev.title}</h3>
                      <p className="text-[11px] text-slate-400">
                        {ev.availability?.available ?? 0} available / {ev.availability?.total ?? 0}{' '}
                        seats · {new Date(ev.startsAt).toLocaleString()}
                      </p>
                    </div>
                    {can('events:write') && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingEvent(JSON.parse(JSON.stringify(ev)))}
                          className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.updateEvent(ev.id, {
                              status: ev.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
                            });
                            loadTabData();
                          }}
                          className="px-3 py-1.5 rounded-full border border-white/15 text-xs font-semibold text-white hover:bg-white/10"
                        >
                          {ev.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await api.deleteEvent(ev.id);
                              pushToast({ type: 'info', title: 'Event deleted' });
                              loadTabData();
                            } catch (err: any) {
                              pushToast({ type: 'error', title: 'Delete denied', detail: err.message });
                            }
                          }}
                          className="p-2 rounded-full bg-rose-500/15 text-rose-300 hover:bg-rose-500/30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: BOOKINGS & INDIVIDUAL TICKETS */}
          {tab === 'tickets' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {user.role !== 'GATE_STAFF' && (
                      <button
                        type="button"
                        onClick={() => setTicketsViewMode('bookings')}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                          ticketsViewMode === 'bookings' ? 'bg-[#1457A6] text-white' : 'bg-white/5 text-slate-300'
                        }`}
                      >
                        Bookings ({bookings.length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setTicketsViewMode('tickets')}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                        ticketsViewMode === 'tickets' || user.role === 'GATE_STAFF'
                          ? 'bg-[#1457A6] text-white'
                          : 'bg-white/5 text-slate-300'
                      }`}
                    >
                      Issued Tickets ({adminTickets.length})
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={bookingSearch}
                      onChange={(e) => setBookingSearch(e.target.value)}
                      placeholder="Search ref, email, ticket..."
                      className="px-3 py-1.5 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                    />
                    {user.role !== 'GATE_STAFF' && (
                      <button
                        type="button"
                        onClick={handleDownloadCsv}
                        className="px-3.5 py-1.5 rounded-full bg-[#1457A6] text-xs font-bold text-white flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" /> CSV
                      </button>
                    )}
                  </div>
                </div>

                {ticketsViewMode === 'bookings' && user.role !== 'GATE_STAFF' ? (
                  <div className="space-y-3">
                    {bookings.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-2xl bg-white/5 border border-white/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#E9B94B]">
                              {b.bookingReference}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold">
                              {b.status}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-white mt-0.5">
                            {b.customerName} · {b.customerEmail}
                          </p>
                          <p className="text-xs text-slate-400">
                            {b.event.title} · {b.tickets.length} ticket(s) ·{' '}
                            <strong className="text-white">{formatRWF(b.totalRwf)}</strong>
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {can('bookings:write') && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleBookingAction(b.id, 'reissue')}
                                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white"
                              >
                                Reissue QR
                              </button>
                              <button
                                type="button"
                                onClick={() => handleBookingAction(b.id, 'cancel')}
                                className="px-3 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 text-[11px] font-bold text-amber-200"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          {(can('payments:refund') || can('bookings:write')) && (
                            <button
                              type="button"
                              onClick={() => handleBookingAction(b.id, 'refund')}
                              className="px-3 py-1.5 rounded-full bg-rose-500/20 hover:bg-rose-500/30 text-[11px] font-bold text-rose-200"
                            >
                              Demo Refund
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-slate-400 border-b border-white/10">
                        <tr>
                          <th className="py-2 pr-3">Ticket Code</th>
                          <th className="py-2 pr-3">Holder</th>
                          <th className="py-2 pr-3">Seat</th>
                          <th className="py-2 pr-3">Category</th>
                          <th className="py-2 pr-3">Booking</th>
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-slate-200">
                        {adminTickets.map((tk) => (
                          <tr key={tk.id}>
                            <td className="py-2 pr-3 font-mono font-bold text-[#93C5FD]">
                              {tk.ticketCode}
                            </td>
                            <td className="py-2 pr-3">{tk.holderName}</td>
                            <td className="py-2 pr-3">
                              {tk.sectionName} · {tk.rowLabel}-{tk.seatNumber}
                            </td>
                            <td className="py-2 pr-3">{tk.ticketCategory?.name}</td>
                            <td className="py-2 pr-3 font-mono text-[#E9B94B]">
                              {tk.booking?.bookingReference}
                            </td>
                            <td className="py-2">{tk.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {(user.role === 'TICKETING_MANAGER' || user.role === 'SUPER_ADMIN') && (
                <div className="glass-panel rounded-3xl p-5">
                  <h3 className="text-sm font-bold text-[#E9B94B] mb-3">
                    Temporary Seat Reservations
                  </h3>
                  <div className="space-y-2 text-xs">
                    {reservations.slice(0, 10).map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between bg-white/5 rounded-xl p-3"
                      >
                        <div>
                          <span className="font-bold text-white">{r.event.title}</span>
                          <span className="text-slate-400 ml-2">
                            ({r.items.length} seats · {r.status})
                          </span>
                        </div>
                        {r.status === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await api.releaseAdminReservation(r.id);
                              loadTabData();
                            }}
                            className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-200 font-bold"
                          >
                            Force Release
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: GATE QR SCANNER */}
          {tab === 'gate' && (
            <div className="glass-panel rounded-3xl p-6 max-w-2xl space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-[#E9B94B]" />
                  Gate Entry &amp; QR Check-In Terminal
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Validates HMAC cryptographic signature &amp; live PostgreSQL ticket state, then
                  marks admission. Try <code>BKA-TKT-DEMO-1001</code>.
                </p>
              </div>

              <form onSubmit={handleGateScan} className="flex gap-3">
                <input
                  type="text"
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  placeholder="Scan QR payload (BK1:...) or Ticket Code"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#071426] border border-white/15 text-sm font-mono text-white"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#1457A6] text-xs font-bold text-white shadow-glow"
                >
                  Scan &amp; Admit
                </button>
              </form>

              {scanResult && (
                <div
                  className={`rounded-2xl p-4 border flex items-start gap-3 ${
                    scanResult.valid
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                      : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                  }`}
                >
                  {scanResult.valid ? (
                    <CheckCircle2 className="w-6 h-6 shrink-0" />
                  ) : (
                    <XCircle className="w-6 h-6 shrink-0" />
                  )}
                  <div className="text-xs space-y-1">
                    <p className="font-extrabold uppercase tracking-wider">{scanResult.reason}</p>
                    <p>{scanResult.message}</p>
                    {scanResult.ticket && (
                      <p className="text-white font-semibold">
                        {scanResult.ticket.holderName} · {scanResult.ticket.sectionName} Row{' '}
                        {scanResult.ticket.rowLabel} Seat {scanResult.ticket.seatNumber}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: SEATING MANAGEMENT (CREATE, EDIT MODAL, DELETE SECTION, TOGGLE SEAT BLOCK) */}
          {tab === 'seating' && activeConfig && (
            <div className="space-y-6">
              <div className="glass-panel rounded-3xl p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-white">
                      Configurable Seating &amp; Section Inventory
                    </h2>
                    <p className="text-xs text-slate-400">{activeConfig.geometryNote}</p>
                  </div>
                  <select
                    value={selectedConfigIdx}
                    onChange={(e) => {
                      setSelectedConfigIdx(Number(e.target.value));
                      setSelectedSectionForSeats(null);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  >
                    {configs.map((c, idx) => (
                      <option key={c.id} value={idx}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid xl:grid-cols-12 gap-5">
                  {/* Add Section Form */}
                  <form
                    onSubmit={handleCreateSection}
                    className="xl:col-span-4 rounded-2xl bg-[#071426]/80 border border-white/10 p-4 space-y-2.5 self-start"
                  >
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#E9B94B] flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5" /> Add Provisional Section
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={secCode}
                        onChange={(e) => setSecCode(e.target.value)}
                        placeholder="Code (e.g. 123)"
                        className="px-2.5 py-1.5 rounded-lg bg-[#0B1C34] border border-white/15 text-xs text-white"
                      />
                      <input
                        type="text"
                        required
                        value={secName}
                        onChange={(e) => setSecName(e.target.value)}
                        placeholder="Name (Section 123)"
                        className="px-2.5 py-1.5 rounded-lg bg-[#0B1C34] border border-white/15 text-xs text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={secTier}
                        onChange={(e) => setSecTier(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0B1C34] border border-white/15 text-xs text-white"
                      >
                        <option value="LOWER">LOWER</option>
                        <option value="UPPER">UPPER</option>
                        <option value="VIP">VIP</option>
                        <option value="COURTSIDE">COURTSIDE</option>
                        <option value="FLOOR">FLOOR</option>
                        <option value="ACCESSIBLE">ACCESSIBLE</option>
                      </select>
                      <select
                        value={secSide}
                        onChange={(e) => setSecSide(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0B1C34] border border-white/15 text-xs text-white"
                      >
                        <option value="NORTH">NORTH</option>
                        <option value="SOUTH">SOUTH</option>
                        <option value="EAST">EAST</option>
                        <option value="WEST">WEST</option>
                        <option value="CENTER">CENTER</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={secGate}
                      onChange={(e) => setSecGate(e.target.value)}
                      placeholder="Gate Label"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1C34] border border-white/15 text-xs text-white"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        min={1000}
                        step={500}
                        value={secPrice}
                        onChange={(e) => setSecPrice(Number(e.target.value))}
                        placeholder="Price RWF"
                        className="px-2 py-1.5 rounded-lg bg-[#0B1C34] border border-white/15 text-xs text-white"
                      />
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={secRows}
                        onChange={(e) => setSecRows(Number(e.target.value))}
                        placeholder="Rows"
                        className="px-2 py-1.5 rounded-lg bg-[#0B1C34] border border-white/15 text-xs text-white"
                      />
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={secCols}
                        onChange={(e) => setSecCols(Number(e.target.value))}
                        placeholder="Seats"
                        className="px-2 py-1.5 rounded-lg bg-[#0B1C34] border border-white/15 text-xs text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2 rounded-full bg-[#1457A6] text-xs font-bold text-white"
                    >
                      Create Section
                    </button>
                  </form>

                  {/* Section List */}
                  <div className="xl:col-span-4 space-y-2 max-h-[430px] overflow-y-auto pr-1">
                    {activeConfig.sections.map((sec: any) => (
                      <div
                        key={sec.id}
                        className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-bold text-white">{sec.name}</span>
                          <span className="ml-2 text-[#E9B94B]">{sec.tier}</span>
                          <p className="text-[11px] text-slate-400">
                            {formatRWF(sec.basePriceRwf)} · Cap {sec.capacity}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingSection({ ...sec })}
                            className="p-1.5 rounded bg-white/10 hover:bg-white/20 text-white"
                            title="Edit Section"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedSectionForSeats(sec)}
                            className="px-2 py-1 rounded bg-[#1457A6] text-white font-semibold"
                          >
                            Seats
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSection(sec.id)}
                            className="p-1.5 rounded bg-rose-500/20 text-rose-300"
                            title="Delete Section"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Seat Block/Accessible Matrix */}
                  <div className="xl:col-span-4 rounded-2xl bg-[#071426] border border-white/10 p-4">
                    {selectedSectionForSeats ? (
                      <div className="space-y-3">
                        <h3 className="text-sm font-bold text-white">
                          {selectedSectionForSeats.name} — Click Seat to Block/Unblock
                        </h3>
                        {selectedSectionForSeats.rows.map((r: any) => (
                          <div key={r.id} className="flex items-center gap-1.5 flex-wrap">
                            <span className="w-6 text-[10px] font-mono text-slate-400">
                              {r.label}
                            </span>
                            {r.seats.map((st: any) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={async () => {
                                  await api.toggleSeat(st.id, { isBlocked: !st.isBlocked });
                                  st.isBlocked = !st.isBlocked;
                                  setSelectedSectionForSeats({ ...selectedSectionForSeats });
                                }}
                                className={`w-7 h-7 rounded text-[10px] font-bold ${
                                  st.isBlocked
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-emerald-500/80 text-[#071426]'
                                }`}
                              >
                                {st.seatNumber}
                              </button>
                            ))}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 py-12 text-center">
                        Select &ldquo;Seats&rdquo; on any section to manage individual availability.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: SPONSORS & LED (CREATE, EDIT MODAL, DELETE) */}
          {tab === 'sponsors' && (
            <div className="grid xl:grid-cols-12 gap-6">
              <form
                onSubmit={handleCreateSponsor}
                className="xl:col-span-4 glass-panel rounded-3xl p-5 space-y-3 self-start"
              >
                <h2 className="text-base font-extrabold text-white">Add LED Ribbon / Sponsor</h2>
                <input
                  type="text"
                  required
                  value={spName}
                  onChange={(e) => setSpName(e.target.value)}
                  placeholder="Slot / Brand Title (Demo)"
                  className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                />
                <input
                  type="text"
                  value={spCategory}
                  onChange={(e) => setSpCategory(e.target.value)}
                  placeholder="Category"
                  className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  value={spLed}
                  onChange={(e) => setSpLed(e.target.value)}
                  placeholder="LED Display Message"
                  className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                />
                <select
                  value={spPlacement}
                  onChange={(e) => setSpPlacement(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                >
                  <option value="COURTSIDE_LED">Courtside Perimeter LED</option>
                  <option value="UPPER_RIBBON_LED">Upper Tier Ribbon LED</option>
                  <option value="LOWER_RIBBON_LED">Lower Tier Ribbon LED</option>
                  <option value="SCOREBOARD_TICKER">Center Scoreboard Ticker</option>
                </select>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-[#1457A6] text-xs font-bold text-white"
                >
                  Sync to 3D Arena LED Boards
                </button>
              </form>

              <div className="xl:col-span-8 space-y-3">
                {sponsors.map((sp) => (
                  <div
                    key={sp.id}
                    className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{sp.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            sp.isActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-400'
                          }`}
                        >
                          {sp.isActive ? 'LIVE ON LED' : 'PAUSED'}
                        </span>
                      </div>
                      <p className="text-xs text-[#38BDF8] font-mono mt-0.5">{sp.ledMessage}</p>
                      <p className="text-[11px] text-slate-400">{sp.placement}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingSponsor({ ...sp })}
                        className="p-2 rounded-full bg-white/10 text-white"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteSponsor(sp.id);
                          const refreshed = await api.getSponsors();
                          setSponsors(refreshed);
                          loadTabData();
                        }}
                        className="p-2 rounded-full bg-rose-500/15 text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: PROMOTIONS CRUD */}
          {tab === 'promotions' && (
            <div className="grid xl:grid-cols-12 gap-6">
              {(user.role === 'SUPER_ADMIN' ||
                user.role === 'FINANCE_MANAGER' ||
                user.role === 'EVENT_MANAGER') && (
                <form
                  onSubmit={handleCreatePromotion}
                  className="xl:col-span-4 glass-panel rounded-3xl p-5 space-y-3 self-start"
                >
                  <h2 className="text-base font-extrabold text-white">Create Promo Code</h2>
                  <input
                    type="text"
                    required
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="Code (e.g. RWANDA20)"
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs font-mono text-white"
                  />
                  <input
                    type="text"
                    required
                    value={promoDesc}
                    onChange={(e) => setPromoDesc(e.target.value)}
                    placeholder="Description"
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={promoDiscount}
                      onChange={(e) => setPromoDiscount(Number(e.target.value))}
                      placeholder="Discount %"
                      className="px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                    />
                    <input
                      type="number"
                      min={1}
                      value={promoMax}
                      onChange={(e) => setPromoMax(Number(e.target.value))}
                      placeholder="Max Uses"
                      className="px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full bg-[#1457A6] text-xs font-bold text-white"
                  >
                    Create Promotion
                  </button>
                </form>
              )}

              <div className="xl:col-span-8 space-y-3">
                {promotions.map((p) => (
                  <div
                    key={p.id}
                    className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-mono text-sm font-extrabold text-[#E9B94B]">
                        {p.code}
                      </span>
                      <span className="ml-2 px-2 py-0.5 rounded bg-[#1457A6]/35 text-[#93C5FD] font-bold">
                        {p.discountPercent}% OFF
                      </span>
                      <p className="text-slate-300 mt-1">{p.description}</p>
                      <p className="text-[11px] text-slate-400">
                        Used {p.usedCount} / {p.maxUses}
                      </p>
                    </div>
                    {(user.role === 'SUPER_ADMIN' ||
                      user.role === 'FINANCE_MANAGER' ||
                      user.role === 'EVENT_MANAGER') && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await api.updatePromotion(p.id, { isActive: !p.isActive });
                            loadTabData();
                          }}
                          className="px-3 py-1.5 rounded-full bg-white/10 text-white font-bold"
                        >
                          {p.isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deletePromotion(p.id);
                            loadTabData();
                          }}
                          className="p-2 rounded-full bg-rose-500/15 text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: CONTENT CMS */}
          {tab === 'content' && (
            <div className="space-y-4">
              {contentRows.map((row) => (
                <CmsEditorCard
                  key={row.key}
                  row={row}
                  onSave={async (nextVal) => {
                    await api.updateAdminContent(row.key, row.title, nextVal);
                    const summary = await api.getVenueSummary();
                    setSiteContent(summary.content);
                    pushToast({ type: 'success', title: `Saved ${row.title}` });
                  }}
                />
              ))}
            </div>
          )}

          {/* TAB: STAFF & RBAC (SUPER_ADMIN ONLY) */}
          {tab === 'staff' && user.role === 'SUPER_ADMIN' && rbacData && (
            <div className="space-y-6">
              <div className="grid xl:grid-cols-12 gap-6">
                <form
                  onSubmit={handleCreateStaff}
                  className="xl:col-span-4 glass-panel rounded-3xl p-5 space-y-3 self-start"
                >
                  <h2 className="text-base font-extrabold text-white">Provision Staff Account</h2>
                  <input
                    type="text"
                    required
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  />
                  <input
                    type="email"
                    required
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    placeholder="Staff Email (@bkarena.rw)"
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={staffPass}
                    onChange={(e) => setStaffPass(e.target.value)}
                    placeholder="Temporary Password (6+ chars)"
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  />
                  <select
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
                  >
                    {rbacData.roles.map((r: any) => (
                      <option key={r.id} value={r.slug}>
                        Role: {r.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full bg-[#1457A6] text-xs font-bold text-white"
                  >
                    Create Staff Account
                  </button>
                </form>

                <div className="xl:col-span-8 glass-panel rounded-3xl p-5 space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[#E9B94B]">
                    Platform Users &amp; Assigned Roles
                  </h2>
                  <div className="space-y-2.5">
                    {rbacData.users.map((u: any) => (
                      <div
                        key={u.id}
                        className="rounded-xl bg-white/5 border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-bold text-white">{u.fullName}</p>
                          <p className="text-[11px] text-slate-400">{u.email}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={u.role.slug}
                            onChange={async (e) => {
                              await api.updateStaffUser(u.id, { roleSlug: e.target.value });
                              loadTabData();
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#071426] border border-white/15 text-[11px] text-[#E9B94B]"
                          >
                            {rbacData.roles.map((r: any) => (
                              <option key={r.id} value={r.slug}>
                                {r.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.updateStaffUser(u.id, { isActive: !u.isActive });
                              loadTabData();
                            }}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              u.isActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Suspended'}
                          </button>
                          {u.id !== user.userId && (
                            <button
                              type="button"
                              onClick={async () => {
                                await api.deleteStaffUser(u.id);
                                loadTabData();
                              }}
                              className="p-1.5 rounded-full bg-rose-500/15 text-rose-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: ANALYTICS & AUDIT */}
          {tab === 'analytics' && overview && (
            <div className="space-y-6">
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="px-4 py-2 rounded-full bg-[#1457A6] text-xs font-bold text-white flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export Bookings CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-full border border-white/20 text-xs font-bold text-white flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Print PDF Report
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="glass-panel rounded-3xl p-5 space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[#E9B94B]">
                    Sales &amp; Seat Occupancy by Event
                  </h2>
                  {overview.salesByEvent.map((ev: any) => (
                    <div key={ev.eventId} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-bold text-white truncate max-w-xs">{ev.title}</span>
                        <span className="text-[#E9B94B] font-bold">{formatRWF(ev.revenueRwf)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-[#1457A6]"
                          style={{ width: `${Math.min(100, ev.occupancyPercent)}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-400">
                        {ev.soldSeats} / {ev.totalSeats} seats sold ({ev.occupancyPercent}%)
                      </p>
                    </div>
                  ))}
                </div>

                <div className="glass-panel rounded-3xl p-5 space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[#E9B94B]">
                    Revenue by Ticket Category
                  </h2>
                  {overview.revenueByCategory.map((cat: any) => (
                    <div
                      key={cat.categoryName}
                      className="flex items-center justify-between bg-white/5 rounded-xl p-3 text-xs"
                    >
                      <span className="font-bold text-white">
                        {cat.categoryName} ({cat.count} tickets)
                      </span>
                      <span className="font-bold text-[#93C5FD]">{formatRWF(cat.revenueRwf)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-5 space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#E9B94B] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4" /> Security Audit Log (Immutable Ledger)
                </h2>
                <div className="max-h-72 overflow-y-auto space-y-2 text-xs">
                  {auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 bg-white/5 rounded-xl px-3.5 py-2"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#38BDF8]">{log.action}</span>
                        <span className="text-slate-300 ml-2">
                          {log.actorEmail} ({log.actorRole})
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* EDIT EVENT MODAL */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditedEvent}
            className="glass-panel rounded-3xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">Edit Event &amp; Pricing Tiers</h2>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="p-1.5 rounded-full bg-white/10 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={editingEvent.title}
              onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
            />
            <input
              type="text"
              value={editingEvent.subtitle}
              onChange={(e) => setEditingEvent({ ...editingEvent, subtitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
            />
            <textarea
              rows={3}
              value={editingEvent.description}
              onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
            />
            {editingEvent.ticketCategories && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <p className="text-[11px] font-bold uppercase text-[#E9B94B]">
                  Ticket Category Price Multipliers
                </p>
                {editingEvent.ticketCategories.map((tc: any, idx: number) => (
                  <div key={tc.id} className="grid grid-cols-3 gap-2 items-center text-xs">
                    <input
                      type="text"
                      value={tc.name}
                      onChange={(e) => {
                        const list = [...editingEvent.ticketCategories];
                        list[idx].name = e.target.value;
                        setEditingEvent({ ...editingEvent, ticketCategories: list });
                      }}
                      className="px-2 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-white"
                    />
                    <input
                      type="number"
                      step="0.05"
                      value={tc.priceMultiplier}
                      onChange={(e) => {
                        const list = [...editingEvent.ticketCategories];
                        list[idx].priceMultiplier = e.target.value;
                        setEditingEvent({ ...editingEvent, ticketCategories: list });
                      }}
                      className="px-2 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-white"
                    />
                    <input
                      type="number"
                      step="500"
                      value={tc.fixedSurchargeRwf}
                      onChange={(e) => {
                        const list = [...editingEvent.ticketCategories];
                        list[idx].fixedSurchargeRwf = e.target.value;
                        setEditingEvent({ ...editingEvent, ticketCategories: list });
                      }}
                      className="px-2 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-white"
                    />
                  </div>
                ))}
              </div>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#1457A6] text-xs font-bold text-white"
            >
              Save Event Changes
            </button>
          </form>
        </div>
      )}

      {/* EDIT SECTION MODAL */}
      {editingSection && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditedSection}
            className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">Edit {editingSection.name}</h2>
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="p-1.5 rounded-full bg-white/10 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={editingSection.name}
              onChange={(e) => setEditingSection({ ...editingSection, name: e.target.value })}
              placeholder="Section Name"
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
            />
            <input
              type="number"
              min={1000}
              step={500}
              value={editingSection.basePriceRwf}
              onChange={(e) =>
                setEditingSection({ ...editingSection, basePriceRwf: e.target.value })
              }
              placeholder="Base Price (RWF)"
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
            />
            <input
              type="number"
              min={1}
              value={editingSection.capacity}
              onChange={(e) => setEditingSection({ ...editingSection, capacity: e.target.value })}
              placeholder="Reported Capacity"
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
            />
            <input
              type="text"
              value={editingSection.gateLabel}
              onChange={(e) => setEditingSection({ ...editingSection, gateLabel: e.target.value })}
              placeholder="Gate Label"
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
            />
            <label className="flex items-center gap-2 text-xs text-white">
              <input
                type="checkbox"
                checked={Boolean(editingSection.isAccessible)}
                onChange={(e) =>
                  setEditingSection({ ...editingSection, isAccessible: e.target.checked })
                }
              />
              Accessible Seating Bay
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#1457A6] text-xs font-bold text-white"
            >
              Update Section
            </button>
          </form>
        </div>
      )}

      {/* EDIT SPONSOR MODAL */}
      {editingSponsor && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditedSponsor}
            className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">Edit LED Sponsor Slot</h2>
              <button
                type="button"
                onClick={() => setEditingSponsor(null)}
                className="p-1.5 rounded-full bg-white/10 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={editingSponsor.name}
              onChange={(e) => setEditingSponsor({ ...editingSponsor, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
            />
            <input
              type="text"
              value={editingSponsor.ledMessage}
              onChange={(e) => setEditingSponsor({ ...editingSponsor, ledMessage: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
            />
            <label className="flex items-center gap-2 text-xs text-white">
              <input
                type="checkbox"
                checked={Boolean(editingSponsor.isActive)}
                onChange={(e) =>
                  setEditingSponsor({ ...editingSponsor, isActive: e.target.checked })
                }
              />
              Display Live on 3D Arena LED Boards
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#1457A6] text-xs font-bold text-white"
            >
              Save Sponsor Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function CmsEditorCard({
  row,
  onSave,
}: {
  row: { key: string; title: string; value: Record<string, any> };
  onSave: (val: Record<string, any>) => Promise<void>;
}) {
  const [val, setVal] = useState<Record<string, any>>(row.value);
  const [saving, setSaving] = useState(false);

  return (
    <div className="glass-panel rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#E9B94B]">{row.title}</h3>
        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            try {
              await onSave(val);
            } finally {
              setSaving(false);
            }
          }}
          className="px-4 py-1.5 rounded-full bg-[#1457A6] text-xs font-bold text-white"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {Object.entries(val).map(([k, v]) => (
          <div key={k}>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
              {k}
            </label>
            <input
              type="text"
              value={String(v ?? '')}
              onChange={(e) => setVal({ ...val, [k]: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs text-white"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
