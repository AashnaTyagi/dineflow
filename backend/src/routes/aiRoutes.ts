import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { askAssistant } from '../services/aiService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate, authorize('owner', 'manager'));

router.get('/status', (_req, res) => {
  res.json({ configured: Boolean(env.anthropicApiKey) });
});

router.post(
  '/ask',
  validate(z.object({ body: z.object({ question: z.string().trim().min(2).max(500) }) })),
  asyncHandler(async (req, res) => {
    const result = await askAssistant(req.user!.restaurantId, req.body.question);
    res.json(result);
  })
);

export default router;
