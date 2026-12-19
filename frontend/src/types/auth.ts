export type UserRole = 'owner' | 'manager' | 'waiter' | 'chef' | 'cashier';

export interface RestaurantSummary {
  id: string;
  name: string;
  slug: string;
  taxPercent: number;
  serviceChargePercent: number;
  currency: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  restaurant: RestaurantSummary;
}

export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
}
