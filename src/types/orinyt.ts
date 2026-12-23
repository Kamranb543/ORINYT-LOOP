export type CustomerStatus = 'active' | 'claimed' | 'inactive';

export interface StreakStep {
  step: number;
  title: string;
  reward: string;
}

export interface RestaurantStats {
  totalCustomers: number;
  activeCodes: number;
  claimsToday: number;
  inactiveCount: number;
}

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  location: string;
  username: string;
  password: string;
  logoUrl: string;
  heroUrl: string;
  accentColor: string;
  currency: string;
  codeExpiryDays: number;
  inactiveDays: number;
  streakSteps: StreakStep[];
  walletBalancePkr: number;
  stats: RestaurantStats;
}

export interface CustomerRecord {
  id: string;
  restaurantId: string;
  name: string;
  whatsapp: string;
  currentStep: number;
  activeCode: string;
  status: CustomerStatus;
  lastVisit: string;
  expiresAt: string;
  isUnreadDeck: boolean;
  createdAt: string;
  claimedAt?: string;
}

export interface MockDatabase {
  restaurants: Restaurant[];
  customers: CustomerRecord[];
}

export interface RegisterCustomerPayload {
  name: string;
  whatsapp: string;
}

export interface RegisterCustomerResult {
  customer: CustomerRecord;
  isReturning: boolean;
}

export interface RestaurantSettingsPatch {
  name?: string;
  logoUrl?: string;
  codeExpiryDays?: number;
  inactiveDays?: number;
  streakSteps?: StreakStep[];
  walletBalancePkr?: number;
}

export interface ClaimResult {
  customer: CustomerRecord;
  previousStep: number;
  previousCode: string;
  claimedReward: string;
}
