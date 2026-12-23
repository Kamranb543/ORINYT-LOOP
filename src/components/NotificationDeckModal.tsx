import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import type { CustomerRecord, Restaurant } from '@/src/types/orinyt';
import { formatCardExpiryDate, formatRelativeTime } from '@/src/utils/format';

interface NotificationDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  restaurant: Restaurant;
  cards: CustomerRecord[];
  onClaimCard: (customer: CustomerRecord) => Promise<void>;
  onDismissCard: (customer: CustomerRecord) => Promise<void>;
}

export function NotificationDeckModal({
  isOpen,
  onClose,
  restaurant,
  cards,
  onClaimCard,
  onDismissCard,
}: NotificationDeckModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [exitingId, setExitingId] = useState<string | null>(null);
  const [claimedToast, setClaimedToast] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.activeCode.toLowerCase().includes(q) ||
        c.whatsapp.toLowerCase().includes(q),
    );
  }, [cards, searchQuery]);

  // Snap to first matching card when search changes
  useEffect(() => {
    setActiveIndex(0);
  }, [searchQuery]);

  // Keep activeIndex in bounds as cards are claimed/dismissed
  useEffect(() => {
    if (filteredCards.length === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= filteredCards.length) {
      setActiveIndex(filteredCards.length - 1);
    }
  }, [filteredCards.length, activeIndex]);

  // Keyboard navigation: ArrowLeft, ArrowRight, Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTypingInInput =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (isTypingInInput) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIndex((prev) =>
          Math.min(Math.max(0, filteredCards.length - 1), prev + 1),
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, filteredCards.length]);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setActiveIndex(0);
      setClaimedToast(null);
      setTimeout(() => searchInputRef.current?.focus(), 120);
    }
  }, [isOpen]);

  const handleClaim = async (customer: CustomerRecord) => {
    if (exitingId) return;
    setExitingId(customer.id);
    setClaimedToast(`${customer.name} · Reward claimed & streak advanced`);
    await new Promise((r) => setTimeout(r, 260));
    try {
      await onClaimCard(customer);
    } finally {
      setExitingId(null);
      setTimeout(() => setClaimedToast(null), 2200);
    }
  };

  const handleDismiss = async (customer: CustomerRecord) => {
    if (exitingId) return;
    setExitingId(customer.id);
    await new Promise((r) => setTimeout(r, 200));
    try {
      await onDismissCard(customer);
    } finally {
      setExitingId(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Live customer notification deck"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#050507]/82 backdrop-blur-xl p-4 sm:p-8"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          {/* Top bar with Search + Close */}
          <div className="max-w-3xl w-full mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 z-20">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#A19E95] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find Code or Name..."
                className="w-full h-11 pl-10 pr-9 rounded-xl bg-[#131316]/95 border border-white/15 text-sm text-[#F5F4F0] placeholder:text-[#8C8980] focus:outline-none focus:border-[#D4A044] focus:ring-1 focus:ring-[#D4A044]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8C8980] hover:text-[#F5F4F0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
              <span className="text-xs text-[#A19E95] tabular-nums whitespace-nowrap">
                {filteredCards.length} pending
              </span>
              <button
                type="button"
                onClick={onClose}
                className="h-11 px-4 rounded-xl bg-[#131316]/95 border border-white/15 hover:border-white/30 text-sm text-[#F5F4F0] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="w-4 h-4" />
                <span>Close</span>
              </button>
            </div>
          </div>

          {/* Toast confirmation */}
          <AnimatePresence>
            {claimedToast && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="fixed top-24 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D4A044] text-[#0B0B0D] text-xs font-semibold shadow-lg whitespace-nowrap"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>{claimedToast}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Coverflow Stage */}
          <div
            className="relative flex-1 flex items-center justify-center overflow-hidden my-4"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
              touchStartX.current = null;
              if (delta < -45) {
                setActiveIndex((prev) =>
                  Math.min(Math.max(0, filteredCards.length - 1), prev + 1),
                );
              } else if (delta > 45) {
                setActiveIndex((prev) => Math.max(0, prev - 1));
              }
            }}
          >
            {filteredCards.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center max-w-sm mx-auto px-6 py-10 rounded-2xl bg-[#131316]/90 border border-white/10"
              >
                <p className="font-display font-semibold text-lg text-[#F5F4F0]">
                  {searchQuery ? 'No matching cards' : 'All scans reviewed'}
                </p>
                <p className="text-sm text-[#A19E95] mt-2 leading-relaxed">
                  {searchQuery
                    ? `No pending cards match "${searchQuery}". Try another code or name.`
                    : 'Trigger "Simulate Scan" from the dashboard to test live arrivals in the deck.'}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-5 px-5 py-2.5 rounded-lg bg-[#D4A044] hover:bg-[#E2B55A] text-[#0B0B0D] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Back to Dashboard
                </button>
              </motion.div>
            ) : (
              <>
                {/* Prev button */}
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
                  disabled={activeIndex === 0}
                  aria-label="Previous card"
                  className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-[#131316]/90 border border-white/15 text-[#F5F4F0] hover:border-[#D4A044] disabled:opacity-25 disabled:pointer-events-none transition-colors z-30 absolute left-2 md:left-8 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                {/* Deck cards */}
                <div className="relative w-full max-w-[440px] h-[380px] sm:h-[370px] flex items-center justify-center">
                  <AnimatePresence initial={false}>
                    {filteredCards.map((card, index) => {
                      const offset = index - activeIndex;
                      if (Math.abs(offset) > 2) return null;

                      const isCenter = offset === 0;
                      const isExiting = exitingId === card.id;
                      const totalSteps = restaurant.streakSteps.length || 5;
                      const clampedStep = Math.min(Math.max(1, card.currentStep), totalSteps);
                      const stepMeta =
                        restaurant.streakSteps.find(
                          (s) => s.step === clampedStep,
                        ) ?? restaurant.streakSteps[0];

                      const translateX = offset * 210;
                      const scale = isCenter ? 1 : Math.abs(offset) === 1 ? 0.84 : 0.7;
                      const opacity = isExiting
                        ? 0
                        : isCenter
                          ? 1
                          : Math.abs(offset) === 1
                            ? 0.48
                            : 0.18;

                      return (
                        <motion.div
                          key={card.id}
                          initial={{ opacity: 0, scale: 0.86, x: translateX + 80 }}
                          animate={{
                            x: isExiting ? 0 : translateX,
                            y: isExiting ? -90 : Math.abs(offset) * 10,
                            scale: isExiting ? 0.88 : scale,
                            opacity,
                          }}
                          exit={{ opacity: 0, y: -110, scale: 0.85 }}
                          transition={{
                            type: 'spring',
                            stiffness: 320,
                            damping: 30,
                          }}
                          style={{ zIndex: 20 - Math.abs(offset) }}
                          onClick={() => {
                            if (!isCenter) setActiveIndex(index);
                          }}
                          className={`absolute inset-x-0 mx-auto w-full max-w-[380px] sm:max-w-[420px] rounded-2xl p-6 sm:p-7 flex flex-col justify-between min-h-[340px] transition-colors ${
                            isCenter
                              ? 'bg-[#151519] border border-[#D4A044]/75 shadow-[0_28px_80px_rgba(0,0,0,0.8)]'
                              : 'bg-[#111114] border border-white/10 cursor-pointer'
                          }`}
                        >
                          {/* Header metadata */}
                          <div>
                            <div className="flex items-center justify-between gap-3 text-xs">
                              <span className="font-mono font-semibold text-[#F2C96B] tabular-nums">
                                STEP {clampedStep} / {totalSteps}
                              </span>
                              <span className="text-[#B8B4AA] tabular-nums">
                                {formatRelativeTime(card.lastVisit)}
                              </span>
                            </div>

                            <h3 className="font-display font-bold text-2xl sm:text-[28px] text-white leading-tight mt-4 break-words">
                              {card.name}
                            </h3>
                            <p className="font-mono text-xs text-[#B8B4AA] mt-1 tabular-nums">
                              {card.whatsapp}
                            </p>
                          </div>

                          {/* Code & Reward Focus */}
                          <div className="my-5 py-4 border-y border-white/10 flex items-end justify-between gap-4">
                            <div>
                              <p className="text-[11px] text-[#9E9A90]">Reward to honor</p>
                              <p className="font-display font-semibold text-base text-white mt-0.5">
                                {stepMeta?.reward}
                              </p>
                              <p className="text-[11px] text-[#CFCBC1] mt-1 tabular-nums">
                                Expires {formatCardExpiryDate(card.expiresAt)}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-[11px] text-[#9E9A90]">Code</p>
                              <p className="font-mono font-bold text-xl text-[#F2C96B] tracking-wider tabular-nums">
                                {card.activeCode}
                              </p>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              disabled={!isCenter || Boolean(exitingId)}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleClaim(card);
                              }}
                              className="flex-1 h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#D4A044] hover:bg-[#E2B55A] text-[#0B0B0D] font-semibold text-sm transition-colors cursor-pointer active:scale-[0.98] disabled:opacity-50"
                            >
                              <Check className="w-4 h-4 stroke-[2.5]" />
                              <span>Mark as Claimed</span>
                            </button>

                            <button
                              type="button"
                              disabled={!isCenter || Boolean(exitingId)}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleDismiss(card);
                              }}
                              className="h-11 px-4 rounded-lg border border-white/15 bg-transparent hover:bg-white/6 text-sm text-[#D6D3CB] transition-colors cursor-pointer active:scale-[0.98] disabled:opacity-50 whitespace-nowrap"
                            >
                              Dismiss
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>

                {/* Next button */}
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) =>
                      Math.min(Math.max(0, filteredCards.length - 1), prev + 1),
                    )
                  }
                  disabled={activeIndex >= filteredCards.length - 1}
                  aria-label="Next card"
                  className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-[#131316]/90 border border-white/15 text-[#F5F4F0] hover:border-[#D4A044] disabled:opacity-25 disabled:pointer-events-none transition-colors z-30 absolute right-2 md:right-8 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Bottom hint & index dots */}
          <div className="max-w-3xl w-full mx-auto flex flex-col items-center gap-3 z-20">
            {filteredCards.length > 1 && (
              <div className="flex items-center gap-1.5">
                {filteredCards.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Jump to ${c.name}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === activeIndex
                        ? 'w-6 bg-[#D4A044]'
                        : 'w-1.5 bg-white/25 hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>
            )}
            <p className="text-xs text-[#8C8980] text-center">
              Use ArrowLeft / ArrowRight or swipe · Press Escape to close
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
