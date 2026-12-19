import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  buildReportData,
  toCSV,
  toExcelBuffer,
  toPDFBuffer,
  type ReportType,
} from '../services/reportService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';

const router = Router();
router.use(authenticate, authorize('owner', 'manager'));

const validTypes: ReportType[] = ['sales', 'orders', 'inventory'];

router.get(
  '/:type',
  asyncHandler(async (req, res) => {
    const type = req.params.type as ReportType;
    if (!validTypes.includes(type)) throw new AppError('Invalid report type', 400);

    const format = String(req.query.format ?? 'json').toLowerCase();
    const from = req.query.from ? String(req.query.from) : undefined;
    const to = req.query.to ? String(req.query.to) : undefined;

    const table = await buildReportData(req.user!.restaurantId, type, from, to);

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="dineflow-${type}.csv"`);
      res.send(toCSV(table));
      return;
    }

    if (format === 'xlsx') {
      const buf = await toExcelBuffer(table);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="dineflow-${type}.xlsx"`);
      res.send(buf);
      return;
    }

    if (format === 'pdf') {
      const buf = await toPDFBuffer(table);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="dineflow-${type}.pdf"`);
      res.send(buf);
      return;
    }

    res.json(table);
  })
);

export default router;
