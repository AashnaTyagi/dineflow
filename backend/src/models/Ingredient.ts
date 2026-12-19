import mongoose, { Schema, Types } from 'mongoose';

export interface IIngredient {
  _id: Types.ObjectId;
  restaurant: Types.ObjectId;
  name: string;
  unit: string;
  stock: number;
  reorderLevel: number;
  createdAt: Date;
  updatedAt: Date;
}

const ingredientSchema = new Schema<IIngredient>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    name: { type: String, required: true, trim: true },
    unit: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, default: 0 },
    reorderLevel: { type: Number, required: true, min: 0, default: 5 },
  },
  { timestamps: true }
);

ingredientSchema.index({ restaurant: 1, name: 1 }, { unique: true });

export const Ingredient = mongoose.model<IIngredient>('Ingredient', ingredientSchema);
