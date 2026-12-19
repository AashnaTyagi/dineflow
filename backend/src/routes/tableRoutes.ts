import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Table, TABLE_STATUSES } from '../models/Table.js';
import { emitToRestaurant } from '../sockets/io.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';

const router = Router();
router.use(authenticate);

const createTableSchema = z.object({
  body: z.object({
    number: z.number().int().min(1),
    label: z.string().trim().min(1).max(40).optional(),
    seats: z.number().int().min(1).max(30).default(4),
  }),
});

const statusSchema = z.object({
  body: z.object({ status: z.enum(TABLE_STATUSES) }),
});

router.get(
  '/',
  authorize('owner', 'manager', 'waiter', 'chef', 'cashier'),
  asyncHandler(async (req, res) => {
    const tables = await Table.find({ restaurant: req.user!.restaurantId }).sort({ number: 1 });
    res.json({ tables });
  })
);

router.post(
  '/',
  authorize('owner', 'manager'),
  validate(createTableSchema),
  asyncHandler(async (req, res) => {
    const { number, seats, label } = req.body;
    const table = await Table.create({
      restaurant: req.user!.restaurantId,
      number,
      seats,
      label: label || `Table ${String(number).padStart(2, '0')}`,
      status: 'vacant',
    });
    emitToRestaurant(req.user!.restaurantId, 'table:updated', table);
    res.status(201).json({ table });
  })
);

router.patch(
  '/:id/status',
  authorize('owner', 'manager', 'waiter', 'cashier'),
  validate(statusSchema),
  asyncHandler(async (req, res) => {
    const table = await Table.findOneAndUpdate(
      { _id: req.params.id, restaurant: req.user!.restaurantId },
      { status: req.body.status },
      { new: true }
    );
    if (!table) throw new AppError('Table not found', 404);
    emitToRestaurant(req.user!.restaurantId, 'table:updated', table);
    res.json({ table });
  })
);

export default router;
