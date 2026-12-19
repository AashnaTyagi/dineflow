import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Ingredient } from '../models/Ingredient.js';
import { emitToRestaurant } from '../sockets/io.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';

const router = Router();
router.use(authenticate);

const ingredientSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(80),
    unit: z.string().trim().min(1).max(20),
    stock: z.number(),
    reorderLevel: z.number().min(0),
  }),
});

const restockSchema = z.object({
  body: z.object({ amount: z.number().positive() }),
});

router.get(
  '/',
  authorize('owner', 'manager', 'chef'),
  asyncHandler(async (req, res) => {
    const ingredients = await Ingredient.find({ restaurant: req.user!.restaurantId }).sort({ name: 1 });
    res.json({ ingredients });
  })
);

router.post(
  '/',
  authorize('owner', 'manager'),
  validate(ingredientSchema),
  asyncHandler(async (req, res) => {
    const ingredient = await Ingredient.create({
      restaurant: req.user!.restaurantId,
      ...req.body,
    });
    emitToRestaurant(req.user!.restaurantId, 'inventory:updated', ingredient);
    res.status(201).json({ ingredient });
  })
);

router.patch(
  '/:id/restock',
  authorize('owner', 'manager', 'chef'),
  validate(restockSchema),
  asyncHandler(async (req, res) => {
    const ingredient = await Ingredient.findOneAndUpdate(
      { _id: req.params.id, restaurant: req.user!.restaurantId },
      { $inc: { stock: req.body.amount } },
      { new: true }
    );
    if (!ingredient) throw new AppError('Ingredient not found', 404);
    emitToRestaurant(req.user!.restaurantId, 'inventory:updated', ingredient);
    res.json({ ingredient });
  })
);

router.delete(
  '/:id',
  authorize('owner', 'manager'),
  asyncHandler(async (req, res) => {
    await Ingredient.findOneAndDelete({ _id: req.params.id, restaurant: req.user!.restaurantId });
    emitToRestaurant(req.user!.restaurantId, 'inventory:updated', { deletedId: req.params.id });
    res.json({ ok: true });
  })
);

export default router;
