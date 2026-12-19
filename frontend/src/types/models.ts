export type TableStatus = 'vacant' | 'occupied' | 'reserved';
export type OrderStatus = 'new' | 'preparing' | 'ready' | 'served' | 'cancelled';
export type OrderItemStatus = 'new' | 'preparing' | 'ready' | 'served';
export type PaymentMethod = 'cash' | 'card' | 'upi';
export type ReservationStatus = 'pending' | 'confirmed' | 'seated' | 'cancelled' | 'no_show';

export interface TableItem {
  _id: string;
  number: number;
  label: string;
  seats: number;
  status: TableStatus;
}

export interface CategoryItem {
  _id: string;
  name: string;
  sortOrder: number;
}

export interface IngredientItem {
  _id: string;
  name: string;
  unit: string;
  stock: number;
  reorderLevel: number;
}

export interface RecipeEntry {
  ingredient: IngredientItem | string;
  qty: number;
}

export interface MenuItemDTO {
  _id: string;
  category: CategoryItem | string;
  name: string;
  description: string;
  preparationSteps?: string;
  price: number;
  available: boolean;
  isVeg: boolean;
  recipe: RecipeEntry[];
}

export interface OrderLineDTO {
  _id: string;
  menuItem: string;
  name: string;
  price: number;
  qty: number;
  notes?: string;
  status: OrderItemStatus;
  startedAt?: string;
  readyAt?: string;
}

export interface OrderDTO {
  _id: string;
  table: TableItem | string;
  orderNumber: string;
  source: 'staff' | 'qr';
  status: OrderStatus;
  items: OrderLineDTO[];
  totalAmount: number;
  notes?: string;
  billed: boolean;
  createdAt: string;
}

export interface BillDTO {
  _id: string;
  table: TableItem | string;
  billNumber: string;
  items: { name: string; price: number; qty: number; total: number }[];
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  serviceChargePercent: number;
  serviceChargeAmount: number;
  total: number;
  paymentMethod?: PaymentMethod;
  status: 'unpaid' | 'paid';
  paidAt?: string;
  createdAt: string;
}

export interface ServiceRequestDTO {
  _id: string;
  table: TableItem | string;
  type: 'waiter' | 'water' | 'bill';
  status: 'open' | 'done';
  notes?: string;
  createdAt: string;
}

export interface ReservationDTO {
  _id: string;
  table?: TableItem | null;
  guestName: string;
  phone: string;
  partySize: number;
  dateTime: string;
  notes?: string;
  status: ReservationStatus;
}

export interface FeedbackDTO {
  _id: string;
  table: TableItem | string;
  foodRating: number;
  serviceRating: number;
  comment: string;
  createdAt: string;
}

export interface AnalyticsOverview {
  kpis: {
    todayRevenue: number;
    todayBills: number;
    monthRevenue: number;
    todayOrders: number;
    activeOrders: number;
    cancellations: number;
    avgFoodRating: number;
    avgServiceRating: number;
    feedbackCount: number;
  };
  revenue14Days: { date: string; label: string; revenue: number; orders: number }[];
  topItems: { name: string; qty: number; revenue: number }[];
  busyHours: { hour: number; label: string; orders: number }[];
  tables: TableItem[];
  lowStock: IngredientItem[];
  todayReservations: ReservationDTO[];
}
