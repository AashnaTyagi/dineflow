import mongoose, { Schema, Types } from 'mongoose';

export interface IFeedback {
  _id: Types.ObjectId;
  restaurant: Types.ObjectId;
  table: Types.ObjectId;
  order?: Types.ObjectId | null;
  foodRating: number;
  serviceRating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

const feedbackSchema = new Schema<IFeedback>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    table: { type: Schema.Types.ObjectId, ref: 'Table', required: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
    foodRating: { type: Number, required: true, min: 1, max: 5 },
    serviceRating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

feedbackSchema.index({ restaurant: 1, createdAt: -1 });

export const Feedback = mongoose.model<IFeedback>('Feedback', feedbackSchema);
