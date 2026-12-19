import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { Category } from '../models/Category.js';
import { Feedback } from '../models/Feedback.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { Reservation } from '../models/Reservation.js';
import { Restaurant } from '../models/Restaurant.js';
import { ServiceRequest, REQUEST_TYPES } from '../models/ServiceRequest.js';
import { Table } from '../models/Table.js';
import * as orderService from '../services/orderService.js';
import { emitToRestaurant } from '../sockets/io.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';

const router = Router();

// Public QR menu by tableId
router.get(
  '/menu/:tableId',
  asyncHandler(async (req, res) => {
    const table = await Table.findById(req.params.tableId);
    if (!table) throw new AppError('Table not found', 404);

    const [restaurant, categories, items, orders] = await Promise.all([
      Restaurant.findById(table.restaurant).select('name slug currency taxPercent serviceChargePercent'),
      Category.find({ restaurant: table.restaurant }).sort({ sortOrder: 1, name: 1 }),
      MenuItem.find({ restaurant: table.restaurant, available: true })
        .sort({ name: 1 })
        .populate('category', 'name')
        .populate('recipe.ingredient', 'name unit'),
      Order.find({ restaurant: table.restaurant, table: table._id, billed: false, status: { $ne: 'cancelled' } })
        .sort({ createdAt: -1 }),
    ]);

    res.json({ restaurant, table, categories, items, orders });
  })
);

router.post(
  '/menu/:tableId/order',
  validate(
    z.object({
      body: z.object({
        notes: z.string().max(300).optional(),
        items: z
          .array(
            z.object({
              menuItemId: z.string().min(1),
              qty: z.number().int().min(1).max(30),
              notes: z.string().max(150).optional(),
            })
          )
          .min(1),
      }),
    })
  ),
  asyncHandler(async (req, res) => {
    const table = await Table.findById(req.params.tableId);
    if (!table) throw new AppError('Table not found', 404);

    const order = await orderService.createOrder({
      restaurantId: String(table.restaurant),
      tableId: String(table._id),
      items: req.body.items,
      notes: req.body.notes,
      source: 'qr',
    });

    res.status(201).json({ order });
  })
);

router.post(
  '/menu/:tableId/service-request',
  validate(
    z.object({
      body: z.object({
        type: z.enum(REQUEST_TYPES),
        notes: z.string().max(200).optional(),
      }),
    })
  ),
  asyncHandler(async (req, res) => {
    const table = await Table.findById(req.params.tableId);
    if (!table) throw new AppError('Table not found', 404);

    const request = await ServiceRequest.create({
      restaurant: table.restaurant,
      table: table._id,
      type: req.body.type,
      notes: req.body.notes ?? '',
      status: 'open',
    });

    const populated = await ServiceRequest.findById(request._id).populate('table', 'number label');
    emitToRestaurant(String(table.restaurant), 'service_request:created', populated);
    res.status(201).json({ request: populated });
  })
);

router.post(
  '/menu/:tableId/feedback',
  validate(
    z.object({
      body: z.object({
        foodRating: z.number().int().min(1).max(5),
        serviceRating: z.number().int().min(1).max(5),
        comment: z.string().max(500).optional(),
      }),
    })
  ),
  asyncHandler(async (req, res) => {
    const table = await Table.findById(req.params.tableId);
    if (!table) throw new AppError('Table not found', 404);

    const feedback = await Feedback.create({
      restaurant: table.restaurant,
      table: table._id,
      foodRating: req.body.foodRating,
      serviceRating: req.body.serviceRating,
      comment: req.body.comment ?? '',
    });

    emitToRestaurant(String(table.restaurant), 'feedback:created', feedback);
    res.status(201).json({ feedback });
  })
);

// Public reservation info & booking
router.get(
  '/reservations/:slug',
  asyncHandler(async (req, res) => {
    const restaurant = await Restaurant.findOne({ slug: String(req.params.slug).toLowerCase() }).select(
      'name slug currency'
    );
    if (!restaurant) throw new AppError('Restaurant not found', 404);
    res.json({ restaurant });
  })
);

router.post(
  '/reservations/:slug',
  validate(
    z.object({
      body: z.object({
        guestName: z.string().trim().min(2).max(80),
        phone: z.string().trim().min(6).max(25),
        partySize: z.number().int().min(1).max(20),
        dateTime: z.string().min(1),
        notes: z.string().max(300).optional(),
      }),
    })
  ),
  asyncHandler(async (req, res) => {
    const restaurant = await Restaurant.findOne({ slug: String(req.params.slug).toLowerCase() });
    if (!restaurant) throw new AppError('Restaurant not found', 404);

    const dt = new Date(req.body.dateTime);
    if (Number.isNaN(dt.getTime())) throw new AppError('Invalid date/time', 400);

    const reservation = await Reservation.create({
      restaurant: restaurant._id,
      guestName: req.body.guestName,
      phone: req.body.phone,
      partySize: req.body.partySize,
      dateTime: dt,
      notes: req.body.notes ?? '',
      status: 'pending',
    });

    emitToRestaurant(String(restaurant._id), 'reservation:created', reservation);
    res.status(201).json({ reservation });
  })
);

export default router;
