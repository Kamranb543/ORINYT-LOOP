import { useState } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, ExternalLink, Printer } from 'lucide-react';
import { OrinytOwlLogo } from '@/src/components/OrinytOwlLogo';
import { RestaurantLogoMark } from '@/src/components/RestaurantLogoMark';
import { useDemoStore } from '@/src/context/DemoStoreContext';

interface QrTentPageProps {
  onOpenCustomerView: (slug: string) => void;
}

export function QrTentPage({ onOpenCustomerView }: QrTentPageProps) {
  const { activeRestaurant, authenticatedRestaurant } = useDemoStore();
  const [copied, setCopied] = useState(false);

  const restaurant = authenticatedRestaurant ?? activeRestaurant;

  if (!restaurant) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[#A19E95] text-sm px-4">
        Loading table QR tent...
      </div>
    );
  }

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://orinytloop.app';
  const scanUrl = `${origin}/r/${restaurant.slug}`;
  const firstStep = restaurant.streakSteps[0];
  const lastStep = restaurant.streakSteps[restaurant.streakSteps.length - 1];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(scanUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be blocked in restricted iframes.
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F5F4F0] pt-18 sm:pt-20 pb-14 px-3.5 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <div className="no-print mb-6 sm:mb-8">
          <h1 className="font-display font-bold text-xl sm:text-2xl text-white">
            Table QR Tent Card
          </h1>
          <p className="text-sm text-[#B8B4AA] mt-1">
            Print this stand for your tables — guests scan to open your live streak card.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Printable Table Tent */}
          <motion.div
            key={restaurant.id}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="md:col-span-7 print-only-card rounded-2xl bg-[#131316] border border-[#E2B55A]/35 p-6 sm:p-10 text-center shadow-[0_24px_64px_rgba(0,0,0,0.5)]"
          >
            <div className="inline-flex items-center gap-2 text-[#F2C96B] mb-5">
              <OrinytOwlLogo className="w-5 h-5" />
              <span className="font-display font-semibold text-xs sm:text-sm tracking-wide">
                Orinyt Loop
              </span>
            </div>

            <div className="flex flex-col items-center">
              <RestaurantLogoMark
                logoUrl={restaurant.logoUrl}
                name={restaurant.name}
                containerClassName="w-12 h-12 rounded-xl bg-[#0B0B0D] border border-[#E2B55A]/35 text-[#F2C96B] mb-3"
                iconClassName="w-6 h-6"
              />
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-white leading-tight">
                {restaurant.name}
              </h2>
              <p className="text-sm text-[#B8B4AA] mt-1">{restaurant.location}</p>
            </div>

            <div className="my-6 sm:my-7 inline-block p-4 sm:p-5 rounded-2xl bg-white shadow-[0_14px_40px_rgba(0,0,0,0.45)] max-w-full">
              <QRCodeSVG
                value={scanUrl}
                size={210}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#0B0B0D"
                className="w-full max-w-[210px] h-auto"
                title={`QR code for ${restaurant.name}`}
              />
            </div>

            <p className="font-display font-bold text-base sm:text-lg text-white max-w-sm mx-auto text-balance">
              Scan to unlock your {restaurant.streakSteps.length}-visit streak card
            </p>
            <p className="text-xs sm:text-sm text-[#CFCBC1] mt-2 max-w-sm mx-auto leading-relaxed">
              {firstStep ? `Visit 1: ${firstStep.reward}` : ''}
              {firstStep && lastStep && lastStep.step !== firstStep.step
                ? ` · Visit ${lastStep.step}: ${lastStep.reward}`
                : ''}
            </p>

            <div className="mt-6 pt-4 border-t border-white/10">
              <p className="font-mono text-[11px] text-[#9E9A90] break-all">{scanUrl}</p>
            </div>
          </motion.div>

          {/* Actions & Active Reward Ladder */}
          <div className="no-print md:col-span-5 space-y-5">
            <div className="rounded-2xl bg-[#131316] border border-white/10 p-5 sm:p-6 space-y-3">
              <h3 className="font-display font-semibold text-base text-white">
                Deploy on Every Table
              </h3>
              <p className="text-sm text-[#B8B4AA] leading-relaxed">
                Print on 300gsm matte stock or place inside a 4×6 in tabletop stand.
              </p>

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#D4A044] hover:bg-[#E2B55A] text-[#0B0B0D] font-bold text-sm transition-colors cursor-pointer active:scale-[0.98]"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Table Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#1C1C21] border border-white/15 hover:border-[#E2B55A]/50 text-white font-medium text-sm transition-colors cursor-pointer active:scale-[0.98]"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-[#F2C96B]" />
                      <span>URL Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Customer URL</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onOpenCustomerView(restaurant.slug)}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-lg text-[#E5E2DA] hover:text-[#F2C96B] hover:bg-white/5 font-medium text-sm transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Customer Scan Flow</span>
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[#131316] border border-white/10 p-5 sm:p-6">
              <p className="text-xs font-semibold text-[#F2C96B] mb-3">
                Active Reward Ladder ({restaurant.streakSteps.length} steps)
              </p>
              <div className="space-y-2.5">
                {restaurant.streakSteps.map((step) => (
                  <div
                    key={step.step}
                    className="flex items-center justify-between gap-3 text-xs border-b border-white/6 last:border-b-0 pb-2 last:pb-0"
                  >
                    <span className="text-[#B8B4AA] tabular-nums">
                      Visit {step.step} · {step.title}
                    </span>
                    <span className="text-white font-medium text-right">
                      {step.reward}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
