import { forwardRef, useState, type MouseEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Check, Lock } from 'lucide-react';
import { RestaurantLogoMark } from '@/src/components/RestaurantLogoMark';
import type { CustomerRecord, Restaurant } from '@/src/types/orinyt';
import { formatCardExpiryDate } from '@/src/utils/format';

const CARD_TEXTURE_URL = '/src/assets/images/obsidian_card_texture_1798025729939.jpg';

interface StreakCardProps {
  restaurant: Restaurant;
  customer: CustomerRecord;
  interactive?: boolean;
  className?: string;
}

export const StreakCard = forwardRef<HTMLDivElement, StreakCardProps>(
  function StreakCard({ restaurant, customer, interactive = true, className = '' }, ref) {
    const [textureFailed, setTextureFailed] = useState(false);

    const pointerX = useMotionValue(0.5);
    const pointerY = useMotionValue(0.5);
    const smoothX = useSpring(pointerX, { stiffness: 220, damping: 24 });
    const smoothY = useSpring(pointerY, { stiffness: 220, damping: 24 });

    const rotateY = useTransform(smoothX, [0, 1], [-6, 6]);
    const rotateX = useTransform(smoothY, [0, 1], [5, -5]);
    const glareX = useTransform(smoothX, [0, 1], ['0%', '100%']);

    const steps =
      restaurant.streakSteps.length > 0
        ? restaurant.streakSteps
        : [{ step: 1, title: 'Visit 1', reward: 'Welcome Reward' }];
    const totalSteps = steps.length;
    const clampedStep = Math.min(Math.max(1, customer.currentStep), totalSteps);
    const currentStepMeta =
      steps.find((s) => s.step === clampedStep) ?? steps[0];

    const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
      if (!interactive) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerX.set((event.clientX - rect.left) / rect.width);
      pointerY.set((event.clientY - rect.top) / rect.height);
    };

    const handleMouseLeave = () => {
      pointerX.set(0.5);
      pointerY.set(0.5);
    };

    return (
      <div
        className={`[perspective:1100px] w-full ${className}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <motion.div
          ref={ref}
          style={
            interactive
              ? {
                  rotateX,
                  rotateY,
                  transformStyle: 'preserve-3d',
                }
              : undefined
          }
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full rounded-[22px] overflow-hidden border border-[#E2B55A]/45 bg-[#0F0F12] shadow-[0_24px_60px_rgba(0,0,0,0.72)] select-none"
        >
          {/* Background metal texture */}
          {!textureFailed && (
            <img
              src={CARD_TEXTURE_URL}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setTextureFailed(true)}
              className="absolute inset-0 w-full h-full object-cover scale-130 opacity-32 pointer-events-none"
            />
          )}

          {/* Strong contrast scrim */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(115% 65% at 50% 0%, rgba(212,160,68,0.22) 0%, rgba(14,14,17,0.78) 48%, rgba(7,7,9,0.97) 100%)',
            }}
          />

          {/* Interactive shimmer sheen */}
          {interactive && (
            <motion.div
              className="absolute inset-0 pointer-events-none opacity-35 card-shimmer"
              style={{
                backgroundPositionX: glareX,
              }}
            />
          )}

          {/* Vertical Card Content */}
          <div className="relative z-10 flex flex-col p-6 sm:p-7 gap-6">
            {/* Top: Brand + Step Counter */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <RestaurantLogoMark
                  logoUrl={restaurant.logoUrl}
                  name={restaurant.name}
                  containerClassName="w-10 h-10 rounded-xl bg-[#0B0B0D]/85 border border-[#E2B55A]/40 text-[#F2C96B]"
                  iconClassName="w-5 h-5"
                />
                <div className="min-w-0">
                  <p className="font-display font-bold text-base text-white leading-tight truncate">
                    {restaurant.name}
                  </p>
                  <p className="text-[11px] text-[#CFCBC1] mt-0.5 truncate">
                    {restaurant.location}
                  </p>
                </div>
              </div>

              <p className="font-mono text-xs font-bold tracking-wider text-[#F2C96B] tabular-nums shrink-0 pt-0.5">
                STEP {clampedStep} / {totalSteps}
              </p>
            </div>

            {/* Highlighted Code & Active Reward */}
            <div className="rounded-xl bg-black/45 border border-[#E2B55A]/30 px-4 py-4 text-center">
              <p className="text-[11px] font-medium text-[#CFCBC1] tracking-wider">
                Current Reward
              </p>
              <p className="font-display font-bold text-lg text-white mt-0.5 leading-snug">
                {currentStepMeta?.reward}
              </p>
              <div className="mt-3 pt-3 border-t border-white/10">
                <p className="text-[10px] font-medium text-[#CFCBC1] tracking-wider">
                  Loop Code
                </p>
                <p className="font-mono font-bold text-2xl text-[#F2C96B] tracking-[0.14em] tabular-nums mt-0.5">
                  {customer.activeCode}
                </p>
              </div>
            </div>

            {/* Vertical Streak Progress List */}
            <div className="relative pl-1 space-y-3.5">
              {/* Vertical connecting line */}
              {totalSteps > 1 && (
                <div
                  className="absolute left-[18px] top-4 bottom-4 w-[2px] bg-white/12"
                  aria-hidden="true"
                />
              )}
              {steps.map((step) => {
                const isCompleted = step.step < clampedStep;
                const isCurrent = step.step === clampedStep;
                return (
                  <motion.div
                    key={step.step}
                    initial={isCompleted || isCurrent ? { opacity: 0.6, x: -4 } : false}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: Math.min(step.step, 6) * 0.04,
                    }}
                    className="relative flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`relative z-10 w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                          isCompleted
                            ? 'bg-[#E2B55A] border-[#F6D585] text-[#0B0B0D]'
                            : isCurrent
                              ? 'bg-[#1A160D] border-[#F6D585] text-[#F6D585] shadow-[0_0_0_4px_rgba(226,181,90,0.22)]'
                              : 'bg-[#0E0E11] border-white/20 text-[#8E8B82]'
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="w-4 h-4 stroke-[2.75]" />
                        ) : isCurrent ? (
                          <span className="font-mono text-xs font-bold tabular-nums">
                            {step.step}
                          </span>
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <span
                        className={`text-sm truncate ${
                          isCurrent
                            ? 'font-bold text-white'
                            : isCompleted
                              ? 'font-medium text-[#E5E2DA]'
                              : 'text-[#9B9890]'
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>

                    <span
                      className={`text-xs text-right shrink-0 max-w-[140px] truncate ${
                        isCurrent
                          ? 'font-semibold text-[#F2C96B]'
                          : isCompleted
                            ? 'text-[#CFCBC1]'
                            : 'text-[#7F7C75]'
                      }`}
                    >
                      {step.reward}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            {/* Bottom: Cardholder & Expires / Reset */}
            <div className="flex items-end justify-between gap-4 pt-4 border-t border-white/15">
              <div className="min-w-0">
                <p className="text-[10px] font-medium text-[#CFCBC1] tracking-wider">
                  Cardholder
                </p>
                <p className="font-display font-bold text-lg text-white leading-snug truncate mt-0.5">
                  {customer.name}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="text-[10px] font-medium text-[#CFCBC1] tracking-wider">
                  Expires / Reset
                </p>
                <p className="font-mono font-semibold text-sm text-white tabular-nums whitespace-nowrap mt-0.5">
                  {formatCardExpiryDate(customer.expiresAt)}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    );
  },
);
