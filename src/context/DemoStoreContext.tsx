import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  claimRewardCode,
  getAllRestaurants,
  getCustomers,
  loginRestaurant,
  lookupCustomerByPhone,
  markDeckCardReviewed,
  registerOrReturnCustomer,
  resetDemoData,
  simulateIncomingScan,
  updateCustomerName,
  updateRestaurantSettings,
} from '@/src/services/api';
import type {
  ClaimResult,
  CustomerRecord,
  RegisterCustomerPayload,
  RegisterCustomerResult,
  Restaurant,
  RestaurantSettingsPatch,
} from '@/src/types/orinyt';

const ADMIN_SESSION_KEY = 'orinyt_loop_admin_restaurant_id';
const CUSTOMER_CARD_KEY_PREFIX = 'orinyt_loop_customer_';

interface DemoStoreValue {
  restaurants: Restaurant[];
  activeRestaurant: Restaurant | null;
  customers: CustomerRecord[];
  authenticatedRestaurant: Restaurant | null;
  isHydrating: boolean;
  resetVersion: number;
  setActiveRestaurantSlug: (slug: string) => void;
  refreshCustomers: (restaurantId?: string) => Promise<void>;
  getRememberedCustomerId: (restaurantId: string) => string | null;
  setRememberedCustomerId: (restaurantId: string, customerId: string | null) => void;
  lookupCustomer: (restaurantId: string, phone: string) => Promise<CustomerRecord | null>;
  registerCustomer: (
    restaurantId: string,
    payload: RegisterCustomerPayload,
  ) => Promise<RegisterCustomerResult>;
  changeCustomerName: (customerId: string, newName: string) => Promise<CustomerRecord>;
  claimCode: (restaurantId: string, codeOrCustomerId: string) => Promise<ClaimResult>;
  reviewDeckCard: (customerId: string) => Promise<void>;
  simulateScan: (restaurantId: string) => Promise<CustomerRecord>;
  saveSettings: (restaurantId: string, patch: RestaurantSettingsPatch) => Promise<Restaurant>;
  loginAdmin: (username: string, password: string) => Promise<Restaurant | null>;
  logoutAdmin: () => void;
  resetAllDemoData: () => Promise<void>;
}

const DemoStoreContext = createContext<DemoStoreValue | null>(null);

