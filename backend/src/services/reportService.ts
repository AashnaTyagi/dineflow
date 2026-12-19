import ExcelJS from 'exceljs';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import { Bill } from '../models/Bill.js';
import { Ingredient } from '../models/Ingredient.js';
import { Order } from '../models/Order.js';

export type ReportType = 'sales' | 'orders' | 'inventory';

export interface ReportTable {
  title: string;
  headers: string[];
  rows: (string | number)[][];
}

const parseRange = (from?: string, to?: string) => {
  const end = to ? new Date(to) : new Date();
  end.setHours(23, 59, 59, 999);
  const start = from ? new Date(from) : new Date(end.getTime() - 13 * 24 * 60 * 60 * 1000);
  start.setHours(0, 0, 0, 0);
  return { start, end };
};

export const buildReportData = async (
  restaurantId: string,
  type: ReportType,
  from?: string,
  to?: string
): Promise<ReportTable> => {
  const rid = new mongoose.Types.ObjectId(restaurantId);
  const { start, end } = parseRange(from, to);

  if (type === 'sales') {
    const agg = await Bill.aggregate([
      { $match: { restaurant: rid, status: 'paid', paidAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt' } },
          bills: { $sum: 1 },
          subtotal: { $sum: '$subtotal' },
          tax: { $sum: '$taxAmount' },
          serviceCharge: { $sum: '$serviceChargeAmount' },
          total: { $sum: '$total' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return {
      title: `Sales Report (${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)})`,
      headers: ['Date', 'Bills', 'Subtotal', 'Tax', 'Service Charge', 'Total'],
      rows: agg.map((r) => [
        String(r._id),
        Number(r.bills),
        Number((r.subtotal as number).toFixed(2)),
        Number((r.tax as number).toFixed(2)),
        Number((r.serviceCharge as number).toFixed(2)),
        Number((r.total as number).toFixed(2)),
      ]),
    };
  }

  if (type === 'orders') {
    const orders = await Order.find({
      restaurant: rid,
      createdAt: { $gte: start, $lte: end },
    })
      .sort({ createdAt: -1 })
      .populate('table', 'label');

    return {
      title: `Orders Report (${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)})`,
      headers: ['Order #', 'Date', 'Table', 'Source', 'Items', 'Status', 'Total'],
      rows: orders.map((o) => [
        o.orderNumber,
        new Date(o.createdAt).toLocaleString('en-US'),
        (o.table as unknown as { label?: string } | null)?.label ?? '-',
        o.source.toUpperCase(),
        o.items.reduce((sum, i) => sum + i.qty, 0),
        o.status.toUpperCase(),
        Number(o.totalAmount.toFixed(2)),
      ]),
    };
  }

  const ingredients = await Ingredient.find({ restaurant: rid }).sort({ name: 1 });
  return {
    title: `Inventory Snapshot (${new Date().toISOString().slice(0, 10)})`,
    headers: ['Ingredient', 'Unit', 'Current Stock', 'Reorder Level', 'Status'],
    rows: ingredients.map((ing) => [
      ing.name,
      ing.unit,
      Number(ing.stock.toFixed(2)),
      ing.reorderLevel,
      ing.stock <= ing.reorderLevel ? 'LOW STOCK' : 'OK',
    ]),
  };
};

export const toCSV = (table: ReportTable): string => {
  const escape = (val: string | number) => {
    const s = String(val);
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  return [
    table.headers.map(escape).join(','),
    ...table.rows.map((r) => r.map(escape).join(',')),
  ].join('\n');
};

export const toExcelBuffer = async (table: ReportTable): Promise<Buffer> => {
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet('Report');

  sheet.addRow([table.title]);
  sheet.mergeCells(1, 1, 1, table.headers.length);
  sheet.getRow(1).font = { bold: true, size: 14 };
  sheet.addRow([]);

  const headerRow = sheet.addRow(table.headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
  });

  table.rows.forEach((r) => sheet.addRow(r));
  sheet.columns.forEach((col) => {
    col.width = 18;
  });

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
};

export const toPDFBuffer = (table: ReportTable): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk) => chunks.push(chunk as Buffer));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(18).fillColor('#064E3B').text('DineFlow', { continued: true });
    doc.fontSize(14).fillColor('#57534E').text(`  |  ${table.title}`);
    doc.moveDown(1);

    const colWidth = (doc.page.width - 80) / Math.max(table.headers.length, 1);
    const drawRow = (values: (string | number)[], y: number, isHeader = false) => {
      if (isHeader) {
        doc.rect(40, y - 4, doc.page.width - 80, 22).fill('#047857');
      }
      doc.fontSize(9).fillColor(isHeader ? '#FFFFFF' : '#18181B');
      values.forEach((val, idx) => {
        doc.text(String(val), 46 + idx * colWidth, y + 2, {
          width: colWidth - 10,
          ellipsis: true,
        });
      });
    };

    let y = doc.y;
    drawRow(table.headers, y, true);
    y += 24;

    table.rows.forEach((row) => {
      if (y > doc.page.height - 50) {
        doc.addPage();
        y = 40;
        drawRow(table.headers, y, true);
        y += 24;
      }
      drawRow(row, y);
      doc.moveTo(40, y + 18).lineTo(doc.page.width - 40, y + 18).strokeColor('#E7E5E4').stroke();
      y += 22;
    });

    if (table.rows.length === 0) {
      doc.fontSize(11).fillColor('#78716C').text('No records found for this period.', 46, y + 10);
    }

    doc.end();
  });
