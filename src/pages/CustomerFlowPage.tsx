import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { ArrowRight, Check, Download, Lock } from 'lucide-react';
import { RestaurantLogoMark } from '@/src/components/RestaurantLogoMark';
import { StreakCard } from '@/src/components/StreakCard';
import { useDemoStore } from '@/src/context/DemoStoreContext';
import {
  formatPakistanPhone,
  getCustomerById,
  isValidPakistanPhone,
} from '@/src/services/api';
import type { CustomerRecord } from '@/src/types/orinyt';

interface CustomerFlowPageProps {
  slug?: string;
}

interface NameConflictState {
  existingCustomer: CustomerRecord;
  proposedName: string;
}

export function CustomerFlowPage({ slug }: CustomerFlowPageProps) {
  const {
    restaurants,
    activeRestaurant,
    authenticatedRestaurant,
    resetVersion,
    setActiveRestaurantSlug,
    getRememberedCustomerId,
    setRememberedCustomerId,
    lookupCustomer,
    registerCustomer,
    changeCustomerName,
  } = useDemoStore();

  const currentRestaurant = authenticatedRestaurant ?? activeRestaurant;

  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [welcomeBanner, setWelcomeBanner] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);
  const [nameConflict, setNameConflict] = useState<NameConflictState | null>(null);
  const [isResolvingConflict, setIsResolvingConflict] = useState(false);

  const exportCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (slug && restaurants.some((r) => r.slug === slug)) {
      setActiveRestaurantSlug(slug);
    }
  }, [slug, restaurants, setActiveRestaurantSlug]);

  useEffect(() => {
    setHeroImgError(false);
  }, [currentRestaurant?.id]);

  // Auto-recognize returning visitor via localStorage for this restaurant
  useEffect(() => {
    let cancelled = false;
    if (!currentRestaurant) return;

    const savedId = getRememberedCustomerId(currentRestaurant.id);
    if (!savedId) {
      setCustomer(null);
      setWelcomeBanner(null);
      return;
    }

    void (async () => {
      const record = await getCustomerById(savedId);
      if (cancelled) return;
      if (record && record.restaurantId === currentRestaurant.id) {
        setCustomer(record);
        setWelcomeBanner(`Welcome back, ${record.name}!`);
      } else {
        setRememberedCustomerId(currentRestaurant.id, null);
        setCustomer(null);
        setWelcomeBanner(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [currentRestaurant, resetVersion, getRememberedCustomerId, setRememberedCustomerId]);

  if (!currentRestaurant) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[#A19E95] text-sm px-4">
        Loading restaurant streak card...
      </div>
    );
  }

  const totalSteps = currentRestaurant.streakSteps.length || 5;
  const clampedStep = customer
    ? Math.min(Math.max(1, customer.currentStep), totalSteps)
    : 1;

  const handleUnifiedSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = fullName.trim();
    if (!isValidPakistanPhone(whatsapp)) {
      setErrorMsg('Enter a valid 11-digit Pakistani WhatsApp number (03xx-xxxxxxx).');
      return;
    }
    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formatted = formatPakistanPhone(whatsapp);
      const existing = await lookupCustomer(currentRestaurant.id, formatted);

      if (existing) {
        const sameName =
          existing.name.trim().toLowerCase() === trimmedName.toLowerCase();

        if (!sameName) {
          setNameConflict({
            existingCustomer: existing,
            proposedName: trimmedName,
          });
          return;
        }

        const result = await registerCustomer(currentRestaurant.id, {
          name: existing.name,
          whatsapp: formatted,
        });
        setCustomer(result.customer);
        setWelcomeBanner(`Welcome back, ${result.customer.name}!`);
        setFullName('');
        setWhatsapp('');
        return;
      }

      const result = await registerCustomer(currentRestaurant.id, {
        name: trimmedName,
        whatsapp: formatted,
      });
      setCustomer(result.customer);
      setWelcomeBanner(`Card unlocked for ${result.customer.name}!`);
      setFullName('');
      setWhatsapp('');
    } catch {
      setErrorMsg('Could not verify your number. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeepExistingName = async () => {
    if (!nameConflict || isResolvingConflict) return;
    setIsResolvingConflict(true);
    try {
      const { existingCustomer } = nameConflict;
      const result = await registerCustomer(currentRestaurant.id, {
        name: existingCustomer.name,
        whatsapp: existingCustomer.whatsapp,
      });
      setCustomer(result.customer);
      setWelcomeBanner(`Welcome back, ${result.customer.name}!`);
      setNameConflict(null);
      setFullName('');
      setWhatsapp('');
    } finally {
      setIsResolvingConflict(false);
    }
  };

  const handleUpdateToNewName = async () => {
    if (!nameConflict || isResolvingConflict) return;
    setIsResolvingConflict(true);
    try {
      const updated = await changeCustomerName(
        nameConflict.existingCustomer.id,
        nameConflict.proposedName,
      );
      setCustomer(updated);
      setWelcomeBanner(`Welcome back, ${updated.name}!`);
      setNameConflict(null);
      setFullName('');
      setWhatsapp('');
    } finally {
      setIsResolvingConflict(false);
    }
  };

  const handleDownloadCard = async () => {
    if (!exportCardRef.current || !customer || isDownloading) return;
    setIsDownloading(true);
    try {
      const dataUrl = await toPng(exportCardRef.current, {
        cacheBust: true,
        pixelRatio: 2.5,
        backgroundColor: '#0B0B0D',
      });
      const link = document.createElement('a');
      link.download = `orinyt-loop-${currentRestaurant.slug}-${customer.activeCode}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      setErrorMsg('Unable to export card image in this browser.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSwitchVisitor = () => {
    setRememberedCustomerId(currentRestaurant.id, null);
    setCustomer(null);
    setWelcomeBanner(null);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F5F4F0] pt-18 sm:pt-20 pb-14 px-3.5 sm:px-6">
      <div className="max-w-5xl mx-auto">
        {/* Restaurant Header (no tenant switcher buttons) */}
        <div className="flex items-center gap-3 mb-6 sm:mb-8">
          <RestaurantLogoMark
            logoUrl={currentRestaurant.logoUrl}
            name={currentRestaurant.name}
            containerClassName="w-10 h-10 rounded-xl bg-[#131316] border border-white/10 text-[#E2B55A]"
            iconClassName="w-5 h-5"
          />
          <div className="min-w-0">
            <p className="font-display font-bold text-base sm:text-lg text-white truncate">
              {currentRestaurant.name}
            </p>
            <p className="text-xs text-[#A19E95] truncate">
              {currentRestaurant.location}
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {customer ? (
            <motion.div
              key="card-view"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-md mx-auto flex flex-col items-center"
            >
              {welcomeBanner && (
                <p className="font-display font-bold text-xl sm:text-2xl text-white text-center mb-5">
                  {welcomeBanner}
                </p>
              )}

              <StreakCard
                restaurant={currentRestaurant}
                customer={customer}
                interactive
                className="w-full"
              />

              <div className="mt-6 text-center w-full">
                <p className="text-base sm:text-lg font-bold text-white leading-snug tracking-tight">
                  Show this card to your waiter or cashier to claim your reward.
                </p>

                <div className="mt-5 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => void handleDownloadCard()}
                    disabled={isDownloading}
                    className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-7 py-2.5 text-sm font-semibold rounded-lg border border-white/20 bg-[#1C1C21] text-white hover:bg-[#27272E] hover:border-[#E2B55A]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A044]"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isDownloading ? 'Preparing PNG...' : 'Download Card'}</span>
                  </button>
                </div>

                {errorMsg && (
                  <p className="text-xs text-red-400 mt-3" role="alert">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleSwitchVisitor}
                  className="mt-5 text-xs font-medium text-[#CFCBC1] hover:text-[#F2C96B] underline underline-offset-4 transition-colors cursor-pointer py-1"
                >
                  Use a different WhatsApp number
                </button>
              </div>

              {/* Clean off-screen vertical card clone for sharp PNG export */}
              <div
                className="fixed -left-[9999px] top-0 w-[420px] pointer-events-none"
                aria-hidden="true"
              >
                <StreakCard
                  ref={exportCardRef}
                  restaurant={currentRestaurant}
                  customer={customer}
                  interactive={false}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="onboarding-layout"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch"
            >
              {/* Form FIRST on mobile, right column on desktop */}
              <div className="order-1 lg:order-2 lg:col-span-7 flex flex-col justify-center">
                <div className="bg-[#131316] border border-white/10 rounded-2xl p-5 sm:p-8">
                  <div className="mb-6">
                    <h2 className="font-display font-bold text-xl sm:text-2xl text-white leading-snug text-balance">
                      Enter your active WhatsApp number to unlock &amp; receive your rewards
                    </h2>
                  </div>

                  <form onSubmit={(e) => void handleUnifiedSubmit(e)} className="space-y-4">
                    <div>
                      <label
                        htmlFor="cust-full-name"
                        className="block text-xs font-semibold text-[#E5E2DA] mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="cust-full-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Hamza Siddiqui"
                        autoComplete="name"
                        className="w-full h-12 px-3.5 rounded-lg bg-[#0B0B0D] border border-white/15 text-sm text-white placeholder:text-[#78756E] focus:outline-none focus:border-[#E2B55A] focus:ring-1 focus:ring-[#E2B55A]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cust-whatsapp"
                        className="block text-xs font-semibold text-[#E5E2DA] mb-1.5"
                      >
                        WhatsApp Number
                      </label>
                      <input
                        id="cust-whatsapp"
                        type="tel"
                        inputMode="tel"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="0300-1234567"
                        autoComplete="tel"
                        className="w-full h-12 px-3.5 rounded-lg bg-[#0B0B0D] border border-white/15 text-sm font-mono tabular-nums text-white placeholder:text-[#78756E] focus:outline-none focus:border-[#E2B55A] focus:ring-1 focus:ring-[#E2B55A]"
                      />
                    </div>

                    {errorMsg && (
                      <p className="text-xs font-medium text-red-400" role="alert">
                        {errorMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 rounded-lg bg-[#D4A044] hover:bg-[#E2B55A] text-[#0B0B0D] font-bold text-sm transition-colors cursor-pointer active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B55A]"
                    >
                      <span>
                        {isSubmitting ? 'Checking Number...' : 'Unlock My Streak Card'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A19E95]">
                    <div className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#F2C96B]" />
                      <span>Instant reward code</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#A19E95]" />
                      <span>No app or password required</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Atmospheric Reward Ladder Panel */}
              <div className="order-2 lg:order-1 lg:col-span-5 relative rounded-2xl overflow-hidden border border-white/10 bg-[#131316] min-h-[260px] lg:min-h-[480px] flex flex-col justify-end">
                {!heroImgError && (
                  <img
                    src={currentRestaurant.heroUrl}
                    alt={currentRestaurant.name}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(11,11,13,0.22) 0%, rgba(11,11,13,0.62) 40%, rgba(11,11,13,0.96) 100%)',
                  }}
                />

                <div className="relative z-10 p-5 sm:p-7">
                  <p className="text-xs font-semibold text-[#F2C96B] tracking-wide mb-1.5">
                    {totalSteps}-Visit Streak Program
                  </p>
                  <h1 className="font-display font-bold text-xl sm:text-[28px] leading-tight text-white text-balance">
                    Every visit unlocks your next reward
                  </h1>

                  <div className="mt-4 pt-4 border-t border-white/15 space-y-2.5">
                    {currentRestaurant.streakSteps.map((step) => {
                      const isCurrent = step.step === clampedStep;
                      return (
                        <div
                          key={step.step}
                          className="flex items-center justify-between gap-3 text-xs sm:text-[13px]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`font-mono tabular-nums w-5 text-center ${
                                isCurrent ? 'text-[#F2C96B] font-bold' : 'text-[#A19E95]'
                              }`}
                            >
                              {String(step.step).padStart(2, '0')}
                            </span>
                            <span className="truncate text-[#E5E2DA]">{step.title}</span>
                          </div>
                          <span className="shrink-0 text-right text-[#CFCBC1]">
                            {step.reward}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Existing Phone Number — Different Name Confirmation Popup */}
      <AnimatePresence>
        {nameConflict && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="name-conflict-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#050507]/80 backdrop-blur-md p-3.5 sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isResolvingConflict) {
                setNameConflict(null);
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="w-full max-w-md rounded-2xl bg-[#16161B] border border-[#E2B55A]/45 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
            >
              <h3
                id="name-conflict-title"
                className="font-display font-bold text-lg sm:text-xl text-white leading-snug"
              >
                Phone number already exists
              </h3>
              <p className="text-sm text-[#D6D3CB] mt-2.5 leading-relaxed">
                <span className="font-mono text-[#F2C96B] tabular-nums">
                  {nameConflict.existingCustomer.whatsapp}
                </span>{' '}
                is already registered under{' '}
                <strong className="text-white">
                  {nameConflict.existingCustomer.name}
                </strong>
                . Do you want to change the name to{' '}
                <strong className="text-white">{nameConflict.proposedName}</strong>?
              </p>

              <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2.5">
                <button
                  type="button"
                  disabled={isResolvingConflict}
                  onClick={() => void handleKeepExistingName()}
                  className="flex-1 min-h-[44px] px-4 rounded-lg border border-white/15 bg-[#0E0E12] hover:bg-white/5 text-sm font-medium text-[#E5E2DA] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Keep {nameConflict.existingCustomer.name}
                </button>
                <button
                  type="button"
                  disabled={isResolvingConflict}
                  onClick={() => void handleUpdateToNewName()}
                  className="flex-1 min-h-[44px] px-4 rounded-lg bg-[#D4A044] hover:bg-[#E2B55A] text-[#0B0B0D] text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isResolvingConflict ? 'Updating...' : 'Yes, Change Name'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
