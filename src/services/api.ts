import rawSeedData from '@/src/data/mockData.json';
import type {
  ClaimResult,
  CustomerRecord,
  MockDatabase,
  RegisterCustomerPayload,
  RegisterCustomerResult,
  Restaurant,
  RestaurantSettingsPatch,
} from '@/src/types/orinyt';

const STORAGE_KEY = 'orinyt_loop_demo_db_v1';
const SIMULATED_LATENCY_MS = 160;

const SIMULATED_NAMES = [
  'Taimoor Hassan',
  'Sana Malik',
  'Omer Shahzad',
  'Nimra Yousaf',
  'Fawad Ahmed',
  'Amna Riaz',
  'Zeeshan Butt',
  'Komal Sheikh',
  'Haris Siddique',
  'Maryam Iqbal',
];

function delay(ms = SIMULATED_LATENCY_MS): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneSeed(): MockDatabase {
  return JSON.parse(JSON.stringify(rawSeedData)) as MockDatabase;
}

export function normalizePakistanPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('92') && digits.length === 12) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export function formatPakistanPhone(input: string): string {
  const digits = normalizePakistanPhone(input);
  if (digits.length === 11) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return input.trim();
}

export function isValidPakistanPhone(input: string): boolean {
  const digits = normalizePakistanPhone(input);
  return /^03\d{9}$/.test(digits);
}

function generateLoopCode(existingCodes: Set<string>): string {
  let code = '';
  let attempts = 0;
  do {
    const num = Math.floor(1000 + Math.random() * 9000);
    code = `LP-${num}`;
    attempts += 1;
  } while (existingCodes.has(code) && attempts < 200);
  return code;
}

function computeExpiryIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + Math.max(1, days));
  return date.toISOString();
}

function readDb(): MockDatabase {
  if (typeof window === 'undefined') {
    return cloneSeed();
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      const seeded = cloneSeed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(saved) as MockDatabase;
    if (!Array.isArray(parsed.restaurants) || !Array.isArray(parsed.customers)) {
      const seeded = cloneSeed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return parsed;
  } catch {
    return cloneSeed();
  }
}

function writeDb(db: MockDatabase): MockDatabase {
  const recomputed: MockDatabase = {
    restaurants: db.restaurants.map((rest) => {
      const restCustomers = db.customers.filter((c) => c.restaurantId === rest.id);
      const todayKey = new Date().toISOString().slice(0, 10);
      const inactiveCutoffMs = rest.inactiveDays * 24 * 60 * 60 * 1000;
      const nowMs = Date.now();

      const activeCodes = restCustomers.filter((c) => c.status === 'active').length;
      const claimsToday = restCustomers.filter(
        (c) => c.claimedAt && c.claimedAt.slice(0, 10) === todayKey,
      ).length;
      const inactiveCount = restCustomers.filter((c) => {
        if (c.status === 'inactive') return true;
        return nowMs - new Date(c.lastVisit).getTime() >= inactiveCutoffMs;
      }).length;

      return {
        ...rest,
        stats: {
          totalCustomers: restCustomers.length,
          activeCodes,
          claimsToday,
          inactiveCount,
        },
      };
    }),
    customers: db.customers,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recomputed));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts.
    }
  }
  return recomputed;
}

/**
 * Replace any of these functions with real fetch('/api/...') or Supabase calls
 * when connecting a production backend. Return shapes stay identical.
 */

export async function getAllRestaurants(): Promise<Restaurant[]> {
  await delay(60);
  const db = readDb();
  return db.restaurants;
}

export async function getRestaurantBySlug(slug: string): Promise<Restaurant | null> {
  await delay(80);
  const db = readDb();
  return (
    db.restaurants.find((r) => r.slug === slug) ??
    db.restaurants[0] ??
    null
  );
}

export async function loginRestaurant(
  username: string,
  password: string,
): Promise<Restaurant | null> {
  await delay(220);
  const db = readDb();
  const normalizedUser = username.trim().toLowerCase();
  const match = db.restaurants.find(
    (r) =>
      r.username.toLowerCase() === normalizedUser &&
      r.password === password,
  );
  return match ?? null;
}

export async function getCustomers(restaurantId: string): Promise<CustomerRecord[]> {
  await delay(90);
  const db = readDb();
  return db.customers
    .filter((c) => c.restaurantId === restaurantId)
    .sort((a, b) => new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime());
}

