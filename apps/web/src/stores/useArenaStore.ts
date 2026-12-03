import { create } from 'zustand';
import type { ArenaLayoutType, SupportedLocale } from '@bk-arena/shared';
import type {
  BasketSeatEntry,
  EventDto,
  SeatMapResponse,
  SeatNode,
  SeatingSectionNode,
  SponsorLedDto,
} from '../types';

export type CameraStage =
  | 'HERO_AERIAL'
  | 'EXPLORE_BOWL'
  | 'EXPLORE_AREA'
  | 'SEAT_MAP_OVERHEAD'
  | 'SECTION_ZOOM'
  | 'SEAT_VIEW';

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  detail?: string;
}

/* ── Chat system ── */
export type ChatStep =
  | 'IDLE'
  | 'TIER_SELECT'
  | 'SIDE_SELECT'
  | 'SECTION_SELECT'
  | 'SECTION_CHOSEN'    // section selected (either path), offering seat browse or best-available
  | 'SEAT_BROWSE'       // user browsing seats in 3D
  | 'SEAT_CHOSEN'       // seat selected, showing seat card
  | 'COLLECT_NAME'
  | 'COLLECT_EMAIL'
  | 'COLLECT_PHONE'
  | 'SUMMARY'
  | 'CONFIRMED';

export type ChatMsgFrom = 'arena' | 'user';
export type ChatMsgKind =
  | 'text'       // plain text bubble
  | 'chips'      // arena message with tappable choice chips
  | 'typing'     // transient typing indicator
  | 'section'    // section info card
  | 'seat'       // seat info card
  | 'summary';   // booking summary before confirm

export interface ChatMessage {
  id: string;
  from: ChatMsgFrom;
  kind: ChatMsgKind;
  text?: string;
  chips?: Array<{ key: string; label: string; sub?: string; value?: string; gold?: boolean }>;
  sectionId?: string;
  seatData?: { rowLabel: string; seatNumber: number; priceRwf: number; tier: string; sectionName: string; gateLabel: string };
  summaryData?: { name: string; email: string; phone: string; sectionName: string; rowLabel: string; seatNumber: number; tier: string; priceRwf: number; ticketCount: number };
}

export interface CheckoutFormData {
  name: string;
  email: string;
  phone: string;
}

interface ArenaState {
  preloaderDone: boolean;
  soundEnabled: boolean;
  locale: SupportedLocale;
  cameraStage: CameraStage;
  arenaConfig: ArenaLayoutType;
  activeSpaceId: string;
  lowPerformanceMode: boolean;
  use2DMapFallback: boolean;
  playCourtAnimation: boolean;
  quickMultiSelect: boolean;
  showAvailabilityOverlay: boolean;

  // Data
  events: EventDto[];
  sponsors: SponsorLedDto[];
  heroContent: {
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    announcementBanner: string;
  };
  contactContent: {
    address: string;
    phone: string;
    email: string;
  };

  // Active Event & Seat Selection
  activeEvent: EventDto | null;
  seatMap: SeatMapResponse | null;
  hoveredSection: SeatingSectionNode | null;
  selectedSectionId: string | null;
  hoveredSeat: { section: SeatingSectionNode; rowLabel: string; seat: SeatNode } | null;
  seatViewTarget: { section: SeatingSectionNode; rowLabel: string; seat: SeatNode } | null;

  // Auth
  currentUser: { id: string; name: string; email: string; role: string } | null;

  // Filters
  filterCount: number;
  filterMaxPriceRwf: number;
  filterTier: string;
  filterAreaSide: string;
  filterAccessibleOnly: boolean;

  // Basket & Reservation
  basket: BasketSeatEntry[];
  reservationId: string | null;
  reservationExpiresAt: string | null;
  basketOpen: boolean;

  // UI
  cursorLabel: string | null;
  toasts: ToastMessage[];

  // Chat
  chatMessages: ChatMessage[];
  chatStep: ChatStep;
  chatOpen: boolean;
  checkoutFormData: CheckoutFormData;

