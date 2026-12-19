import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { ServiceRequest } from '../models/ServiceRequest.js';
import { emitToRestaurant } from '../sockets/io.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  authorize('owner', 'manager', 'waiter'),
  asyncHandler(async (req, res) => {
    const filter: Record<string, unknown> = { restaurant: req.user!.restaurantId };
    if (req.query.status === 'open') filter.status = 'open';
    const requests = await ServiceRequest.find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('table', 'number label');
    res.json({ requests });
  })
);

router.patch(
  '/:id/done',
  authorize('owner', 'manager', 'waiter'),
  asyncHandler(async (req, res) => {
    const request = await ServiceRequest.findOneAndUpdate(
      { _id: req.params.id, restaurant: req.user!.restaurantId },
      { status: 'done', resolvedBy: req.user!.userId },
      { new: true }
    ).populate('table', 'number label');
    if (!request) throw new AppError('Service request not found', 404);
    emitToRestaurant(req.user!.restaurantId, 'service_request:updated', request);
    res.json({ request });
  })
);

export default router;
