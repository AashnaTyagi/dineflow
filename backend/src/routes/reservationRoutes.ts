import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Reservation, RESERVATION_STATUSES } from '../models/Reservation.js';
import { Table } from '../models/Table.js';
import { emitToRestaurant } from '../sockets/io.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';

const router = Router();
router.use(authenticate);

const statusSchema = z.object({
  body: z.object({ status: z.enum(RESERVATION_STATUSES) }),
});

const seatSchema = z.object({
  body: z.object({ tableId: z.string().min(1) }),
});

router.get(
  '/',
  authorize('owner', 'manager', 'waiter'),
  asyncHandler(async (req, res) => {
    const reservations = await Reservation.find({ restaurant: req.user!.restaurantId })
      .sort({ dateTime: 1 })
      .limit(100)
      .populate('table', 'number label status');
    res.json({ reservations });
  })
);

router.patch(
  '/:id/status',
  authorize('owner', 'manager', 'waiter'),
  validate(statusSchema),
  asyncHandler(async (req, res) => {
    const reservation = await Reservation.findOneAndUpdate(
      { _id: req.params.id, restaurant: req.user!.restaurantId },
      { status: req.body.status },
      { new: true }
    ).populate('table', 'number label status');
    if (!reservation) throw new AppError('Reservation not found', 404);
    emitToRestaurant(req.user!.restaurantId, 'reservation:updated', reservation);
    res.json({ reservation });
  })
);

router.post(
  '/:id/seat',
  authorize('owner', 'manager', 'waiter'),
  validate(seatSchema),
  asyncHandler(async (req, res) => {
    const rid = req.user!.restaurantId;
    const table = await Table.findOne({ _id: req.body.tableId, restaurant: rid });
    if (!table) throw new AppError('Table not found', 404);
    if (table.status !== 'vacant') throw new AppError('Selected table is not vacant', 400);

    const reservation = await Reservation.findOneAndUpdate(
      { _id: req.params.id, restaurant: rid },
      { status: 'seated', table: table._id },
      { new: true }
    ).populate('table', 'number label status');
    if (!reservation) throw new AppError('Reservation not found', 404);

    table.status = 'occupied';
    await table.save();

    emitToRestaurant(rid, 'table:updated', table);
    emitToRestaurant(rid, 'reservation:updated', reservation);
    res.json({ reservation, table });
  })
);

export default router;