  // Actions
  setPreloaderDone: (done: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setLocale: (locale: SupportedLocale) => void;
  setCameraStage: (stage: CameraStage) => void;
  setArenaConfig: (cfg: ArenaLayoutType) => void;
  setActiveSpaceId: (spaceId: string) => void;
  setLowPerformanceMode: (v: boolean) => void;
  setUse2DMapFallback: (v: boolean) => void;
  setPlayCourtAnimation: (v: boolean) => void;
  setQuickMultiSelect: (v: boolean) => void;
  setShowAvailabilityOverlay: (v: boolean) => void;
  setEvents: (events: EventDto[]) => void;
  setSponsors: (sponsors: SponsorLedDto[]) => void;
  setSiteContent: (content: Record<string, any>) => void;
  setActiveEvent: (ev: EventDto | null) => void;
  setSeatMap: (map: SeatMapResponse | null) => void;
  setCurrentUser: (user: { id: string; name: string; email: string; role: string } | null) => void;
  setHoveredSection: (sec: SeatingSectionNode | null) => void;
  setSelectedSectionId: (id: string | null) => void;
  setHoveredSeat: (h: { section: SeatingSectionNode; rowLabel: string; seat: SeatNode } | null) => void;
  setSeatViewTarget: (t: { section: SeatingSectionNode; rowLabel: string; seat: SeatNode } | null) => void;
  setFilters: (
    patch: Partial<{
      filterCount: number;
      filterMaxPriceRwf: number;
      filterTier: string;
      filterAreaSide: string;
      filterAccessibleOnly: boolean;
    }>
  ) => void;
  setBasket: (items: BasketSeatEntry[], reservationId?: string | null, expiresAt?: string | null) => void;
  setBasketOpen: (open: boolean) => void;
  setCursorLabel: (label: string | null) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
  // Chat actions
  pushChatMsg: (msg: Omit<ChatMessage, 'id'>) => void;
  setChatStep: (step: ChatStep) => void;
  setChatOpen: (open: boolean) => void;
  resetChat: () => void;
  setCheckoutFormData: (data: Partial<CheckoutFormData>) => void;
}

const detectInitialLowPerf = () => {
  if (typeof navigator === 'undefined') return false;
  const mem = (navigator as any).deviceMemory;
  const cores = navigator.hardwareConcurrency;
  return (typeof mem === 'number' && mem <= 2) || (typeof cores === 'number' && cores <= 2);
};

// Persist preloaderDone to sessionStorage so direct links and refreshes skip it
const getInitialPreloaderDone = () => {
  try {
    return sessionStorage.getItem('bk_arena_entered') === '1';
  } catch {
    return false;
  }
};

export const useArenaStore = create<ArenaState>((set) => ({
  preloaderDone: getInitialPreloaderDone(),
  soundEnabled: false,
  locale: 'en',
  cameraStage: 'HERO_AERIAL',
  arenaConfig: 'BASKETBALL',
  activeSpaceId: 'arena-bowl',
  lowPerformanceMode: detectInitialLowPerf(),
  use2DMapFallback: false,
  playCourtAnimation: true,
  quickMultiSelect: false,
  showAvailabilityOverlay: false,

  events: [],
  sponsors: [],
  heroContent: {
    headline: 'MORE THAN A VENUE.\nAN EXPERIENCE.',
    subheadline:
      'Discover unforgettable sports, entertainment and cultural experiences at BK Arena, Kigali.',
    primaryCta: 'EXPLORE THE ARENA',
    secondaryCta: 'DISCOVER EVENTS',
    announcementBanner:
      'Demonstration Platform · Provisional configurable seat mapping & simulated RWF payment environment',
  },
  contactContent: {
    address: 'KG 17 Ave, Kigali – Rwanda (24X8+MM Kigali)',
    phone: '+(250) 79-0134-847',
    email: 'info@bkarena.rw',
  },

  activeEvent: null,
  seatMap: null,
  hoveredSection: null,
  selectedSectionId: null,
  hoveredSeat: null,
  seatViewTarget: null,

  currentUser: null,

  filterCount: 2,
  filterMaxPriceRwf: 100000,
  filterTier: 'ANY',
  filterAreaSide: 'ANY',
  filterAccessibleOnly: false,

  basket: [],
  reservationId: null,
  reservationExpiresAt: null,
  basketOpen: false,

  cursorLabel: null,
  toasts: [],

  chatMessages: [],
  chatStep: 'IDLE',
  chatOpen: false,
  checkoutFormData: { name: '', email: '', phone: '+250' },

  setPreloaderDone: (preloaderDone) => {
    try { sessionStorage.setItem('bk_arena_entered', preloaderDone ? '1' : '0'); } catch {}
    set({ preloaderDone });
  },
  setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
  setLocale: (locale) => set({ locale }),
  setCameraStage: (cameraStage) => set({ cameraStage }),
  setArenaConfig: (arenaConfig) => set({ arenaConfig }),
  setActiveSpaceId: (activeSpaceId) => set({ activeSpaceId }),
  setLowPerformanceMode: (lowPerformanceMode) => set({ lowPerformanceMode }),
  setUse2DMapFallback: (use2DMapFallback) => set({ use2DMapFallback }),
  setPlayCourtAnimation: (playCourtAnimation) => set({ playCourtAnimation }),
  setQuickMultiSelect: (quickMultiSelect) => set({ quickMultiSelect }),
  setShowAvailabilityOverlay: (showAvailabilityOverlay) => set({ showAvailabilityOverlay }),
  setEvents: (events) => set({ events }),
  setSponsors: (sponsors) => set({ sponsors }),
  setSiteContent: (content) =>
    set((s) => ({
      heroContent: content?.hero ? { ...s.heroContent, ...content.hero } : s.heroContent,
      contactContent: content?.contact ? { ...s.contactContent, ...content.contact } : s.contactContent,
    })),
  setActiveEvent: (activeEvent) => set({ activeEvent }),
  setSeatMap: (seatMap) => set({ seatMap }),
  setCurrentUser: (currentUser) => set({ currentUser }),
  setHoveredSection: (hoveredSection) => set({ hoveredSection }),
  setSelectedSectionId: (selectedSectionId) => set({ selectedSectionId }),
  setHoveredSeat: (hoveredSeat) => set({ hoveredSeat }),
  setSeatViewTarget: (seatViewTarget) => set({ seatViewTarget }),
  setFilters: (patch) => set((s) => ({ ...s, ...patch })),
  setBasket: (basket, reservationId = null, reservationExpiresAt = null) =>
    set({ basket, reservationId, reservationExpiresAt }),
  setBasketOpen: (basketOpen) => set({ basketOpen }),
  setCursorLabel: (cursorLabel) => set({ cursorLabel }),
  pushToast: (toast) => {
    const id = Math.random().toString(36).slice(2);
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4500);
  },
  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  pushChatMsg: (msg) => set((s) => ({
    chatMessages: [...s.chatMessages.filter((m) => m.kind !== 'typing'), { ...msg, id: Math.random().toString(36).slice(2) }],
  })),
  setChatStep: (chatStep) => set({ chatStep }),
  setChatOpen: (chatOpen) => set({ chatOpen }),
  resetChat: () => set({ chatMessages: [], chatStep: 'IDLE', chatOpen: false }),
  setCheckoutFormData: (data) => set((s) => ({ checkoutFormData: { ...s.checkoutFormData, ...data } })),
}));
