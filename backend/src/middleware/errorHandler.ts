import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof ZodError) {
    const message = err.issues.map((i) => `${i.path.slice(1).join('.') || 'field'}: ${i.message}`).join(', ');
    res.status(400).json({ error: message || 'Validation failed' });
    return;
  }

  if ((err as { code?: number }).code === 11000) {
    res.status(409).json({ error: 'A record with that unique value already exists' });
    return;
  }

  if (err.name === 'CastError') {
    res.status(400).json({ error: 'Invalid ID format' });
    return;
  }

  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
};
