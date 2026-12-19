import mongoose, { Schema, Types } from 'mongoose';

export interface IRecipeItem {
  ingredient: Types.ObjectId;
  qty: number;
}

export interface IMenuItem {
  _id: Types.ObjectId;
  restaurant: Types.ObjectId;
  category: Types.ObjectId;
  name: string;
  description: string;
  preparationSteps: string;
  price: number;
  available: boolean;
  isVeg: boolean;
  recipe: IRecipeItem[];
  createdAt: Date;
  updatedAt: Date;
}

const recipeItemSchema = new Schema<IRecipeItem>(
  {
    ingredient: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true },
    qty: { type: Number, required: true, min: 0.001 },
  },
  { _id: false }
);

const menuItemSchema = new Schema<IMenuItem>(
  {
    restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    preparationSteps: { type: String, default: '', trim: true },
    price: { type: Number, required: true, min: 0 },
    available: { type: Boolean, default: true },
    isVeg: { type: Boolean, default: false },
    recipe: { type: [recipeItemSchema], default: [] },
  },
  { timestamps: true }
);

menuItemSchema.index({ restaurant: 1, category: 1, available: 1 });

export const MenuItem = mongoose.model<IMenuItem>('MenuItem', menuItemSchema);
