import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Category } from '../models/Category.js';
import { MenuItem } from '../models/MenuItem.js';
import { emitToRestaurant } from '../sockets/io.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';

const router = Router();
router.use(authenticate);

const categorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(60),
    sortOrder: z.number().int().optional(),
  }),
});

const itemSchema = z.object({
  body: z.object({
    category: z.string().min(1),
    name: z.string().trim().min(1).max(80),
    description: z.string().trim().max(300).optional(),
    preparationSteps: z.string().trim().max(600).optional(),
    price: z.number().min(0),
    isVeg: z.boolean().optional(),
    available: z.boolean().optional(),
    recipe: z
      .array(
        z.object({
          ingredient: z.string().min(1),
          qty: z.number().positive(),
        })
      )
      .optional(),
  }),
});

router.get(
  '/',
  authorize('owner', 'manager', 'waiter', 'chef', 'cashier'),
  asyncHandler(async (req, res) => {
    const [categories, items] = await Promise.all([
      Category.find({ restaurant: req.user!.restaurantId }).sort({ sortOrder: 1, name: 1 }),
      MenuItem.find({ restaurant: req.user!.restaurantId })
        .sort({ name: 1 })
        .populate('category', 'name')
        .populate('recipe.ingredient', 'name unit stock'),
    ]);
    res.json({ categories, items });
  })
);

router.post(
  '/categories',
  authorize('owner', 'manager'),
  validate(categorySchema),
  asyncHandler(async (req, res) => {
    const category = await Category.create({
      restaurant: req.user!.restaurantId,
      name: req.body.name,
      sortOrder: req.body.sortOrder ?? 0,
    });
    emitToRestaurant(req.user!.restaurantId, 'menu:updated', { type: 'category' });
    res.status(201).json({ category });
  })
);

router.delete(
  '/categories/:id',
  authorize('owner', 'manager'),
  asyncHandler(async (req, res) => {
    await Category.findOneAndDelete({ _id: req.params.id, restaurant: req.user!.restaurantId });
    emitToRestaurant(req.user!.restaurantId, 'menu:updated', { type: 'category' });
    res.json({ ok: true });
  })
);

router.post(
  '/items',
  authorize('owner', 'manager'),
  validate(itemSchema),
  asyncHandler(async (req, res) => {
    const item = await MenuItem.create({
      restaurant: req.user!.restaurantId,
      ...req.body,
    });
    const populated = await MenuItem.findById(item._id)
      .populate('category', 'name')
      .populate('recipe.ingredient', 'name unit stock');
    emitToRestaurant(req.user!.restaurantId, 'menu:updated', populated);
    res.status(201).json({ item: populated });
  })
);

router.put(
  '/items/:id',
  authorize('owner', 'manager'),
  validate(itemSchema),
  asyncHandler(async (req, res) => {
    const item = await MenuItem.findOneAndUpdate(
      { _id: req.params.id, restaurant: req.user!.restaurantId },
      req.body,
      { new: true }
    )
      .populate('category', 'name')
      .populate('recipe.ingredient', 'name unit stock');
    if (!item) throw new AppError('Menu item not found', 404);
    emitToRestaurant(req.user!.restaurantId, 'menu:updated', item);
    res.json({ item });
  })
);

// One-tap "86" toggle
router.patch(
  '/items/:id/toggle',
  authorize('owner', 'manager', 'chef'),
  asyncHandler(async (req, res) => {
    const item = await MenuItem.findOne({ _id: req.params.id, restaurant: req.user!.restaurantId });
    if (!item) throw new AppError('Menu item not found', 404);
    item.available = !item.available;
    await item.save();
    const populated = await MenuItem.findById(item._id)
      .populate('category', 'name')
      .populate('recipe.ingredient', 'name unit stock');
    emitToRestaurant(req.user!.restaurantId, 'menu:updated', populated);
    res.json({ item: populated });
  })
);

router.delete(
  '/items/:id',
  authorize('owner', 'manager'),
  asyncHandler(async (req, res) => {
    await MenuItem.findOneAndDelete({ _id: req.params.id, restaurant: req.user!.restaurantId });
    emitToRestaurant(req.user!.restaurantId, 'menu:updated', { deletedId: req.params.id });
    res.json({ ok: true });
  })
);

export default router;
