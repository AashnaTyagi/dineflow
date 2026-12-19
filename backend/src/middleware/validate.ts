import type { NextFunction, Request, Response } from 'express';
import type { AnyZodObject } from 'zod';

export const validate =
  (schema: AnyZodObject) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    req.body = parsed.data.body ?? req.body;
    next();
  };