export async function getCustomerById(customerId: string): Promise<CustomerRecord | null> {
  await delay(60);
  const db = readDb();
  return db.customers.find((c) => c.id === customerId) ?? null;
}

export async function lookupCustomerByPhone(
  restaurantId: string,
  phone: string,
): Promise<CustomerRecord | null> {
  await delay(180);
  const target = normalizePakistanPhone(phone);
  if (!target) return null;
  const db = readDb();
  return (
    db.customers.find(
      (c) =>
        c.restaurantId === restaurantId &&
        normalizePakistanPhone(c.whatsapp) === target,
    ) ?? null
  );
}

export async function registerOrReturnCustomer(
  restaurantId: string,
  payload: RegisterCustomerPayload,
): Promise<RegisterCustomerResult> {
  await delay(200);
  const db = readDb();
  const restaurant = db.restaurants.find((r) => r.id === restaurantId);
  if (!restaurant) {
    throw new Error('Restaurant not found.');
  }

  const formattedPhone = formatPakistanPhone(payload.whatsapp);
  const normalizedTarget = normalizePakistanPhone(payload.whatsapp);

  const existingIndex = db.customers.findIndex(
    (c) =>
      c.restaurantId === restaurantId &&
      normalizePakistanPhone(c.whatsapp) === normalizedTarget,
  );

  if (existingIndex !== -1) {
    const existing = db.customers[existingIndex];
    const updated: CustomerRecord = {
      ...existing,
      lastVisit: new Date().toISOString(),
      status: existing.status === 'inactive' ? 'active' : existing.status,
      isUnreadDeck: true,
    };
    const nextCustomers = [...db.customers];
    nextCustomers[existingIndex] = updated;
    writeDb({ ...db, customers: nextCustomers });
    return { customer: updated, isReturning: true };
  }

  const existingCodes = new Set(db.customers.map((c) => c.activeCode));
  const nowIso = new Date().toISOString();
  const newCustomer: CustomerRecord = {
    id: `cust-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    restaurantId,
    name: payload.name.trim(),
    whatsapp: formattedPhone,
    currentStep: 1,
    activeCode: generateLoopCode(existingCodes),
    status: 'active',
    lastVisit: nowIso,
    expiresAt: computeExpiryIso(restaurant.codeExpiryDays),
    isUnreadDeck: true,
    createdAt: nowIso,
  };

  writeDb({ ...db, customers: [newCustomer, ...db.customers] });
  return { customer: newCustomer, isReturning: false };
}

export async function updateCustomerName(
  customerId: string,
  newName: string,
): Promise<CustomerRecord> {
  await delay(140);
  const db = readDb();
  const index = db.customers.findIndex((c) => c.id === customerId);
  if (index === -1) {
    throw new Error('Customer record not found.');
  }
  const updated: CustomerRecord = {
    ...db.customers[index],
    name: newName.trim(),
    lastVisit: new Date().toISOString(),
    isUnreadDeck: true,
  };
  const nextCustomers = [...db.customers];
  nextCustomers[index] = updated;
  writeDb({ ...db, customers: nextCustomers });
  return updated;
}

export async function claimRewardCode(
  restaurantId: string,
  codeOrCustomerId: string,
): Promise<ClaimResult> {
  await delay(180);
  const db = readDb();
  const restaurant = db.restaurants.find((r) => r.id === restaurantId);
  if (!restaurant) {
    throw new Error('Restaurant not found.');
  }

  const needle = codeOrCustomerId.trim().toUpperCase();
  const index = db.customers.findIndex(
    (c) =>
      c.restaurantId === restaurantId &&
      (c.id === codeOrCustomerId || c.activeCode.toUpperCase() === needle),
  );

  if (index === -1) {
    throw new Error('No matching customer or reward code found.');
  }

  const current = db.customers[index];
  const previousStep = current.currentStep;
  const previousCode = current.activeCode;
  const stepMeta =
    restaurant.streakSteps.find((s) => s.step === previousStep) ??
    restaurant.streakSteps[0];

  const maxSteps = restaurant.streakSteps.length || 5;
  const nextStep = previousStep >= maxSteps ? 1 : previousStep + 1;
  const existingCodes = new Set(db.customers.map((c) => c.activeCode));
  const nowIso = new Date().toISOString();

  const updated: CustomerRecord = {
    ...current,
    currentStep: nextStep,
    activeCode: generateLoopCode(existingCodes),
    status: 'active',
    lastVisit: nowIso,
    claimedAt: nowIso,
    expiresAt: computeExpiryIso(restaurant.codeExpiryDays),
    isUnreadDeck: false,
  };

  const nextCustomers = [...db.customers];
  nextCustomers[index] = updated;
  writeDb({ ...db, customers: nextCustomers });

  return {
    customer: updated,
    previousStep,
    previousCode,
    claimedReward: stepMeta?.reward ?? 'Streak Reward',
  };
}

export async function markDeckCardReviewed(customerId: string): Promise<CustomerRecord> {
  await delay(100);
  const db = readDb();
  const index = db.customers.findIndex((c) => c.id === customerId);
  if (index === -1) {
    throw new Error('Customer record not found.');
  }
  const updated: CustomerRecord = {
    ...db.customers[index],
    isUnreadDeck: false,
  };
  const nextCustomers = [...db.customers];
  nextCustomers[index] = updated;
  writeDb({ ...db, customers: nextCustomers });
  return updated;
}

export async function simulateIncomingScan(restaurantId: string): Promise<CustomerRecord> {
  await delay(150);
  const db = readDb();
  const restaurant = db.restaurants.find((r) => r.id === restaurantId);
  if (!restaurant) {
    throw new Error('Restaurant not found.');
  }

  const existingCodes = new Set(db.customers.map((c) => c.activeCode));
  const existingPhones = new Set(db.customers.map((c) => c.whatsapp));
  const randomName =
    SIMULATED_NAMES[Math.floor(Math.random() * SIMULATED_NAMES.length)];

  const prefixList = ['0300', '0301', '0321', '0333', '0345', '0312'];
  let phone = '';
  let attempts = 0;
  do {
    const prefix = prefixList[Math.floor(Math.random() * prefixList.length)];
    const tail = Math.floor(1000000 + Math.random() * 8999999);
    phone = `${prefix}-${tail}`;
    attempts += 1;
  } while (existingPhones.has(phone) && attempts < 100);

  const nowIso = new Date().toISOString();
  const step = Math.floor(Math.random() * Math.min(4, restaurant.streakSteps.length)) + 1;

  const newCustomer: CustomerRecord = {
    id: `cust-sim-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    restaurantId,
    name: randomName,
    whatsapp: phone,
    currentStep: step,
    activeCode: generateLoopCode(existingCodes),
    status: 'active',
    lastVisit: nowIso,
    expiresAt: computeExpiryIso(restaurant.codeExpiryDays),
    isUnreadDeck: true,
    createdAt: nowIso,
  };

  writeDb({ ...db, customers: [newCustomer, ...db.customers] });
  return newCustomer;
}

