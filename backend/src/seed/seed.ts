import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Bill } from '../models/Bill.js';
import { Category } from '../models/Category.js';
import { Feedback } from '../models/Feedback.js';
import { Ingredient } from '../models/Ingredient.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { Reservation } from '../models/Reservation.js';
import { Restaurant } from '../models/Restaurant.js';
import { ServiceRequest } from '../models/ServiceRequest.js';
import { Table } from '../models/Table.js';
import { User, type UserRole } from '../models/User.js';

const DEMO_USERS: { name: string; email: string; role: UserRole }[] = [
  { name: 'Aarav Mehta', email: 'owner@dineflow.demo', role: 'owner' },
  { name: 'Priya Nair', email: 'manager@dineflow.demo', role: 'manager' },
  { name: 'Kabir Sharma', email: 'waiter@dineflow.demo', role: 'waiter' },
  { name: 'Rohan Verma', email: 'chef@dineflow.demo', role: 'chef' },
  { name: 'Neha Patel', email: 'cashier@dineflow.demo', role: 'cashier' },
];

const seed = async (): Promise<void> => {
  await connectDB();

  const restaurant = await Restaurant.findOneAndUpdate(
    { slug: 'dineflow-demo-bistro' },
    {
      name: 'DineFlow Demo Bistro',
      slug: 'dineflow-demo-bistro',
      taxPercent: 5,
      serviceChargePercent: 5,
      currency: 'INR',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const rid = restaurant._id;
  const passwordHash = await bcrypt.hash('password123', 10);

  for (const demoUser of DEMO_USERS) {
    await User.findOneAndUpdate(
      { email: demoUser.email },
      { restaurant: rid, name: demoUser.name, email: demoUser.email, password: passwordHash, role: demoUser.role },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  // Drop legacy single-order unique index if present from an older schema.
  await Bill.collection.dropIndex('order_1').catch(() => {});

  // Clear demo restaurant operational collections so re-seeding stays idempotent.
  await Promise.all([
    Table.deleteMany({ restaurant: rid }),
    Category.deleteMany({ restaurant: rid }),
    Ingredient.deleteMany({ restaurant: rid }),
    MenuItem.deleteMany({ restaurant: rid }),
    Order.deleteMany({ restaurant: rid }),
    Bill.deleteMany({ restaurant: rid }),
    Reservation.deleteMany({ restaurant: rid }),
    ServiceRequest.deleteMany({ restaurant: rid }),
    Feedback.deleteMany({ restaurant: rid }),
  ]);

  const tables = await Table.insertMany(
    Array.from({ length: 10 }, (_, idx) => {
      const number = idx + 1;
      return {
        restaurant: rid,
        number,
        label: `Table ${String(number).padStart(2, '0')}`,
        seats: number <= 4 ? 2 : number <= 8 ? 4 : 6,
        status: number === 2 ? 'occupied' : number === 6 ? 'reserved' : 'vacant',
      };
    })
  );

  const categories = await Category.insertMany([
    { restaurant: rid, name: 'Starters', sortOrder: 1 },
    { restaurant: rid, name: 'Mains', sortOrder: 2 },
    { restaurant: rid, name: 'Breads & Rice', sortOrder: 3 },
    { restaurant: rid, name: 'Beverages', sortOrder: 4 },
  ]);
  const catMap = Object.fromEntries(categories.map((c) => [c.name, c._id]));

  const ingredients = await Ingredient.insertMany([
    { restaurant: rid, name: 'Chicken Breast', unit: 'kg', stock: 12, reorderLevel: 4 },
    { restaurant: rid, name: 'Butter', unit: 'kg', stock: 1.5, reorderLevel: 2 }, // low stock
    { restaurant: rid, name: 'Tomato Puree', unit: 'L', stock: 8, reorderLevel: 3 },
    { restaurant: rid, name: 'Paneer', unit: 'kg', stock: 6, reorderLevel: 2 },
    { restaurant: rid, name: 'Fresh Cream', unit: 'L', stock: 0.8, reorderLevel: 1.5 }, // low stock
    { restaurant: rid, name: 'Basmati Rice', unit: 'kg', stock: 22, reorderLevel: 5 },
    { restaurant: rid, name: 'Flour', unit: 'kg', stock: 18, reorderLevel: 5 },
    { restaurant: rid, name: 'Garlic', unit: 'kg', stock: 4, reorderLevel: 1 },
    { restaurant: rid, name: 'Mixed Veggies', unit: 'kg', stock: 9, reorderLevel: 3 },
    { restaurant: rid, name: 'Lime & Mint', unit: 'bunch', stock: 14, reorderLevel: 5 },
  ]);
  const ingMap = Object.fromEntries(ingredients.map((i) => [i.name, i._id]));

  const menuItems = await MenuItem.insertMany([
    {
      restaurant: rid,
      category: catMap.Starters,
      name: 'Crispy Paneer Tikka',
      description: 'Char-grilled cottage cheese marinated in smoked yogurt and spices.',
      preparationSteps: 'Fresh paneer cubes are marinated in spiced hung yogurt and cultured butter, skewered, and char-grilled in a hot tandoor until smoky and lightly crisp at the edges.',
      price: 290,
      isVeg: true,
      recipe: [{ ingredient: ingMap.Paneer, qty: 0.2 }, { ingredient: ingMap.Butter, qty: 0.03 }],
    },
    {
      restaurant: rid,
      category: catMap.Starters,
      name: 'Herb Garlic Mushrooms',
      description: 'Pan-tossed button mushrooms glazed with roasted garlic butter.',
      preparationSteps: 'Fresh mushrooms are seared on high heat until golden, then tossed with minced garlic, fresh herbs, and a pinch of cracked black pepper.',
      price: 260,
      isVeg: true,
      recipe: [{ ingredient: ingMap['Mixed Veggies'], qty: 0.2 }, { ingredient: ingMap.Garlic, qty: 0.04 }],
    },
    {
      restaurant: rid,
      category: catMap.Starters,
      name: 'Smoky Chicken Skewers',
      description: 'Flame-roasted skewers served with cool herb chutney.',
      preparationSteps: 'Tender chicken breast pieces are marinated overnight with aromatic spices, skewered, and flame-roasted until juicy with a light char.',
      price: 340,
      isVeg: false,
      recipe: [{ ingredient: ingMap['Chicken Breast'], qty: 0.22 }],
    },
    {
      restaurant: rid,
      category: catMap.Mains,
      name: 'Butter Chicken',
      description: 'Slow-simmered tomato makhani gravy finished with cultured butter and cream.',
      preparationSteps: 'Marinated chicken breast is roasted first for smoky depth, then gently simmered in velvety tomato puree, melted butter, and fresh cream until rich and silky.',
      price: 460,
      isVeg: false,
      recipe: [
        { ingredient: ingMap['Chicken Breast'], qty: 0.25 },
        { ingredient: ingMap.Butter, qty: 0.05 },
        { ingredient: ingMap['Tomato Puree'], qty: 0.15 },
        { ingredient: ingMap['Fresh Cream'], qty: 0.05 },
      ],
    },
    {
      restaurant: rid,
      category: catMap.Mains,
      name: 'Creamy Garlic Pasta',
      description: 'Al dente penne tossed in a silky roasted garlic cream sauce with garden veggies.',
      preparationSteps: 'Pasta is boiled al dente in salted water. Garlic is gently sautéed in butter, finished with fresh cream and tossed with crisp mixed vegetables and herbs before serving hot.',
      price: 380,
      isVeg: true,
      recipe: [
        { ingredient: ingMap.Flour, qty: 0.15 },
        { ingredient: ingMap['Fresh Cream'], qty: 0.08 },
        { ingredient: ingMap.Garlic, qty: 0.03 },
        { ingredient: ingMap.Butter, qty: 0.03 },
        { ingredient: ingMap['Mixed Veggies'], qty: 0.12 },
      ],
    },
    {
      restaurant: rid,
      category: catMap.Mains,
      name: 'Paneer Lababdar',
      description: 'Velvety tomato-cashew reduction with soft seared paneer cubes.',
      preparationSteps: 'Soft paneer cubes are lightly seared and folded into a slow-cooked tomato puree sauce enriched with fresh cream and subtle whole spices.',
      price: 410,
      isVeg: true,
      recipe: [
        { ingredient: ingMap.Paneer, qty: 0.22 },
        { ingredient: ingMap['Tomato Puree'], qty: 0.14 },
        { ingredient: ingMap['Fresh Cream'], qty: 0.04 },
      ],
    },
    {
      restaurant: rid,
      category: catMap.Mains,
      name: 'Garden Harvest Curry',
      description: 'Seasonal vegetables braised in aromatic whole-spice emulsion.',
      preparationSteps: 'Fresh seasonal vegetables are lightly sautéed and slowly braised in a spiced tomato puree base until tender and fragrant.',
      price: 350,
      isVeg: true,
      recipe: [{ ingredient: ingMap['Mixed Veggies'], qty: 0.3 }, { ingredient: ingMap['Tomato Puree'], qty: 0.1 }],
    },
    {
      restaurant: rid,
      category: catMap['Breads & Rice'],
      name: 'Garlic Butter Naan',
      description: 'Tandoor-baked leavened flatbread brushed with garlic butter.',
      preparationSteps: 'Hand-stretched flour dough is slapped onto the walls of a blazing clay tandoor, baked until puffed and blistered, then brushed with warm garlic butter.',
      price: 85,
      isVeg: true,
      recipe: [{ ingredient: ingMap.Flour, qty: 0.12 }, { ingredient: ingMap.Garlic, qty: 0.01 }],
    },
    {
      restaurant: rid,
      category: catMap['Breads & Rice'],
      name: 'Saffron Basmati Pulao',
      description: 'Fragrant long-grain rice steamed with saffron and whole cardamom.',
      preparationSteps: 'Aged basmati rice is gently toasted in butter with whole spices, then steamed slowly so every grain stays fluffy and aromatic.',
      price: 210,
      isVeg: true,
      recipe: [{ ingredient: ingMap['Basmati Rice'], qty: 0.18 }, { ingredient: ingMap.Butter, qty: 0.02 }],
    },
    {
      restaurant: rid,
      category: catMap.Beverages,
      name: 'Fresh Mint Cooler',
      description: 'Sparkling lime, crushed mint leaves, and sea salt.',
      preparationSteps: 'Fresh mint leaves are gently muddled with bright lime juice and a pinch of sea salt, topped with chilled sparkling water and ice.',
      price: 150,
      isVeg: true,
      recipe: [{ ingredient: ingMap['Lime & Mint'], qty: 0.5 }],
    },
    {
      restaurant: rid,
      category: catMap.Beverages,
      name: 'Cold Brew Tonic',
      description: '18-hour single-origin cold brew layered over chilled citrus tonic.',
      preparationSteps: 'Coarsely ground coffee is steeped cold for 18 hours for low acidity, then slowly poured over crystal ice and crisp chilled tonic water.',
      price: 190,
      isVeg: true,
      recipe: [],
    },
  ]);

  // Historical paid orders & bills over the past 14 days for live charts.
  const now = new Date();
  let orderSeq = 1001;
  let billSeq = 5001;
  for (let daysAgo = 13; daysAgo >= 0; daysAgo--) {
    const ordersToday = daysAgo === 0 ? 3 : 2 + (daysAgo % 3);
    for (let j = 0; j < ordersToday; j++) {
      const createdAt = new Date(now);
      createdAt.setDate(now.getDate() - daysAgo);
      const hour = [12, 13, 19, 20, 21][(daysAgo + j) % 5];
      createdAt.setHours(hour, 15 + j * 10, 0, 0);

      const pick1 = menuItems[(daysAgo + j) % menuItems.length];
      const pick2 = menuItems[(daysAgo + j + 3) % menuItems.length];
      const lineItems = [
        { menuItem: pick1._id, name: pick1.name, price: pick1.price, qty: 1 + (j % 2), status: 'served' as const },
        { menuItem: pick2._id, name: pick2.name, price: pick2.price, qty: 1, status: 'served' as const },
      ];
      const subtotal = lineItems.reduce((s, i) => s + i.price * i.qty, 0);
      const taxAmount = Math.round(subtotal * 0.05 * 100) / 100;
      const serviceChargeAmount = Math.round(subtotal * 0.05 * 100) / 100;
      const total = Math.round((subtotal + taxAmount + serviceChargeAmount) * 100) / 100;
      const table = tables[(daysAgo + j) % tables.length];

      const order = await Order.create({
        restaurant: rid,
        table: table._id,
        orderNumber: `DF-${orderSeq++}`,
        source: j % 2 === 0 ? 'staff' : 'qr',
        status: 'served',
        items: lineItems,
        totalAmount: subtotal,
        billed: true,
        createdAt,
        updatedAt: createdAt,
      });

      await Bill.create({
        restaurant: rid,
        table: table._id,
        orders: [order._id],
        billNumber: `BILL-${billSeq++}`,
        items: lineItems.map((l) => ({ name: l.name, price: l.price, qty: l.qty, total: l.price * l.qty })),
        subtotal,
        taxPercent: 5,
        taxAmount,
        serviceChargePercent: 5,
        serviceChargeAmount,
        total,
        paymentMethod: (['upi', 'card', 'cash'] as const)[j % 3],
        status: 'paid',
        paidAt: createdAt,
        createdAt,
        updatedAt: createdAt,
      });
    }
  }

  // One live active order on Table 02 + one open service request
  const table2 = tables[1];
  const butterChicken = menuItems.find((m) => m.name === 'Butter Chicken')!;
  const garlicNaan = menuItems.find((m) => m.name === 'Garlic Butter Naan')!;
  await Order.create({
    restaurant: rid,
    table: table2._id,
    orderNumber: `DF-${orderSeq++}`,
    source: 'staff',
    status: 'preparing',
    items: [
      { menuItem: butterChicken._id, name: butterChicken.name, price: butterChicken.price, qty: 2, status: 'preparing', startedAt: new Date(Date.now() - 8 * 60 * 1000) },
      { menuItem: garlicNaan._id, name: garlicNaan.name, price: garlicNaan.price, qty: 3, status: 'new' },
    ],
    totalAmount: butterChicken.price * 2 + garlicNaan.price * 3,
    billed: false,
  });

  await ServiceRequest.create({
    restaurant: rid,
    table: table2._id,
    type: 'water',
    status: 'open',
    notes: 'Chilled sparkling water',
  });

  // 3 upcoming reservations
  const todayEvening = new Date();
  todayEvening.setHours(19, 30, 0, 0);
  await Reservation.insertMany([
    { restaurant: rid, guestName: 'Meera Kapoor', phone: '+91 98765 43210', partySize: 4, dateTime: todayEvening, status: 'confirmed', table: tables[5]._id, notes: 'Window seat if available' },
    { restaurant: rid, guestName: 'Vikram Rao', phone: '+91 98111 22334', partySize: 2, dateTime: new Date(todayEvening.getTime() + 60 * 60 * 1000), status: 'pending', notes: 'Anniversary dinner' },
    { restaurant: rid, guestName: 'Ananya Sen', phone: '+91 97654 11223', partySize: 6, dateTime: new Date(todayEvening.getTime() + 2 * 60 * 60 * 1000), status: 'confirmed', notes: '' },
  ]);

  // Sample feedback
  await Feedback.insertMany([
    { restaurant: rid, table: tables[0]._id, foodRating: 5, serviceRating: 5, comment: 'Butter Chicken was silky and arrived piping hot.' },
    { restaurant: rid, table: tables[2]._id, foodRating: 5, serviceRating: 4, comment: 'Loved the QR ordering flow—super smooth and fast.' },
    { restaurant: rid, table: tables[3]._id, foodRating: 4, serviceRating: 5, comment: 'Great ambience and attentive floor team.' },
    { restaurant: rid, table: tables[4]._id, foodRating: 5, serviceRating: 5, comment: 'Crispy Paneer Tikka and Mint Cooler were spot on.' },
  ]);

  console.log('Seed complete:');
  console.log(`  Restaurant: ${restaurant.name} (slug: ${restaurant.slug})`);
  console.log(`  Users: ${DEMO_USERS.length} (password: password123)`);
  console.log(`  Tables: ${tables.length}, Menu Items: ${menuItems.length}, Ingredients: ${ingredients.length}`);
  console.log(`  Live QR example: /menu/${table2._id}`);
  console.log(`  Public reservations: /reserve/${restaurant.slug}`);

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
