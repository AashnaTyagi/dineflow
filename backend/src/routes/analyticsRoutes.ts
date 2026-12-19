import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { getOwnerAnalytics } from '../services/analyticsService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);

router.get(
  '/overview',
  authorize('owner', 'manager'),
  asyncHandler(async (req, res) => {
    const data = await getOwnerAnalytics(req.user!.restaurantId);
    res.json(data);
  })
);

export default router;
