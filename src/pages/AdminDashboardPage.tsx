import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Layers,
  LogOut,
  Plus,
  Search,
  Settings,
  Wallet,
} from 'lucide-react';
import { AnimatedCounter } from '@/src/components/AnimatedCounter';
import { NotificationDeckModal } from '@/src/components/NotificationDeckModal';
import { OrinytOwlLogo } from '@/src/components/OrinytOwlLogo';
import { RestaurantLogoMark } from '@/src/components/RestaurantLogoMark';
import { useDemoStore } from '@/src/context/DemoStoreContext';
import { SettingsPage } from '@/src/pages/SettingsPage';
import type {
  CustomerRecord,
  CustomerStatus,
  RestaurantSettingsPatch,
} from '@/src/types/orinyt';
import {
  formatCardExpiryDate,
  formatPkr,
  formatRelativeTime,
  getDaysSince,
} from '@/src/utils/format';

type StatusFilter = 'all' | CustomerStatus;

interface AdminDashboardPageProps {
  initialSection?: 'overview' | 'settings';
  onSectionChange?: (section: 'overview' | 'settings') => void;
}

export function AdminDashboardPage({
  initialSection = 'overview',
  onSectionChange,
}: AdminDashboardPageProps) {
  const {
    authenticatedRestaurant,
    customers,
    loginAdmin,
    logoutAdmin,
    refreshCustomers,
    claimCode,
    reviewDeckCard,
    simulateScan,
    saveSettings,
  } = useDemoStore();

  const [section, setSection] = useState<'overview' | 'settings'>(initialSection);

  // Login form state
  const [username, setUsername] = useState('saffron');
  const [password, setPassword] = useState('demo123');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Dashboard interactive state
  const [isDeckOpen, setIsDeckOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isSimulating, setIsSimulating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [claimingRowId, setClaimingRowId] = useState<string | null>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (authenticatedRestaurant) {
      void refreshCustomers(authenticatedRestaurant.id);
    }
  }, [authenticatedRestaurant, refreshCustomers]);

  const switchSection = (next: 'overview' | 'settings') => {
    setSection(next);
    onSectionChange?.(next);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  const unreadDeckCards = useMemo(
    () =>
      customers
        .filter((c) => c.isUnreadDeck)
        .sort(
          (a, b) =>
            new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime(),
        ),
    [customers],
  );

  const kpis = useMemo(() => {
    if (!authenticatedRestaurant) {
      return { total: 0, active: 0, claimsToday: 0, inactive: 0 };
    }
    const todayKey = new Date().toISOString().slice(0, 10);
    const active = customers.filter((c) => c.status === 'active').length;
    const claimsToday = customers.filter(
      (c) => c.claimedAt && c.claimedAt.slice(0, 10) === todayKey,
    ).length;
    const inactive = customers.filter(
      (c) =>
        c.status === 'inactive' ||
        getDaysSince(c.lastVisit) >= authenticatedRestaurant.inactiveDays,
    ).length;

    return {
      total: customers.length,
      active,
      claimsToday,
      inactive,
    };
  }, [customers, authenticatedRestaurant]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((c) => {
      const isComputedInactive =
        c.status === 'inactive' ||
        (authenticatedRestaurant
          ? getDaysSince(c.lastVisit) >= authenticatedRestaurant.inactiveDays
          : false);

      if (statusFilter === 'inactive' && !isComputedInactive) return false;
      if (statusFilter === 'active' && (c.status !== 'active' || isComputedInactive)) {
        return false;
      }
      if (statusFilter === 'claimed' && c.status !== 'claimed' && !c.claimedAt) {
        return false;
      }

      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.activeCode.toLowerCase().includes(q) ||
        c.whatsapp.toLowerCase().includes(q)
      );
    });
  }, [customers, searchQuery, statusFilter, authenticatedRestaurant]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const match = await loginAdmin(username, password);
      if (!match) {
        setLoginError('Invalid credentials. Use saffron / demo123 or lahori / demo123.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSimulateScan = async () => {
    if (!authenticatedRestaurant || isSimulating) return;
    setIsSimulating(true);
    try {
      const created = await simulateScan(authenticatedRestaurant.id);
      showToast(`New scan arrived: ${created.name} (${created.activeCode})`);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleClaimFromDeck = async (customer: CustomerRecord) => {
    if (!authenticatedRestaurant) return;
    const result = await claimCode(authenticatedRestaurant.id, customer.id);
    showToast(
      `Claimed ${result.previousCode} for ${result.customer.name} · Now Step ${result.customer.currentStep}`,
    );
  };

  const handleDismissFromDeck = async (customer: CustomerRecord) => {
    await reviewDeckCard(customer.id);
  };

  const handleQuickClaimRow = async (customer: CustomerRecord) => {
    if (!authenticatedRestaurant || claimingRowId) return;
    setClaimingRowId(customer.id);
    try {
      const result = await claimCode(authenticatedRestaurant.id, customer.id);
      showToast(
        `Claimed ${result.previousCode} for ${result.customer.name} · New code ${result.customer.activeCode}`,
      );
    } finally {
      setClaimingRowId(null);
    }
  };

  const handleSaveSettings = async (patch: RestaurantSettingsPatch) => {
    if (!authenticatedRestaurant) return;
    await saveSettings(authenticatedRestaurant.id, patch);
    showToast('Restaurant settings updated.');
  };

  // Login Gate
  if (!authenticatedRestaurant) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-[#F5F4F0] pt-20 pb-16 px-4 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md rounded-2xl bg-[#131316] border border-white/10 p-6 sm:p-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#0B0B0D] border border-[#E2B55A]/35 flex items-center justify-center text-[#F2C96B]">
              <OrinytOwlLogo className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl text-white">
                Restaurant Dashboard
              </h1>
              <p className="text-xs text-[#A19E95]">Orinyt Loop merchant portal</p>
            </div>
          </div>

          <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-4">
            <div>
              <label
                htmlFor="admin-username"
                className="block text-xs font-medium text-[#E5E2DA] mb-1.5"
              >
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="saffron"
                className="w-full h-12 px-3.5 rounded-lg bg-[#0B0B0D] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E2B55A]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-[#E5E2DA] mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="•••••••"
                className="w-full h-12 px-3.5 rounded-lg bg-[#0B0B0D] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E2B55A]"
              />
            </div>

            {loginError && (
              <p className="text-xs text-red-400" role="alert">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full min-h-[46px] rounded-lg bg-[#D4A044] hover:bg-[#E2B55A] text-[#0B0B0D] font-bold text-sm transition-colors cursor-pointer active:scale-[0.98] disabled:opacity-60"
            >
              {isLoggingIn ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-white/10">
            <p className="text-[11px] text-[#9E9A90] mb-2.5">
              Demo credentials (tap to fill):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setUsername('saffron');
                  setPassword('demo123');
                  setLoginError(null);
                }}
                className="text-left p-3 rounded-lg bg-[#0B0B0D] border border-white/10 hover:border-[#E2B55A]/45 transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-white">Saffron Grill</p>
                <p className="font-mono text-[11px] text-[#F2C96B] mt-0.5">
                  saffron / demo123
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUsername('lahori');
                  setPassword('demo123');
                  setLoginError(null);
                }}
                className="text-left p-3 rounded-lg bg-[#0B0B0D] border border-white/10 hover:border-[#E2B55A]/45 transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-white">Lahori Tikka</p>
                <p className="font-mono text-[11px] text-[#F2C96B] mt-0.5">
                  lahori / demo123
                </p>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F5F4F0] pt-18 sm:pt-20 pb-16 px-3.5 sm:px-6">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 z-40 flex items-center gap-2 px-4 py-3 rounded-xl bg-[#1C1C21] border border-[#E2B55A]/50 text-xs font-medium text-white shadow-[0_14px_40px_rgba(0,0,0,0.6)]"
          >
            <Check className="w-4 h-4 text-[#F2C96B] shrink-0" />
            <span className="truncate">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {section === 'settings' ? (
          <SettingsPage
            key="admin-settings"
            restaurant={authenticatedRestaurant}
            onBack={() => switchSection('overview')}
            onSave={handleSaveSettings}
          />
        ) : (
          <motion.div
            key="admin-overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-6xl mx-auto"
          >
            {/* Dashboard Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <RestaurantLogoMark
                  logoUrl={authenticatedRestaurant.logoUrl}
                  name={authenticatedRestaurant.name}
                  containerClassName="w-11 h-11 rounded-xl bg-[#131316] border border-[#E2B55A]/35 text-[#F2C96B]"
                  iconClassName="w-6 h-6"
                />
                <div className="min-w-0">
                  <h1 className="font-display font-bold text-lg sm:text-2xl text-white truncate">
                    {authenticatedRestaurant.name}
                  </h1>
                  <p className="text-xs text-[#A19E95] mt-0.5 truncate">
                    {authenticatedRestaurant.location} ·{' '}
                    {authenticatedRestaurant.streakSteps.length} steps · Expires{' '}
                    {authenticatedRestaurant.codeExpiryDays}d
                  </p>
                </div>
              </div>

              {/* Mobile-first actions grid */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleSimulateScan()}
                  disabled={isSimulating}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-lg bg-[#1C1C21] border border-white/15 hover:border-[#E2B55A]/50 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95 disabled:opacity-60"
                >
                  <Plus className="w-4 h-4 text-[#F2C96B]" />
                  <span>{isSimulating ? 'Scanning...' : 'Simulate Scan'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsDeckOpen(true)}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-lg bg-[#D4A044] hover:bg-[#E2B55A] text-[#0B0B0D] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
                >
                  <Layers className="w-4 h-4" />
                  <span>Deck</span>
                  {unreadDeckCards.length > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md bg-[#0B0B0D] text-[#F2C96B] font-mono text-[11px] font-bold tabular-nums">
                      {unreadDeckCards.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => switchSection('settings')}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-lg bg-[#131316] border border-white/12 hover:border-white/25 text-xs sm:text-sm font-medium text-[#E5E2DA] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
                >
                  <Settings className="w-4 h-4" />
                  <span>Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    switchSection('overview');
                    logoutAdmin();
                  }}
                  aria-label="Sign out"
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-lg bg-[#131316] border border-white/12 hover:border-white/25 text-xs sm:text-sm font-medium text-[#A19E95] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="sm:hidden">Sign Out</span>
                </button>
              </div>
            </div>

            {/* 2×2 Mobile / 4-Col Desktop KPI Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 my-5 sm:my-7">
              <div className="rounded-xl bg-[#131316] border border-white/10 p-4 sm:p-5">
                <p className="text-xs text-[#B8B4AA]">Total Customers</p>
                <p className="font-display font-bold text-2xl sm:text-3xl text-white mt-1.5">
                  <AnimatedCounter value={kpis.total} />
                </p>
              </div>
              <div className="rounded-xl bg-[#131316] border border-white/10 p-4 sm:p-5">
                <p className="text-xs text-[#B8B4AA]">Active Codes</p>
                <p className="font-display font-bold text-2xl sm:text-3xl text-[#F2C96B] mt-1.5">
                  <AnimatedCounter value={kpis.active} />
                </p>
              </div>
              <div className="rounded-xl bg-[#131316] border border-white/10 p-4 sm:p-5">
                <p className="text-xs text-[#B8B4AA]">Claims Today</p>
                <p className="font-display font-bold text-2xl sm:text-3xl text-white mt-1.5">
                  <AnimatedCounter value={kpis.claimsToday} />
                </p>
              </div>
              <div className="rounded-xl bg-[#131316] border border-white/10 p-4 sm:p-5">
                <p className="text-xs text-[#B8B4AA]">
                  Inactive ({authenticatedRestaurant.inactiveDays}+ Days)
                </p>
                <p className="font-display font-bold text-2xl sm:text-3xl text-[#D6D3CB] mt-1.5">
                  <AnimatedCounter value={kpis.inactive} />
                </p>
              </div>
            </div>

            {/* Wallet note bar */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 rounded-xl bg-[#131316] border border-white/10 text-xs">
              <div className="flex items-center gap-2 text-[#B8B4AA]">
                <Wallet className="w-4 h-4 text-[#F2C96B] shrink-0" />
                <span>
                  WhatsApp win-back wallet:{' '}
                  <span className="font-mono text-white font-semibold tabular-nums">
                    {formatPkr(authenticatedRestaurant.walletBalancePkr)}
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => switchSection('settings')}
                className="text-[#F2C96B] hover:underline underline-offset-4 font-semibold cursor-pointer"
              >
                Open Settings Page
              </button>
            </div>

            {/* Search & Status Filter Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-[#8C8980] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, code, or WhatsApp..."
                  className="w-full h-11 sm:h-10 pl-10 pr-3 rounded-lg bg-[#131316] border border-white/12 text-sm text-white placeholder:text-[#78756E] focus:outline-none focus:border-[#E2B55A]"
                />
              </div>

              <div
                className="grid grid-cols-4 sm:flex items-center gap-1 p-1 rounded-lg bg-[#131316] border border-white/10"
                role="tablist"
                aria-label="Filter customers by status"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'active', label: 'Active' },
                    { id: 'claimed', label: 'Claimed' },
                    { id: 'inactive', label: 'Inactive' },
                  ] as { id: StatusFilter; label: string }[]
                ).map((tab) => {
                  const selected = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-[#26262E] text-white'
                          : 'text-[#A19E95] hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="md:hidden space-y-3">
              {filteredCustomers.length === 0 ? (
                <div className="rounded-xl bg-[#131316] border border-white/10 py-10 px-4 text-center text-sm text-[#8C8980]">
                  No customers match this search or filter.
                </div>
              ) : (
                filteredCustomers.map((row) => {
                  const isInactive =
                    row.status === 'inactive' ||
                    getDaysSince(row.lastVisit) >=
                      authenticatedRestaurant.inactiveDays;
                  const statusLabel = isInactive
                    ? 'Inactive'
                    : row.status === 'claimed'
                      ? 'Claimed'
                      : 'Active';
                  const statusColor = isInactive
                    ? 'text-[#A19E95]'
                    : row.status === 'claimed'
                      ? 'text-emerald-400'
                      : 'text-[#F2C96B]';

                  return (
                    <div
                      key={row.id}
                      className="rounded-xl bg-[#131316] border border-white/10 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display font-semibold text-base text-white truncate">
                            {row.name}
                            {row.isUnreadDeck && (
                              <span className="ml-2 font-mono text-[10px] text-[#F2C96B]">
                                New
                              </span>
                            )}
                          </p>
                          <p className="font-mono text-xs text-[#A19E95] mt-0.5 tabular-nums">
                            {row.whatsapp}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-sm text-[#F2C96B] tabular-nums shrink-0">
                          {row.activeCode}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#B8B4AA] pt-2 border-t border-white/8">
                        <span className="tabular-nums">
                          Step {Math.min(row.currentStep, authenticatedRestaurant.streakSteps.length)}/
                          {authenticatedRestaurant.streakSteps.length} ·{' '}
                          <span className={statusColor}>{statusLabel}</span> ·{' '}
                          {formatRelativeTime(row.lastVisit)}
                        </span>
                        <span className="tabular-nums text-[#9E9A90]">
                          Exp {formatCardExpiryDate(row.expiresAt)}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={claimingRowId === row.id}
                        onClick={() => void handleQuickClaimRow(row)}
                        className="w-full min-h-[42px] rounded-lg border border-[#E2B55A]/40 bg-[#1A1812] hover:bg-[#D4A044] hover:text-[#0B0B0D] text-xs font-semibold text-[#F2C96B] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {claimingRowId === row.id ? 'Claiming...' : 'Claim Reward'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden md:block rounded-xl bg-[#131316] border border-white/10 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-medium text-[#9E9A90]">
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">WhatsApp</th>
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-4 text-right">Step</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Last Visit</th>
                      <th className="py-3 px-4">Expires</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="py-10 px-4 text-center text-sm text-[#8C8980]"
                        >
                          No customers match this search or filter.
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((row) => {
                        const isInactive =
                          row.status === 'inactive' ||
                          getDaysSince(row.lastVisit) >=
                            authenticatedRestaurant.inactiveDays;
                        const statusLabel = isInactive
                          ? 'Inactive'
                          : row.status === 'claimed'
                            ? 'Claimed'
                            : 'Active';
                        const statusColor = isInactive
                          ? 'text-[#A19E95]'
                          : row.status === 'claimed'
                            ? 'text-emerald-400'
                            : 'text-[#F2C96B]';

                        return (
                          <tr
                            key={row.id}
                            className="border-b border-white/6 last:border-b-0 hover:bg-white/[0.025] transition-colors text-[13px]"
                          >
                            <td className="py-3.5 px-4 font-medium text-white whitespace-nowrap">
                              {row.name}
                              {row.isUnreadDeck && (
                                <span className="ml-2 font-mono text-[10px] text-[#F2C96B]">
                                  New
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[#B8B4AA] tabular-nums whitespace-nowrap">
                              {row.whatsapp}
                            </td>
                            <td className="py-3.5 px-4 font-mono font-semibold text-[#F2C96B] tabular-nums whitespace-nowrap">
                              {row.activeCode}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-right text-[#E5E2DA] tabular-nums whitespace-nowrap">
                              {Math.min(
                                row.currentStep,
                                authenticatedRestaurant.streakSteps.length,
                              )}
                              /{authenticatedRestaurant.streakSteps.length}
                            </td>
                            <td className={`py-3.5 px-4 whitespace-nowrap ${statusColor}`}>
                              {statusLabel}
                            </td>
                            <td className="py-3.5 px-4 text-[#B8B4AA] tabular-nums whitespace-nowrap">
                              {formatRelativeTime(row.lastVisit)}
                            </td>
                            <td className="py-3.5 px-4 text-[#B8B4AA] tabular-nums whitespace-nowrap">
                              {formatCardExpiryDate(row.expiresAt)}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                disabled={claimingRowId === row.id}
                                onClick={() => void handleQuickClaimRow(row)}
                                className="px-3 py-1.5 rounded-md border border-white/15 hover:border-[#E2B55A]/60 hover:text-[#F2C96B] text-xs font-medium text-[#E5E2DA] transition-colors cursor-pointer disabled:opacity-50"
                              >
                                {claimingRowId === row.id ? 'Claiming...' : 'Claim'}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Xbox / Coverflow Notification Deck */}
      <NotificationDeckModal
        isOpen={isDeckOpen}
        onClose={() => setIsDeckOpen(false)}
        restaurant={authenticatedRestaurant}
        cards={unreadDeckCards}
        onClaimCard={handleClaimFromDeck}
        onDismissCard={handleDismissFromDeck}
      />
    </div>
  );
}
