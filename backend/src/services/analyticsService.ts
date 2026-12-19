import mongoose from 'mongoose';
import { Bill } from '../models/Bill.js';
import { Feedback } from '../models/Feedback.js';
import { Ingredient } from '../models/Ingredient.js';
import { Order } from '../models/Order.js';
import { Reservation } from '../models/Reservation.js';
import { Table } from '../models/Table.js';

const startOfDay = (date = new Date()): Date => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const startOfMonth = (date = new Date()): Date => {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const getOwnerAnalytics = async (restaurantId: string) => {
  const rid = new mongoose.Types.ObjectId(restaurantId);
  const todayStart = startOfDay();
  const monthStart = startOfMonth();
  const fourteenDaysAgo = new Date(todayStart);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  const thirtyDaysAgo = new Date(todayStart);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);

  const [
    todayRevenueAgg,
    monthRevenueAgg,
    orderCountsAgg,
    revenueByDayAgg,
    topItemsAgg,
    busyHoursAgg,
    ratingsAgg,
    tables,
    lowStock,
    todayReservations,
  ] = await Promise.all([
    Bill.aggregate([
      { $match: { restaurant: rid, status: 'paid', paidAt: { $gte: todayStart } } },
      { $group: { _id: null, revenue: { $sum: '$total' }, bills: { $sum: 1 } } },
    ]),
    Bill.aggregate([
      { $match: { restaurant: rid, status: 'paid', paidAt: { $gte: monthStart } } },
      { $group: { _id: null, revenue: { $sum: '$total' }, bills: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { restaurant: rid, createdAt: { $gte: todayStart } } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          cancelled: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
          },
          active: {
            $sum: {
              $cond: [{ $in: ['$status', ['new', 'preparing', 'ready']] }, 1, 0],
            },
          },
        },
      },
    ]),
    Bill.aggregate([
      { $match: { restaurant: rid, status: 'paid', paidAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { restaurant: rid, status: { $ne: 'cancelled' }, createdAt: { $gte: thirtyDaysAgo } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.name',
          qty: { $sum: '$items.qty' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } },
        },
      },
      { $sort: { qty: -1 } },
      { $limit: 6 },
    ]),
    Order.aggregate([
      { $match: { restaurant: rid, status: { $ne: 'cancelled' }, createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $hour: '$createdAt' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Feedback.aggregate([
      { $match: { restaurant: rid } },
      {
        $group: {
          _id: null,
          avgFood: { $avg: '$foodRating' },
          avgService: { $avg: '$serviceRating' },
          count: { $sum: 1 },
        },
      },
    ]),
    Table.find({ restaurant: rid }).sort({ number: 1 }),
    Ingredient.find({
      restaurant: rid,
      $expr: { $lte: ['$stock', '$reorderLevel'] },
    }).sort({ stock: 1 }),
    Reservation.find({
      restaurant: rid,
      dateTime: {
        $gte: todayStart,
        $lt: new Date(todayStart.getTime() + 24 * 60 * 60 * 1000),
      },
    })
      .sort({ dateTime: 1 })
      .populate('table', 'number label'),
  ]);

  // Fill empty days so the 14-day revenue chart is continuous.
  const revMap = new Map(revenueByDayAgg.map((d) => [d._id as string, d]));
  const revenue14Days = Array.from({ length: 14 }, (_, idx) => {
    const day = new Date(fourteenDaysAgo);
    day.setDate(fourteenDaysAgo.getDate() + idx);
    const key = day.toISOString().slice(0, 10);
    const hit = revMap.get(key);
    return {
      date: key,
      label: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      revenue: hit ? Math.round((hit.revenue as number) * 100) / 100 : 0,
      orders: hit ? (hit.orders as number) : 0,
    };
  });

  // Fill peak dining hours (10 AM - 11 PM) so the busy-hours chart reads clearly.
  const hourMap = new Map(busyHoursAgg.map((h) => [h._id as number, h.orders as number]));
  const busyHours = Array.from({ length: 14 }, (_, idx) => {
    const hour = 10 + idx;
    const label = `${hour > 12 ? hour - 12 : hour}${hour >= 12 ? 'p' : 'a'}`;
    return { hour, label, orders: hourMap.get(hour) ?? 0 };
  });

  return {
    kpis: {
      todayRevenue: Math.round(((todayRevenueAgg[0]?.revenue as number) ?? 0) * 100) / 100,
      todayBills: (todayRevenueAgg[0]?.bills as number) ?? 0,
      monthRevenue: Math.round(((monthRevenueAgg[0]?.revenue as number) ?? 0) * 100) / 100,
      todayOrders: (orderCountsAgg[0]?.total as number) ?? 0,
      activeOrders: (orderCountsAgg[0]?.active as number) ?? 0,
      cancellations: (orderCountsAgg[0]?.cancelled as number) ?? 0,
      avgFoodRating: ratingsAgg[0] ? Math.round((ratingsAgg[0].avgFood as number) * 10) / 10 : 0,
      avgServiceRating: ratingsAgg[0] ? Math.round((ratingsAgg[0].avgService as number) * 10) / 10 : 0,
      feedbackCount: (ratingsAgg[0]?.count as number) ?? 0,
    },
    revenue14Days,
    topItems: topItemsAgg.map((i) => ({
      name: i._id as string,
      qty: i.qty as number,
      revenue: Math.round((i.revenue as number) * 100) / 100,
    })),
    busyHours,
    tables,
    lowStock,
    todayReservations,
  };
};