export async function updateRestaurantSettings(
  restaurantId: string,
  patch: RestaurantSettingsPatch,
): Promise<Restaurant> {
  await delay(160);
  const db = readDb();
  const index = db.restaurants.findIndex((r) => r.id === restaurantId);
  if (index === -1) {
    throw new Error('Restaurant not found.');
  }

  const nextSteps = patch.streakSteps ?? db.restaurants[index].streakSteps;
  const maxStep = Math.max(1, nextSteps.length);

  const updated: Restaurant = {
    ...db.restaurants[index],
    ...patch,
    name: patch.name !== undefined ? patch.name.trim() || db.restaurants[index].name : db.restaurants[index].name,
    logoUrl: patch.logoUrl !== undefined ? patch.logoUrl : db.restaurants[index].logoUrl,
    streakSteps: nextSteps,
  };

  // Clamp customer currentStep if restaurant reduced total steps
  const nextCustomers = db.customers.map((c) =>
    c.restaurantId === restaurantId && c.currentStep > maxStep
      ? { ...c, currentStep: maxStep }
      : c,
  );

  const nextRestaurants = [...db.restaurants];
  nextRestaurants[index] = updated;
  const saved = writeDb({ restaurants: nextRestaurants, customers: nextCustomers });
  return saved.restaurants[index];
}

export async function resetDemoData(): Promise<MockDatabase> {
  await delay(140);
  const seeded = cloneSeed();
  return writeDb(seeded);
}
