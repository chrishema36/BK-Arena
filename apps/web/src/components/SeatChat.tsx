/**
 * SeatChat — unified conversational seat-picking interface
 *
 * Two entry paths, one chat thread:
 *
 * PATH A (direct 3D): user clicks sections/seats in the 3D view.
 *   The chat watches the store and narrates every action as a message.
 *   User can cancel, change, or confirm at any point.
 *
 * PATH B (chat-guided): user stays in the chat bubble.
 *   Questions appear as arena messages; tapping a chip sends a user reply
 *   AND immediately triggers the matching camera move / highlight in 3D.
 *
 * Both paths converge at: seat held → collect name → email → phone →
 *   summary → confirm → navigate to checkout with form pre-filled.
 */
import React, { KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, MessageCircle, Send, ShoppingBag, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { formatRWF } from '@bk-arena/shared';
import { api, getOrCreateSessionToken } from '../services/api';
import { useArenaStore } from '../stores/useArenaStore';
import type { ChatMessage, ChatStep } from '../stores/useArenaStore';
import { useTranslation } from '../utils/i18n';
import type { BasketSeatEntry } from '../types';

/* ─────────────────────────────────────────────────────────────────────
   STATIC CONFIG
   ───────────────────────────────────────────────────────────────────── */
const TIER_SIDES: Record<string, Array<{ key: string; en: string; rw: string; fr: string }>> = {
  COURTSIDE: [
    { key: 'NORTH', en: 'North Side', rw: 'Amajyaruguru', fr: 'Côté Nord' },
    { key: 'SOUTH', en: 'South Side', rw: 'Amajyepfo',    fr: 'Côté Sud'  },
  ],
  VIP: [
    { key: 'NORTH', en: 'North Side', rw: 'Amajyaruguru', fr: 'Côté Nord' },
    { key: 'SOUTH', en: 'South Side', rw: 'Amajyepfo',    fr: 'Côté Sud'  },
  ],
  LOWER: [
    { key: 'NORTH', en: 'North', rw: 'Amajyaruguru',  fr: 'Nord'  },
    { key: 'SOUTH', en: 'South', rw: 'Amajyepfo',     fr: 'Sud'   },
    { key: 'WEST',  en: 'West',  rw: 'Uburengerazuba', fr: 'Ouest' },
    { key: 'EAST',  en: 'East',  rw: 'Uburasirazuba',  fr: 'Est'   },
  ],
  UPPER: [
    { key: 'NORTH', en: 'North', rw: 'Amajyaruguru',  fr: 'Nord'  },
    { key: 'SOUTH', en: 'South', rw: 'Amajyepfo',     fr: 'Sud'   },
    { key: 'WEST',  en: 'West',  rw: 'Uburengerazuba', fr: 'Ouest' },
    { key: 'EAST',  en: 'East',  rw: 'Uburasirazuba',  fr: 'Est'   },
  ],
};

/* ─────────────────────────────────────────────────────────────────────
   TINY SHARED HELPERS
   ───────────────────────────────────────────────────────────────────── */

/** Dark left-side "BK Arena speaks" bubble */
function ArenaBubble({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -14, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className="flex items-end gap-2 mb-3"
    >
      {/* BK avatar */}
      <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center mb-0.5"
        style={{ background: 'linear-gradient(145deg,#1a3660,#0d1f40)', border: '1.5px solid rgba(212,168,67,0.5)' }}>
        <span className="text-[7px] font-black tracking-widest" style={{ color: '#D4A843' }}>BK</span>
      </div>
      <div className="max-w-[86%] rounded-2xl rounded-bl-sm px-4 py-3"
        style={{ background: 'rgba(14,22,42,0.98)', border: '1px solid rgba(255,255,255,0.08)' }}>
        {children}
      </div>
    </motion.div>
  );
}

/** Blue right-side "user replies" bubble */
function UserBubble({ text, sub }: { text: string; sub?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 14, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className="flex justify-end mb-3"
    >
      <div className="max-w-[76%] rounded-2xl rounded-br-sm px-4 py-2.5"
        style={{ background: 'linear-gradient(135deg,#163a7a,#1457A6)', border: '1px solid rgba(56,139,253,0.3)' }}>
        <div className="text-[13px] font-semibold text-white leading-snug">{text}</div>
        {sub && <div className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.5)' }}>{sub}</div>}
      </div>
    </motion.div>
  );
}

/** Three animated dots — "BK Arena is typing…" */
function TypingBubble() {
  return (
    <ArenaBubble>
      <div className="flex items-center gap-1.5 py-0.5">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="w-2 h-2 rounded-full"
            style={{ background: 'rgba(255,255,255,0.4)' }}
            animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
            transition={{ duration: 0.85, repeat: Infinity, delay: i * 0.2 }} />
        ))}
      </div>
    </ArenaBubble>
  );
}

