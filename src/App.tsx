import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { DemoSwitcher, type DemoRoute } from '@/src/components/DemoSwitcher';
import { DemoStoreProvider, useDemoStore } from '@/src/context/DemoStoreContext';
import { AdminDashboardPage } from '@/src/pages/AdminDashboardPage';
import { CustomerFlowPage } from '@/src/pages/CustomerFlowPage';
import { QrTentPage } from '@/src/pages/QrTentPage';

interface ParsedLocation {
  route: DemoRoute;
  slug?: string;
  adminSection?: 'overview' | 'settings';
}

function parsePathname(pathname: string): ParsedLocation {
  if (pathname.startsWith('/admin/settings')) {
    return { route: 'admin', adminSection: 'settings' };
  }
  if (pathname.startsWith('/admin')) {
    return { route: 'admin', adminSection: 'overview' };
  }
  if (pathname.startsWith('/qr')) {
    return { route: 'qr' };
  }
  const restMatch = pathname.match(/^\/r\/([^/]+)/);
  if (restMatch?.[1]) {
    return { route: 'customer', slug: decodeURIComponent(restMatch[1]) };
  }
  return { route: 'customer' };
}

function buildPath(
  route: DemoRoute,
  slug?: string,
  adminSection: 'overview' | 'settings' = 'overview',
): string {
  if (route === 'admin') {
    return adminSection === 'settings' ? '/admin/settings' : '/admin';
  }
  if (route === 'qr') return '/qr';
  return slug ? `/r/${encodeURIComponent(slug)}` : '/customer';
}

function OrinytLoopShell() {
  const { activeRestaurant, setActiveRestaurantSlug, resetAllDemoData } = useDemoStore();
  const [locationState, setLocationState] = useState<ParsedLocation>(() =>
    typeof window !== 'undefined'
      ? parsePathname(window.location.pathname)
      : { route: 'customer' },
  );

  useEffect(() => {
    const handlePopState = () => {
      setLocationState(parsePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback(
    (
      route: DemoRoute,
      slug?: string,
      adminSection: 'overview' | 'settings' = 'overview',
    ) => {
      const targetSlug = slug ?? activeRestaurant?.slug;
      const nextPath = buildPath(route, targetSlug, adminSection);
      if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      setLocationState({ route, slug: targetSlug, adminSection });
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [activeRestaurant?.slug],
  );

  const handleSelectRestaurantSlug = useCallback(
    (slug: string) => {
      setActiveRestaurantSlug(slug);
      if (locationState.route === 'customer') {
        const nextPath = buildPath('customer', slug);
        if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
          window.history.pushState({}, '', nextPath);
        }
        setLocationState({ route: 'customer', slug });
      }
    },
    [locationState.route, setActiveRestaurantSlug],
  );

  const handleAdminSectionChange = useCallback(
    (section: 'overview' | 'settings') => {
      const nextPath = buildPath('admin', activeRestaurant?.slug, section);
      if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      setLocationState((prev) => ({ ...prev, route: 'admin', adminSection: section }));
    },
    [activeRestaurant?.slug],
  );

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F5F4F0]">
      <DemoSwitcher
        activeRoute={locationState.route}
        onNavigate={(route, slug) => navigate(route, slug, 'overview')}
        activeRestaurant={activeRestaurant}
        onResetData={resetAllDemoData}
      />

      <AnimatePresence mode="wait">
        <motion.main
          key={locationState.route}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          {locationState.route === 'customer' && (
            <CustomerFlowPage
              slug={locationState.slug}
              onSelectRestaurantSlug={handleSelectRestaurantSlug}
            />
          )}
          {locationState.route === 'qr' && (
            <QrTentPage
              onOpenCustomerView={(slug) => navigate('customer', slug)}
            />
          )}
          {locationState.route === 'admin' && (
            <AdminDashboardPage
              initialSection={locationState.adminSection ?? 'overview'}
              onSectionChange={handleAdminSectionChange}
            />
          )}
        </motion.main>
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <DemoStoreProvider>
        <OrinytLoopShell />
      </DemoStoreProvider>
    </MotionConfig>
  );
}
