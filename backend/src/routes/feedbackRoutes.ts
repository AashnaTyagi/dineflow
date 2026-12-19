import mongoose from 'mongoose';
import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { Feedback } from '../models/Feedback.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  authorize('owner', 'manager'),
  asyncHandler(async (req, res) => {
    const rid = new mongoose.Types.ObjectId(req.user!.restaurantId);
    const [summaryAgg, reviews] = await Promise.all([
      Feedback.aggregate([
        { $match: { restaurant: rid } },
        {
          $group: {
            _id: null,
            avgFood: { $avg: '$foodRating' },
            avgService: { $avg: '$serviceRating' },
            total: { $sum: 1 },
          },
        },
      ]),
      Feedback.find({ restaurant: rid })
        .sort({ createdAt: -1 })
        .limit(100)
        .populate('table', 'number label'),
    ]);

    res.json({
      summary: {
        avgFood: summaryAgg[0] ? Math.round((summaryAgg[0].avgFood as number) * 10) / 10 : 0,
        avgService: summaryAgg[0] ? Math.round((summaryAgg[0].avgService as number) * 10) / 10 : 0,
        total: (summaryAgg[0]?.total as number) ?? 0,
      },
      reviews,
    });
  })
);

export default router;