/** Tappable choice chip */
function Chip({ label, sub, gold, onClick, disabled }: {
  label: string; sub?: string; gold?: boolean; onClick: () => void; disabled?: boolean;
}) {
  const [hov, setHov] = useState(false);
  return (
    <motion.button type="button" whileTap={{ scale: 0.96 }}
      onClick={onClick} disabled={disabled}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      className="text-left px-3.5 py-2.5 rounded-xl transition-all"
      style={{
        background: hov ? (gold ? 'rgba(212,168,67,0.18)' : 'rgba(255,255,255,0.08)') : (gold ? 'rgba(212,168,67,0.09)' : 'rgba(255,255,255,0.05)'),
        border: `1px solid ${hov ? (gold ? 'rgba(212,168,67,0.5)' : 'rgba(255,255,255,0.22)') : (gold ? 'rgba(212,168,67,0.25)' : 'rgba(255,255,255,0.1)')}`,
        opacity: disabled ? 0.4 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}>
      <div className="text-[13px] font-semibold leading-tight" style={{ color: gold ? '#D4A843' : '#F1F5F9' }}>{label}</div>
      {sub && <div className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{sub}</div>}
    </motion.button>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   RENDER ONE MESSAGE
   ───────────────────────────────────────────────────────────────────── */
function RenderMessage({
  msg, seatMap, basket, locale,
  onChipClick, onCancel, onAddSeat, onConfirm, reserving,
}: {
  msg: ChatMessage;
  seatMap: any;
  basket: BasketSeatEntry[];
  locale: string;
  onChipClick: (key: string, value?: string) => void;
  onCancel: () => void;
  onAddSeat: () => void;
  onConfirm: () => void;
  reserving: boolean;
}) {
  const loc = locale as 'en' | 'rw' | 'fr';

  if (msg.kind === 'typing') return <TypingBubble />;

  if (msg.from === 'user') {
    return <UserBubble text={msg.text || ''} sub={msg.chips?.[0]?.sub} />;
  }

  /* ── Arena text / chips ── */
  if (msg.kind === 'text' || msg.kind === 'chips') {
    return (
      <ArenaBubble>
        {msg.text && (
          <p className="text-[13px] font-medium leading-snug mb-2"
            style={{ color: 'rgba(255,255,255,0.88)' }}>
            {msg.text}
          </p>
        )}
        {msg.chips && msg.chips.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {msg.chips.map((c) => (
              <Chip key={c.key} label={c.label} sub={c.sub} gold={c.gold}
                onClick={() => onChipClick(c.key, c.value)} />
            ))}
          </div>
        )}
      </ArenaBubble>
    );
  }

  /* ── Section card ── */
  if (msg.kind === 'section') {
    const sec = seatMap?.sections?.find((s: any) => s.id === msg.sectionId);
    if (!sec) return null;
    return (
      <ArenaBubble>
        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(212,168,67,0.2)' }}>
          {/* Header */}
          <div className="px-3 py-2.5" style={{ background: 'rgba(212,168,67,0.08)' }}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest mb-0.5"
                  style={{ color: 'rgba(212,168,67,0.7)' }}>{sec.tier}</div>
                <div className="text-[14px] font-bold text-white">{sec.name}</div>
              </div>
              <div className="text-right">
                <div className="text-[13px] font-bold" style={{ color: '#D4A843' }}>{formatRWF(sec.minPriceRwf)}+</div>
                <div className="text-[10px]" style={{ color: 'rgba(255,255,255,0.4)' }}>{sec.availableSeats} available</div>
              </div>
            </div>
          </div>
          <div className="px-3 py-2 text-[11px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
            {sec.gateLabel}
          </div>
        </div>
        <div className="mt-2 flex gap-1.5 flex-wrap">
          <Chip label="Browse seats in 3D" sub="Zoom into this section"
            onClick={() => onChipClick('BROWSE_SEATS', sec.id)} />
          <Chip label="Best available" sub="Auto-pick the best seats" gold
            onClick={() => onChipClick('BEST_AVAIL', sec.id)} />
          <button type="button" onClick={onCancel}
            className="text-[11px] px-3 py-2 rounded-xl transition"
            style={{ color: 'rgba(255,255,255,0.3)', border: '1px solid rgba(255,255,255,0.08)' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.7)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.3)')}>
            Change section
          </button>
        </div>
      </ArenaBubble>
    );
  }

  /* ── Seat card ── */
  if (msg.kind === 'seat' && msg.seatData) {
    const d = msg.seatData;
    const inBasket = basket.some((b) => b.seatId === (d as any).seatId);
    return (
      <ArenaBubble>
        <div className="rounded-xl overflow-hidden mb-2" style={{ border: '1px solid rgba(37,99,235,0.3)' }}>
          <div className="px-3 py-2.5" style={{ background: 'rgba(37,99,235,0.1)' }}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest mb-0.5"
                  style={{ color: 'rgba(147,197,253,0.8)' }}>{d.tier} · {d.sectionName}</div>
                <div className="text-[14px] font-bold text-white">Row {d.rowLabel} · Seat {d.seatNumber}</div>
              </div>
              <div className="text-right">
                <div className="text-[14px] font-bold" style={{ color: '#D4A843' }}>{formatRWF(d.priceRwf)}</div>
                <div className="text-[10px]" style={{ color: 'rgba(255,255,255,0.4)' }}>{d.gateLabel}</div>
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {!inBasket ? (
            <motion.button type="button" whileTap={{ scale: 0.97 }} disabled={reserving}
              onClick={onAddSeat}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-bold transition"
              style={{ background: '#D4A843', color: '#071426' }}>
              <Check className="w-3.5 h-3.5" />
              {reserving ? 'Holding…' : `Hold this seat · ${formatRWF(d.priceRwf)}`}
            </motion.button>
          ) : (
            <div className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold"
              style={{ background: 'rgba(37,99,235,0.2)', color: '#93C5FD', border: '1px solid rgba(37,99,235,0.3)' }}>
              <Check className="w-3.5 h-3.5" /> Seat held
            </div>
          )}
          <button type="button" onClick={onCancel}
            className="text-[11px] px-3 py-2 rounded-xl transition"
            style={{ color: 'rgba(255,255,255,0.3)', border: '1px solid rgba(255,255,255,0.08)' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.7)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.3)')}>
            Pick another seat
          </button>
        </div>
      </ArenaBubble>
    );
  }

  /* ── Summary card ── */
  if (msg.kind === 'summary' && msg.summaryData) {
    const d = msg.summaryData;
    return (
      <ArenaBubble>
        <p className="text-[13px] font-semibold mb-3" style={{ color: 'rgba(255,255,255,0.88)' }}>
          Here's your booking summary. Ready to confirm?
        </p>
        <div className="rounded-xl overflow-hidden mb-3" style={{ border: '1px solid rgba(212,168,67,0.25)' }}>
          {[
            { label: 'Section',  value: `${d.sectionName} · ${d.tier}` },
            { label: 'Seat',     value: `Row ${d.rowLabel} · Seat ${d.seatNumber}` },
            { label: 'Tickets',  value: `${d.ticketCount}` },
            { label: 'Total',    value: formatRWF(d.priceRwf * d.ticketCount), gold: true },
            { label: 'Name',     value: d.name },
            { label: 'Email',    value: d.email },
            { label: 'Phone',    value: d.phone },
          ].map((row, i) => (
            <div key={i} className="flex items-center justify-between px-3 py-2"
              style={{ borderBottom: i < 6 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
              <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.4)' }}>{row.label}</span>
              <span className="text-[12px] font-semibold" style={{ color: (row as any).gold ? '#D4A843' : 'rgba(255,255,255,0.88)' }}>
                {row.value}
              </span>
            </div>
          ))}
        </div>
        <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={onConfirm}
          className="w-full py-3 rounded-xl text-[13px] font-bold flex items-center justify-center gap-2"
          style={{ background: '#D4A843', color: '#071426' }}>
          <Check className="w-4 h-4" />
          Confirm &amp; go to payment
        </motion.button>
      </ArenaBubble>
    );
  }

  return null;
}

/* ═════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═════════════════════════════════════════════════════════════════════ */
interface SeatChatProps {
  onAddToBasket: () => Promise<void>;
  onBestAvailable: () => Promise<void>;
  reserving: boolean;
  selectedCategoryId: string;
  setSelectedCategoryId: (id: string) => void;
  computedSeatPriceRwf: number;
  basketSubtotal: number;
  seatMap: any;
}

export function SeatChat({
  onAddToBasket, onBestAvailable, reserving,
  selectedCategoryId, setSelectedCategoryId,
  computedSeatPriceRwf, basketSubtotal, seatMap,
}: SeatChatProps) {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug: string }>();
  const { t, locale } = useTranslation();
  const loc = locale as 'en' | 'rw' | 'fr';

  const {
    cameraStage, setCameraStage,
    selectedSectionId, setSelectedSectionId,
    seatViewTarget, setSeatViewTarget,
    basket, setBasket, setBasketOpen,
    filterTier, filterAreaSide, filterCount, filterMaxPriceRwf,
    setFilters,
    chatMessages, pushChatMsg,
    chatStep, setChatStep,
    chatOpen, setChatOpen,
    checkoutFormData, setCheckoutFormData,
    resetChat,
    pushToast,
  } = useArenaStore();

  const inOverhead  = cameraStage === 'SEAT_MAP_OVERHEAD';
  const inZoom      = cameraStage === 'SECTION_ZOOM';
  const inSeatView  = cameraStage === 'SEAT_VIEW';

  const [textInput, setTextInput] = useState('');
  const [inputPlaceholder, setInputPlaceholder] = useState('');
  const [inputActive, setInputActive] = useState(false);
  const chatRef  = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  /* ── Scroll to bottom whenever messages change ── */
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [chatMessages]);

  /* ── Close on outside click ── */
  useEffect(() => {
    if (!chatOpen) return;
    const h = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        // Don't close if user is interacting with the 3D view
        const target = e.target as HTMLElement;
        if (target.closest('canvas')) return;
        setChatOpen(false);
      }
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [chatOpen, setChatOpen]);

  /* ── Bootstrap: send greeting when chat first opens ── */
  useEffect(() => {
    if (!chatOpen || chatMessages.length > 0) return;
    sendGreeting();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatOpen]);

  /* ── PATH A WATCHER: react to 3D interactions ── */
  /* Section selected directly in 3D → narrate it */
  const prevSectionId = useRef<string | null>(null);
  useEffect(() => {
    if (!chatOpen) return;
    if (!selectedSectionId || selectedSectionId === prevSectionId.current) return;
    if (chatStep === 'IDLE' || chatStep === 'TIER_SELECT' || chatStep === 'SIDE_SELECT' || chatStep === 'SECTION_SELECT') {
      prevSectionId.current = selectedSectionId;
      const sec = seatMap?.sections?.find((s: any) => s.id === selectedSectionId);
      if (!sec) return;
      // Add typing then section card
      pushChatMsg({ from: 'arena', kind: 'typing' });
      setTimeout(() => {
        pushChatMsg({ from: 'arena', kind: 'text', text: `You selected a section. Here are the details:` });
        pushChatMsg({ from: 'arena', kind: 'section', sectionId: selectedSectionId });
        setChatStep('SECTION_CHOSEN');
      }, 600);
    }
  }, [selectedSectionId, chatOpen, chatStep, seatMap, pushChatMsg, setChatStep]);

  /* Seat selected directly in 3D → narrate it */
  const prevSeatId = useRef<string | null>(null);
  useEffect(() => {
    if (!chatOpen) return;
    if (!seatViewTarget) return;
    const seatKey = `${seatViewTarget.section.id}-${seatViewTarget.seat.id}`;
    if (seatKey === prevSeatId.current) return;
    if (chatStep === 'SECTION_CHOSEN' || chatStep === 'SEAT_BROWSE') {
      prevSeatId.current = seatKey;
      pushChatMsg({ from: 'arena', kind: 'typing' });
      setTimeout(() => {
        pushChatMsg({
          from: 'arena', kind: 'seat',
          seatData: {
            seatId: seatViewTarget.seat.id,
            rowLabel: seatViewTarget.rowLabel,
            seatNumber: seatViewTarget.seat.seatNumber,
            priceRwf: seatViewTarget.seat.priceRwf,
            tier: seatViewTarget.section.tier,
            sectionName: seatViewTarget.section.name,
            gateLabel: seatViewTarget.section.gateLabel,
          } as any,
        });
        setChatStep('SEAT_CHOSEN');
      }, 600);
    }
  }, [seatViewTarget, chatOpen, chatStep, pushChatMsg, setChatStep]);

  /* ── Helpers ── */
  const sendGreeting = () => {
    setChatStep('TIER_SELECT');
    const tiers = buildTierChips();
    pushChatMsg({
      from: 'arena', kind: 'chips',
      text: `Hey! Welcome to BK Arena Kigali.\nWhere would you like to sit?`,
      chips: [
        ...tiers,
        { key: 'BEST', label: 'Find the best seats for me', sub: `${filterCount} tickets · max ${formatRWF(filterMaxPriceRwf)}`, gold: true },
      ],
    });
  };

  const buildTierChips = () => {
    if (!seatMap) return [];
    const stats: Record<string, { available: number; minPrice: number }> = {};
    for (const s of seatMap.sections) {
      if (!stats[s.tier]) stats[s.tier] = { available: 0, minPrice: Infinity };
      stats[s.tier].available += s.availableSeats;
      if (s.minPriceRwf < stats[s.tier].minPrice) stats[s.tier].minPrice = s.minPriceRwf;
    }
    const tierLabels: Record<string, string> = {
      COURTSIDE: t.ticketing.areaCourtside,
      VIP: t.ticketing.areaVip,
      LOWER: t.ticketing.areaLower,
      UPPER: t.ticketing.areaUpper,
      FLOOR: t.ticketing.areaFloor,
    };
    return Object.entries(stats)
      .filter(([, v]) => v.available > 0)
      .map(([tier, v]) => ({
        key: `TIER_${tier}`,
        value: tier,
        label: tierLabels[tier] || tier,
        sub: `from ${formatRWF(v.minPrice)} · ${v.available} seats`,
      }));
  };

  const addTypingThen = (delay: number, fn: () => void) => {
    pushChatMsg({ from: 'arena', kind: 'typing' });
    setTimeout(fn, delay);
  };

  /* ── Chip tap handler (Path B) ── */
  const handleChipClick = (key: string, value?: string) => {
    /* Tier selected */
    if (key.startsWith('TIER_')) {
      const tier = value!;
      setFilters({ filterTier: tier, filterAreaSide: 'ANY' });
      const tierLabels: Record<string, string> = {
        COURTSIDE: t.ticketing.areaCourtside,
        VIP: t.ticketing.areaVip,
        LOWER: t.ticketing.areaLower,
        UPPER: t.ticketing.areaUpper,
        FLOOR: t.ticketing.areaFloor,
      };
      pushChatMsg({ from: 'user', kind: 'text', text: tierLabels[tier] || tier });
      const sides = TIER_SIDES[tier] || [];
      if (sides.length > 0) {
        setChatStep('SIDE_SELECT');
        addTypingThen(650, () => {
          pushChatMsg({
            from: 'arena', kind: 'chips',
            text: `Great choice! Which side of the arena would you prefer?`,
            chips: [
              { key: 'SIDE_ANY', label: 'Any side', sub: 'Show all sections' },
              ...sides.map((s) => ({ key: `SIDE_${s.key}`, value: s.key, label: s[loc], sub: `${countSideSeats(tier, s.key)} seats` })),
            ],
          });
        });
      } else {
        setChatStep('SECTION_SELECT');
        showSectionList(tier, 'ANY');
      }
      return;
    }

    /* Side selected */
    if (key.startsWith('SIDE_')) {
      const side = key === 'SIDE_ANY' ? 'ANY' : value!;
      setFilters({ filterAreaSide: side });
      pushChatMsg({ from: 'user', kind: 'text', text: side === 'ANY' ? 'Any side' : (TIER_SIDES[filterTier]?.find((s) => s.key === side)?.[loc] ?? side) });
      setChatStep('SECTION_SELECT');
      showSectionList(filterTier, side);
      return;
    }

    /* Section selected via chat */
    if (key.startsWith('SEC_')) {
      const secId = value!;
      setSelectedSectionId(secId);
      setCameraStage('SECTION_ZOOM');
      prevSectionId.current = secId;
      const sec = seatMap?.sections?.find((s: any) => s.id === secId);
      pushChatMsg({ from: 'user', kind: 'text', text: sec?.name || 'Section' });
      addTypingThen(600, () => {
        pushChatMsg({ from: 'arena', kind: 'section', sectionId: secId });
        setChatStep('SECTION_CHOSEN');
      });
      return;
    }

    /* Browse seats */
    if (key === 'BROWSE_SEATS') {
      const secId = value || selectedSectionId;
      if (secId) { setSelectedSectionId(secId); setCameraStage('SECTION_ZOOM'); }
      setChatStep('SEAT_BROWSE');
      addTypingThen(500, () => {
        pushChatMsg({ from: 'arena', kind: 'text', text: `The section is now zoomed in. Click any available seat in the 3D view to select it. I'll show you the details here.` });
      });
      return;
    }

    /* Best available */
    if (key === 'BEST' || key === 'BEST_AVAIL') {
      pushChatMsg({ from: 'user', kind: 'text', text: 'Find the best seats for me' });
      addTypingThen(600, async () => {
        pushChatMsg({ from: 'arena', kind: 'text', text: `Finding the best available seats for you…` });
        try {
          await onBestAvailable();
          // After best available, basket will be populated — go to collect info
          addTypingThen(800, () => startCollectingInfo());
        } catch {
          pushChatMsg({ from: 'arena', kind: 'text', text: `Sorry, I couldn't find matching seats. Try adjusting your filters.` });
        }
      });
      return;
    }

    /* Collecting info responses */
    if (key === 'INPUT_NAME') {
      setCheckoutFormData({ name: value || '' });
      pushChatMsg({ from: 'user', kind: 'text', text: value || '' });
      addTypingThen(500, () => askEmail());
      return;
    }
    if (key === 'INPUT_EMAIL') {
      setCheckoutFormData({ email: value || '' });
      pushChatMsg({ from: 'user', kind: 'text', text: value || '' });
      addTypingThen(500, () => askPhone());
      return;
    }
    if (key === 'INPUT_PHONE') {
      setCheckoutFormData({ phone: value || '' });
      pushChatMsg({ from: 'user', kind: 'text', text: value || '' });
      addTypingThen(500, () => showSummary());
      return;
    }
  };

  const countSideSeats = (tier: string, side: string) => {
    if (!seatMap) return 0;
    return seatMap.sections
      .filter((s: any) => s.tier === tier && (side === 'ANY' || s.areaSide === side))
      .reduce((a: number, s: any) => a + s.availableSeats, 0);
  };

  const showSectionList = (tier: string, side: string) => {
    const sections = seatMap?.sections?.filter((s: any) =>
      (tier === 'ANY' || s.tier === tier) &&
      (side === 'ANY' || s.areaSide === side) &&
      s.availableSeats > 0
    ) || [];
    addTypingThen(700, () => {
      if (sections.length === 0) {
        pushChatMsg({ from: 'arena', kind: 'text', text: `No sections available with those filters. Try a different tier or side.` });
        return;
      }
      /* Highlight all matching sections in 3D */
      setFilters({ filterTier: tier !== 'ANY' ? tier : 'ANY', filterAreaSide: side });
      pushChatMsg({
        from: 'arena', kind: 'chips',
        text: `I found ${sections.length} section${sections.length !== 1 ? 's' : ''}. Tap one to zoom in:`,
        chips: sections.slice(0, 10).map((s: any) => ({
          key: `SEC_${s.id}`,
          value: s.id,
          label: s.name,
          sub: `${s.gateLabel} · ${formatRWF(s.minPriceRwf)}+ · ${s.availableSeats} open`,
        })),
      });
    });
  };

  const startCollectingInfo = () => {
    setChatStep('COLLECT_NAME');
    setInputActive(true);
    setInputPlaceholder('Your full name…');
    pushChatMsg({ from: 'arena', kind: 'text', text: `Your seats are held for 10 minutes.\n\nTo complete your booking, I just need a few details.\n\nWhat is your full name?` });
  };

  const askEmail = () => {
    setChatStep('COLLECT_EMAIL');
    setInputPlaceholder('your@email.com');
    pushChatMsg({ from: 'arena', kind: 'text', text: `And your email address?` });
  };

  const askPhone = () => {
    setChatStep('COLLECT_PHONE');
    setInputPlaceholder('+250 7XX XXX XXX');
    pushChatMsg({ from: 'arena', kind: 'text', text: `Your phone number for the ticket confirmation?` });
  };

  const showSummary = () => {
    setChatStep('SUMMARY');
    setInputActive(false);
    const form = useArenaStore.getState().checkoutFormData;
    const sv = useArenaStore.getState().seatViewTarget;
    const b = useArenaStore.getState().basket;
    pushChatMsg({
      from: 'arena', kind: 'summary',
      summaryData: {
        name: form.name,
        email: form.email,
        phone: form.phone,
        sectionName: sv?.section?.name || b[0]?.sectionName || '—',
        rowLabel: sv?.rowLabel || b[0]?.rowLabel || '—',
        seatNumber: sv?.seat?.seatNumber || b[0]?.seatNumber || 0,
        tier: sv?.section?.tier || '—',
        priceRwf: sv?.seat?.priceRwf || b[0]?.basePriceRwf || 0,
        ticketCount: b.length || 1,
      },
    });
  };

  /* Cancel / change */
  const handleCancel = () => {
    setSeatViewTarget(null);
    prevSeatId.current = null;
    if (chatStep === 'SEAT_CHOSEN' || chatStep === 'SEAT_BROWSE') {
      setChatStep('SECTION_CHOSEN');
      prevSectionId.current = selectedSectionId;
      addTypingThen(400, () => {
        pushChatMsg({ from: 'arena', kind: 'text', text: `No problem! Click a different seat in the 3D view, or choose another section.` });
        pushChatMsg({ from: 'arena', kind: 'section', sectionId: selectedSectionId! });
      });
    } else {
      setChatStep('TIER_SELECT');
      setSelectedSectionId(null);
      prevSectionId.current = null;
      setCameraStage('SEAT_MAP_OVERHEAD');
      addTypingThen(400, () => {
        pushChatMsg({ from: 'arena', kind: 'chips', text: `No problem! Let's start over. Where would you like to sit?`, chips: [
          ...buildTierChips(),
          { key: 'BEST', label: 'Find the best seats for me', gold: true },
        ]});
      });
    }
  };

  /* Add seat */
  const handleAddSeat = async () => {
    await onAddToBasket();
    addTypingThen(700, () => startCollectingInfo());
  };

  /* Confirm → pre-fill checkout and navigate */
  const handleConfirm = () => {
    setChatStep('CONFIRMED');
    pushChatMsg({ from: 'user', kind: 'text', text: 'Confirm & pay' });
    addTypingThen(500, () => {
      pushChatMsg({ from: 'arena', kind: 'text', text: `Perfect! Taking you to payment now…` });
      setTimeout(() => navigate('/checkout'), 900);
    });
  };

  /* Text input submission (name / email / phone) */
  const handleTextSubmit = () => {
    const val = textInput.trim();
    if (!val) return;
    setTextInput('');
    if (chatStep === 'COLLECT_NAME')  handleChipClick('INPUT_NAME',  val);
    if (chatStep === 'COLLECT_EMAIL') handleChipClick('INPUT_EMAIL', val);
    if (chatStep === 'COLLECT_PHONE') handleChipClick('INPUT_PHONE', val);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleTextSubmit();
  };

  /* ── BASKET SUBTOTAL ── */
  const hasBasket = basket.length > 0;

  /* ── COLLAPSED PILL LABEL ── */
  const pillLabel = (() => {
    if (inSeatView && seatViewTarget) return `${seatViewTarget.section.name} · Row ${seatViewTarget.rowLabel} · Seat ${seatViewTarget.seat.seatNumber}`;
    if (inZoom) {
      const sec = seatMap?.sections?.find((s: any) => s.id === selectedSectionId);
      return sec ? `${sec.name} · ${sec.availableSeats} available` : 'Section selected';
    }
    if (hasBasket) return `${basket.length} seat${basket.length > 1 ? 's' : ''} held · ${formatRWF(basketSubtotal)}`;
    return null;
  })();

  /* ══════════════════════════════════════════════════════════════════
     RENDER
     ══════════════════════════════════════════════════════════════════ */
  return (
    <div ref={panelRef} className="w-full max-w-xl">

      {/* ── Full chat panel ── */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            className="mb-2 rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            style={{
              background: 'rgba(6,10,20,0.99)',
              border: '1px solid rgba(255,255,255,0.1)',
              backdropFilter: 'blur(32px)',
              maxHeight: '72dvh',
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full flex items-center justify-center"
                  style={{ background: 'linear-gradient(145deg,#1a3660,#0d1f40)', border: '1.5px solid rgba(212,168,67,0.5)' }}>
                  <span className="text-[8px] font-black tracking-widest" style={{ color: '#D4A843' }}>BK</span>
                </div>
                <div>
                  <div className="text-[13px] font-bold text-white">BK Arena</div>
                  <div className="flex items-center gap-1.5">
                    <motion.span className="w-1.5 h-1.5 rounded-full bg-green-400"
                      animate={{ opacity: [1, 0.4, 1] }}
                      transition={{ duration: 2, repeat: Infinity }} />
                    <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.4)' }}>Seat assistant · online</span>
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setChatOpen(false)}
                className="w-7 h-7 rounded-full flex items-center justify-center transition"
                style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.5)' }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'white')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.5)')}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Messages */}
            <div ref={chatRef} className="flex-1 overflow-y-auto px-4 py-4 no-scrollbar space-y-0">
              {chatMessages.length === 0 && (
                <div className="flex items-center justify-center py-8">
                  <div className="text-center">
                    <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center"
                      style={{ background: 'rgba(212,168,67,0.1)', border: '1px solid rgba(212,168,67,0.2)' }}>
                      <MessageCircle className="w-5 h-5" style={{ color: '#D4A843' }} />
                    </div>
                    <p className="text-[12px]" style={{ color: 'rgba(255,255,255,0.3)' }}>Starting chat…</p>
                  </div>
                </div>
              )}
              {chatMessages.map((msg) => (
                <RenderMessage
                  key={msg.id}
                  msg={msg}
                  seatMap={seatMap}
                  basket={basket}
                  locale={locale}
                  onChipClick={handleChipClick}
                  onCancel={handleCancel}
                  onAddSeat={handleAddSeat}
                  onConfirm={handleConfirm}
                  reserving={reserving}
                />
              ))}
            </div>

            {/* Text input — only shown when collecting info */}
            <AnimatePresence>
              {inputActive && (chatStep === 'COLLECT_NAME' || chatStep === 'COLLECT_EMAIL' || chatStep === 'COLLECT_PHONE') && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="shrink-0 px-3 pb-3 pt-2"
                  style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <div className="flex items-center gap-2 rounded-2xl px-3 py-2"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <input
                      type={chatStep === 'COLLECT_EMAIL' ? 'email' : chatStep === 'COLLECT_PHONE' ? 'tel' : 'text'}
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={inputPlaceholder}
                      autoFocus
                      className="flex-1 bg-transparent text-[13px] text-white placeholder-white/25 outline-none"
                    />
                    <button type="button" onClick={handleTextSubmit}
                      disabled={!textInput.trim()}
                      className="w-7 h-7 rounded-xl flex items-center justify-center transition"
                      style={{
                        background: textInput.trim() ? '#D4A843' : 'rgba(255,255,255,0.08)',
                        color: textInput.trim() ? '#071426' : 'rgba(255,255,255,0.3)',
                      }}>
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Basket bar at bottom of chat */}
            {hasBasket && chatStep !== 'COLLECT_NAME' && chatStep !== 'COLLECT_EMAIL' && chatStep !== 'COLLECT_PHONE' && chatStep !== 'SUMMARY' && chatStep !== 'CONFIRMED' && (
              <div className="shrink-0 px-4 pb-3 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="flex items-center justify-between gap-3">
                  <div className="text-[11px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
                    <span className="font-bold text-white">{basket.length} seat{basket.length > 1 ? 's' : ''}</span> held · {formatRWF(basketSubtotal)}
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setBasketOpen(true)}
                      className="flex items-center gap-1.5 h-7 px-2.5 rounded-xl text-[11px] font-semibold transition"
                      style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <ShoppingBag className="w-3 h-3" /> View basket
                    </button>
                    <button type="button" onClick={() => startCollectingInfo()}
                      className="flex items-center gap-1.5 h-7 px-2.5 rounded-xl text-[11px] font-bold"
                      style={{ background: '#D4A843', color: '#071426' }}>
                      Continue →
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Trigger pill ── */}
      <motion.button type="button"
        onClick={() => { setChatOpen(!chatOpen); }}
        whileTap={{ scale: 0.99 }}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left shadow-2xl transition-all"
        style={{
          background: 'rgba(8,12,22,0.97)',
          border: chatOpen ? '1px solid rgba(212,168,67,0.4)' : '1px solid rgba(255,255,255,0.1)',
          backdropFilter: 'blur(28px)',
        }}
      >
        {/* BK avatar */}
        <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center"
          style={{ background: 'linear-gradient(145deg,#1a3660,#0d1f40)', border: '1.5px solid rgba(212,168,67,0.5)' }}>
          <span className="text-[8px] font-black tracking-widest" style={{ color: '#D4A843' }}>BK</span>
        </div>

        {/* Prompt / status */}
        <div className="flex-1 min-w-0">
          {pillLabel
            ? <span className="text-[12px] font-semibold text-white truncate block">{pillLabel}</span>
            : <span className="text-[13px] font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Where do you want to sit?</span>
          }
          {chatMessages.length > 0 && !chatOpen && (
            <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.3)' }}>Tap to continue chat</span>
          )}
        </div>

        {/* Right: basket or browse */}
        {hasBasket ? (
          <button type="button"
            onClick={(e) => { e.stopPropagation(); setBasketOpen(true); }}
            className="flex items-center gap-1.5 h-7 px-2.5 rounded-xl text-[11px] font-bold shrink-0"
            style={{ background: '#D4A843', color: '#071426' }}>
            <ShoppingBag className="w-3 h-3" />
            {basket.length} · {formatRWF(basketSubtotal)}
          </button>
        ) : (
          <span className="text-[11px] font-semibold px-3 py-1.5 rounded-xl shrink-0"
            style={{ background: 'rgba(212,168,67,0.1)', color: '#D4A843', border: '1px solid rgba(212,168,67,0.2)' }}>
            Chat
          </span>
        )}
      </motion.button>
    </div>
  );
}
