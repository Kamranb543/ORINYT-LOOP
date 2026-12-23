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

    const rotateY = useTransform(smoothX, [0, 1], [-7, 7]);
    const rotateX = useTransform(smoothY, [0, 1], [5, -5]);
    const glareX = useTransform(smoothX, [0, 1], ['0%', '100%']);

    const steps = restaurant.streakSteps.length > 0
      ? restaurant.streakSteps
      : [{ step: 1, title: 'Visit 1', reward: 'Welcome Reward' }];
    const totalSteps = steps.length;
    const clampedStep = Math.min(Math.max(1, customer.currentStep), totalSteps);
    const currentStepMeta =
      steps.find((s) => s.step === clampedStep) ?? steps[0];

    // Adaptive step dot sizing so 6-10 steps stay sharp on narrow phones
    const dotSizeClass =
      totalSteps >= 8
        ? 'w-5 h-5 sm:w-7 sm:h-7'
        : totalSteps >= 6
          ? 'w-6 h-6 sm:w-8 sm:h-8'
          : 'w-7 h-7 sm:w-9 sm:h-9';
    const checkSizeClass =
      totalSteps >= 8 ? 'w-3 h-3 sm:w-3.5 sm:h-3.5' : 'w-3.5 h-3.5 sm:w-4 sm:h-4';

    const progressPct =
      totalSteps > 1 ? ((clampedStep - 1) / (totalSteps - 1)) * 100 : 100;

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
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          className="relative aspect-[1.586/1] w-full rounded-[16px] sm:rounded-[18px] overflow-hidden border border-[#E2B55A]/45 bg-[#0F0F12] shadow-[0_24px_60px_rgba(0,0,0,0.72)] select-none"
        >
          {/* Background metal texture */}
          {!textureFailed && (
            <img
              src={CARD_TEXTURE_URL}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setTextureFailed(true)}
              className="absolute inset-0 w-full h-full object-cover scale-130 opacity-38 pointer-events-none"
            />
          )}

          {/* Strong contrast scrim so text stays sharp and bright */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(120% 90% at 88% 10%, rgba(212,160,68,0.22) 0%, rgba(14,14,17,0.68) 46%, rgba(7,7,9,0.95) 100%)',
            }}
          />

          {/* Interactive shimmer sheen */}
          {interactive && (
            <motion.div
              className="absolute inset-0 pointer-events-none opacity-40 card-shimmer"
              style={{
                backgroundPositionX: glareX,
              }}
            />
          )}

          {/* Card content */}
          <div className="relative z-10 h-full w-full flex flex-col justify-between p-4 sm:p-6">
            {/* Top Row: Restaurant identity + Step counter */}
            <div className="flex items-start justify-between gap-2 sm:gap-3">
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <RestaurantLogoMark
                  logoUrl={restaurant.logoUrl}
                  name={restaurant.name}
                  containerClassName="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#0B0B0D]/85 border border-[#E2B55A]/40 text-[#F2C96B]"
                  iconClassName="w-4 h-4 sm:w-5 sm:h-5"
                />
                <div className="min-w-0">
                  <p className="font-display font-bold text-xs sm:text-[15px] text-white leading-tight truncate">
                    {restaurant.name}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-[#CFCBC1] leading-tight mt-0.5 truncate">
                    Orinyt Loop · {restaurant.location}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="font-mono text-[10px] sm:text-xs font-semibold tracking-wider text-[#F2C96B] tabular-nums">
                  STEP {clampedStep} / {totalSteps}
                </p>
                <p className="text-[10px] sm:text-[11px] font-medium text-white mt-0.5 truncate max-w-[115px] sm:max-w-[155px]">
                  {currentStepMeta?.reward}
                </p>
              </div>
            </div>

            {/* Middle Row: Dynamic N-step horizontal streak rail */}
            <div className="my-auto py-1 sm:py-2">
              <div className="relative flex items-center justify-between gap-1">
                <div
                  className="absolute left-3 right-3 top-1/2 -translate-y-1/2 h-[2px] bg-white/18"
                  aria-hidden="true"
                />
                <div
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-[2px] bg-[#F2C96B] transition-all duration-500"
                  style={{
                    width: `calc(${progressPct}% - 0px)`,
                    maxWidth: 'calc(100% - 24px)',
                  }}
                  aria-hidden="true"
                />

                {steps.map((step) => {
                  const isCompleted = step.step < clampedStep;
                  const isCurrent = step.step === clampedStep;
                  return (
                    <motion.div
                      key={step.step}
                      initial={isCompleted || isCurrent ? { scale: 0.72, opacity: 0.5 } : false}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 22,
                        delay: Math.min(step.step, 6) * 0.04,
                      }}
                      title={`Step ${step.step}: ${step.reward}`}
                      className={`relative z-10 flex items-center justify-center rounded-full border transition-colors ${dotSizeClass} ${
                        isCompleted
                          ? 'bg-[#E2B55A] border-[#F6D585] text-[#0B0B0D]'
                          : isCurrent
                            ? 'bg-[#19160E] border-[#F6D585] text-[#F6D585] shadow-[0_0_0_3px_rgba(226,181,90,0.28)]'
                            : 'bg-[#0E0E11] border-white/25 text-[#9B9890]'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className={`${checkSizeClass} stroke-[2.75]`} />
                      ) : isCurrent ? (
                        <span className="font-mono text-[10px] sm:text-xs font-bold tabular-nums">
                          {step.step}
                        </span>
                      ) : (
                        <Lock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                      )}
                    </motion.div>
                  );
                })}
              </div>
              {totalSteps <= 7 && (
                <div className="flex items-center justify-between mt-1.5">
                  {steps.map((step) => (
                    <span
                      key={step.step}
                      className={`text-[9px] sm:text-[10px] font-mono font-medium tabular-nums text-center ${
                        totalSteps >= 6 ? 'w-6 sm:w-8' : 'w-7 sm:w-9'
                      } ${
                        step.step <= clampedStep ? 'text-[#F2C96B]' : 'text-[#8E8B82]'
                      }`}
                    >
                      {String(step.step).padStart(2, '0')}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Row: Cardholder name, unique code, Expires / Reset Date */}
            <div className="flex items-end justify-between gap-2 sm:gap-4 pt-1.5 border-t border-white/15">
              <div className="min-w-0">
                <p className="text-[9px] sm:text-[10px] font-medium text-[#CFCBC1] tracking-wider">
                  Cardholder
                </p>
                <p className="font-display font-bold text-sm sm:text-xl text-white tracking-tight leading-snug truncate">
                  {customer.name}
                </p>
              </div>

              <div className="flex items-end gap-3 sm:gap-5 shrink-0">
                <div className="text-right">
                  <p className="text-[9px] sm:text-[10px] font-medium text-[#CFCBC1] tracking-wider">
                    Loop Code
                  </p>
                  <p className="font-mono font-bold text-xs sm:text-base text-[#F2C96B] tracking-wider tabular-nums">
                    {customer.activeCode}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] sm:text-[10px] font-medium text-[#CFCBC1] tracking-wider">
                    Expires / Reset
                  </p>
                  <p className="font-mono font-semibold text-[11px] sm:text-sm text-white tabular-nums whitespace-nowrap">
                    {formatCardExpiryDate(customer.expiresAt)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    );
  },
);
