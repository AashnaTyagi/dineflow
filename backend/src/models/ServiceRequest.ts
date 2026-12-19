import mongoose, { Schema, Types } from 'mongoose';

export const REQUEST_TYPES = ['waiter', 'water', 'bill'] as const;
export type ServiceRequestType = (typeof REQUEST_TYPES)[number];

export interface IServiceRequest {
  _id: Types.ObjectId;
  restaurant: Types.ObjectId;
  table: Types.ObjectId;
  type: ServiceRequestType;
  status: 'open' | 'done';
  notes?: string;
  resolvedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const serviceRequestSchema = new Schema<IServiceRequest>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    table: { type: Schema.Types.ObjectId, ref: 'Table', required: true },
    type: { type: String, enum: REQUEST_TYPES, required: true },
    status: { type: String, enum: ['open', 'done'], default: 'open' },
    notes: { type: String, default: '' },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

serviceRequestSchema.index({ restaurant: 1, status: 1, createdAt: -1 });

export const ServiceRequest = mongoose.model<IServiceRequest>('ServiceRequest', serviceRequestSchema);
