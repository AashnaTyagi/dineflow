import mongoose, { Schema, Types } from 'mongoose';

export const ORDER_STATUSES = ['new', 'preparing', 'ready', 'served', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_ITEM_STATUSES = ['new', 'preparing', 'ready', 'served'] as const;
export type OrderItemStatus = (typeof ORDER_ITEM_STATUSES)[number];

export interface IOrderItem {
  _id: Types.ObjectId;
  menuItem: Types.ObjectId;
  name: string;
  price: number;
  qty: number;
  notes?: string;
  status: OrderItemStatus;
  startedAt?: Date;
  readyAt?: Date;
}

export interface IOrder {
  _id: Types.ObjectId;
  restaurant: Types.ObjectId;
  table: Types.ObjectId;
  orderNumber: string;
  source: 'staff' | 'qr';
  status: OrderStatus;
  items: IOrderItem[];
  totalAmount: number;
  notes?: string;
  createdBy?: Types.ObjectId;
  billed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>({
  menuItem: { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  qty: { type: Number, required: true, min: 1 },
  notes: { type: String, default: '' },
  status: { type: String, enum: ORDER_ITEM_STATUSES, default: 'new' },
  startedAt: { type: Date },
  readyAt: { type: Date },
});

const orderSchema = new Schema<IOrder>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    table: { type: Schema.Types.ObjectId, ref: 'Table', required: true },
    orderNumber: { type: String, required: true },
    source: { type: String, enum: ['staff', 'qr'], default: 'staff' },
    status: { type: String, enum: ORDER_STATUSES, default: 'new' },
    items: { type: [orderItemSchema], required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    notes: { type: String, default: '' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    billed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.index({ restaurant: 1, createdAt: -1 });
orderSchema.index({ restaurant: 1, status: 1, createdAt: -1 });
orderSchema.index({ restaurant: 1, table: 1, billed: 1 });

export const Order = mongoose.model<IOrder>('Order', orderSchema);
