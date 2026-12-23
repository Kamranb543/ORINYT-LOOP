import { motion } from 'framer-motion';
import { Check, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { OrinytOwlLogo } from '@/src/components/OrinytOwlLogo';
import type { Restaurant } from '@/src/types/orinyt';

export type DemoRoute = 'customer' | 'qr' | 'admin';

interface DemoSwitcherProps {
  activeRoute: DemoRoute;
  onNavigate: (route: DemoRoute, slug?: string) => void;
  activeRestaurant: Restaurant | null;
  onResetData: () => Promise<void>;
}

const NAV_ITEMS: { id: DemoRoute; label: string; mobileLabel: string }[] = [
  { id: 'customer', label: 'Customer Scan', mobileLabel: 'Scan' },
  { id: 'qr', label: 'Table QR', mobileLabel: 'QR' },
  { id: 'admin', label: 'Admin', mobileLabel: 'Admin' },
];

export function DemoSwitcher({
  activeRoute,
  onNavigate,
  activeRestaurant,
  onResetData,
}: DemoSwitcherProps) {
  const [isResetting, setIsResetting] = useState(false);
  const [justReset, setJustReset] = useState(false);

  const handleReset = async () => {
    if (isResetting) return;
    setIsResetting(true);
    try {
      await onResetData();
      setJustReset(true);
      setTimeout(() => setJustReset(false), 1600);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="no-print fixed top-3 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
      <nav
        aria-label="Orinyt Loop demo navigation"
        className="pointer-events-auto flex items-center gap-2 sm:gap-4 h-12 px-3 sm:px-4 rounded-xl bg-[#131316]/90 backdrop-blur-xl border border-white/10 shadow-[0_12px_36px_rgba(0,0,0,0.45)] max-w-full overflow-x-auto"
      >
        <button
          type="button"
          onClick={() => onNavigate('customer', activeRestaurant?.slug)}
          className="flex items-center gap-2 text-[#F5F4F0] hover:text-[#E2B55A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A044] rounded-md pr-1"
        >
          <OrinytOwlLogo className="w-5 h-5" />
          <span className="font-display font-semibold text-sm tracking-tight hidden sm:inline">
            Orinyt Loop
          </span>
        </button>

        <div className="h-5 w-px bg-white/10 shrink-0" aria-hidden="true" />

        <div className="flex items-center gap-1 shrink-0">
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id, activeRestaurant?.slug)}
                className={`relative px-2.5 sm:px-3 py-1.5 text-xs sm:text-[13px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A044] ${
                  isActive
                    ? 'text-[#0B0B0D]'
                    : 'text-[#A19E95] hover:text-[#F5F4F0]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="demo-switcher-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#D4A044]"
                  />
                )}
                <span className="relative z-10 sm:hidden">{item.mobileLabel}</span>
                <span className="relative z-10 hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="h-5 w-px bg-white/10 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => void handleReset()}
          disabled={isResetting}
          title="Reset mock demo data"
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#A19E95] hover:text-[#F5F4F0] rounded-lg hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A044]"
        >
          {justReset ? (
            <Check className="w-3.5 h-3.5 text-[#E2B55A]" />
          ) : (
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
          )}
          <span className="hidden md:inline">
            {justReset ? 'Data Reset' : 'Reset Mock Data'}
          </span>
        </button>
      </nav>
    </div>
  );
}