export function DemoStoreProvider({ children }: { children: ReactNode }) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [activeSlug, setActiveSlug] = useState<string>('saffron-grill');
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [authenticatedRestaurantId, setAuthenticatedRestaurantId] = useState<string | null>(
    () => {
      if (typeof window === 'undefined') return null;
      return window.localStorage.getItem(ADMIN_SESSION_KEY);
    },
  );
  const [isHydrating, setIsHydrating] = useState(true);
  const [resetVersion, setResetVersion] = useState(0);

  const activeRestaurant = useMemo(() => {
    if (restaurants.length === 0) return null;
    return restaurants.find((r) => r.slug === activeSlug) ?? restaurants[0];
  }, [restaurants, activeSlug]);

  const authenticatedRestaurant = useMemo(() => {
    if (!authenticatedRestaurantId) return null;
    return restaurants.find((r) => r.id === authenticatedRestaurantId) ?? null;
  }, [restaurants, authenticatedRestaurantId]);

  const loadSnapshot = useCallback(async (preferredRestId?: string) => {
    const restList = await getAllRestaurants();
    setRestaurants(restList);
    const targetRest =
      restList.find((r) => r.id === preferredRestId) ??
      restList.find((r) => r.slug === activeSlug) ??
      restList[0];
    if (targetRest) {
      const restCustomers = await getCustomers(targetRest.id);
      setCustomers(restCustomers);
    } else {
      setCustomers([]);
    }
  }, [activeSlug]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await loadSnapshot();
      } finally {
        if (mounted) setIsHydrating(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadSnapshot]);

  const refreshCustomers = useCallback(
    async (restaurantId?: string) => {
      const targetId = restaurantId ?? activeRestaurant?.id;
      if (!targetId) return;
      const [restList, restCustomers] = await Promise.all([
        getAllRestaurants(),
        getCustomers(targetId),
      ]);
      setRestaurants(restList);
      setCustomers(restCustomers);
    },
    [activeRestaurant?.id],
  );

  const setActiveRestaurantSlug = useCallback((slug: string) => {
    setActiveSlug(slug);
    const match = restaurants.find((r) => r.slug === slug);
    if (match) {
      void getCustomers(match.id).then(setCustomers);
    }
  }, [restaurants]);

  const getRememberedCustomerId = useCallback((restaurantId: string): string | null => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(`${CUSTOMER_CARD_KEY_PREFIX}${restaurantId}`);
  }, []);

  const setRememberedCustomerId = useCallback(
    (restaurantId: string, customerId: string | null) => {
      if (typeof window === 'undefined') return;
      const key = `${CUSTOMER_CARD_KEY_PREFIX}${restaurantId}`;
      if (customerId) {
        window.localStorage.setItem(key, customerId);
      } else {
        window.localStorage.removeItem(key);
      }
    },
    [],
  );

  const lookupCustomer = useCallback(async (restaurantId: string, phone: string) => {
    return lookupCustomerByPhone(restaurantId, phone);
  }, []);

  const registerCustomer = useCallback(
    async (restaurantId: string, payload: RegisterCustomerPayload) => {
      const result = await registerOrReturnCustomer(restaurantId, payload);
      setRememberedCustomerId(restaurantId, result.customer.id);
      await refreshCustomers(restaurantId);
      return result;
    },
    [refreshCustomers, setRememberedCustomerId],
  );

  const changeCustomerName = useCallback(
    async (customerId: string, newName: string) => {
      const updated = await updateCustomerName(customerId, newName);
      setRememberedCustomerId(updated.restaurantId, updated.id);
      await refreshCustomers(updated.restaurantId);
      return updated;
    },
    [refreshCustomers, setRememberedCustomerId],
  );

  const claimCode = useCallback(
    async (restaurantId: string, codeOrCustomerId: string) => {
      const result = await claimRewardCode(restaurantId, codeOrCustomerId);
      await refreshCustomers(restaurantId);
      return result;
    },
    [refreshCustomers],
  );

  const reviewDeckCard = useCallback(
    async (customerId: string) => {
      const updated = await markDeckCardReviewed(customerId);
      await refreshCustomers(updated.restaurantId);
    },
    [refreshCustomers],
  );

  const simulateScan = useCallback(
    async (restaurantId: string) => {
      const created = await simulateIncomingScan(restaurantId);
      await refreshCustomers(restaurantId);
      return created;
    },
    [refreshCustomers],
  );

  const saveSettings = useCallback(
    async (restaurantId: string, patch: RestaurantSettingsPatch) => {
      const updated = await updateRestaurantSettings(restaurantId, patch);
      await refreshCustomers(restaurantId);
      return updated;
    },
    [refreshCustomers],
  );

  const loginAdmin = useCallback(async (username: string, password: string) => {
    const match = await loginRestaurant(username, password);
    if (match) {
      setAuthenticatedRestaurantId(match.id);
      setActiveSlug(match.slug);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(ADMIN_SESSION_KEY, match.id);
      }
      await refreshCustomers(match.id);
    }
    return match;
  }, [refreshCustomers]);

  const logoutAdmin = useCallback(() => {
    setAuthenticatedRestaurantId(null);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
    }
  }, []);

  const resetAllDemoData = useCallback(async () => {
    const fresh = await resetDemoData();
    if (typeof window !== 'undefined') {
      for (const rest of fresh.restaurants) {
        window.localStorage.removeItem(`${CUSTOMER_CARD_KEY_PREFIX}${rest.id}`);
      }
    }
    setRestaurants(fresh.restaurants);
    const target =
      fresh.restaurants.find((r) => r.slug === activeSlug) ?? fresh.restaurants[0];
    if (target) {
      setCustomers(fresh.customers.filter((c) => c.restaurantId === target.id));
    }
    setResetVersion((v) => v + 1);
  }, [activeSlug]);

  const value: DemoStoreValue = {
    restaurants,
    activeRestaurant,
    customers,
    authenticatedRestaurant,
    isHydrating,
    resetVersion,
    setActiveRestaurantSlug,
    refreshCustomers,
    getRememberedCustomerId,
    setRememberedCustomerId,
    lookupCustomer,
    registerCustomer,
    changeCustomerName,
    claimCode,
    reviewDeckCard,
    simulateScan,
    saveSettings,
    loginAdmin,
    logoutAdmin,
    resetAllDemoData,
  };

  return (
    <DemoStoreContext.Provider value={value}>{children}</DemoStoreContext.Provider>
  );
}

export function useDemoStore(): DemoStoreValue {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error('useDemoStore must be used inside DemoStoreProvider.');
  }
  return ctx;
}
