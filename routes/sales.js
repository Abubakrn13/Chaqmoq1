/* ============================================================
   routes/sales.js — checkout + reporting, scoped to the shop.
   Supports credit sales (Nasiya) that create a tracked debt,
   optional branchId, plus today's list, stats and a dashboard
   summary. Stock is decremented atomically on checkout.
   ============================================================ */
const express = require("express");
const crypto = require("crypto");
const db = require("../db");
const { protect, requireActiveSub } = require("../auth");

const router = express.Router();
const uid = () => crypto.randomUUID();
router.use(protect);
router.use(requireActiveSub);

// POST /api/sales  { items:[{productId, qty}], pay, customerId?, paid?, branchId? }
router.post("/", (req, res) => {
  const { items, pay, customerId, paid, branchId } = req.body || {};
  if (!Array.isArray(items) || !items.length)
    return res.status(400).json({ error: "Savatcha bo'sh" });

  const result = db.update((d) => {
    const lines = [];
    for (const it of items) {
      const p = d.products.find((x) => x.id === it.productId && x.shopId === req.user.shopId);
      if (!p) return { error: "Mahsulot topilmadi" };
      const qty = Math.max(1, Math.floor(Number(it.qty) || 1));
      if (qty > p.stock) return { error: `"${p.name}" uchun qoldiq yetarli emas (${p.stock} dona)` };
      lines.push({ productId: p.id, name: p.name, price: p.price, cost: p.cost, qty });
    }
    for (const ln of lines) {
      d.products.find((x) => x.id === ln.productId).stock -= ln.qty;
    }
    const total = lines.reduce((a, l) => a + l.price * l.qty, 0);
    const profit = lines.reduce((a, l) => a + (l.price - l.cost) * l.qty, 0);
    const isCredit = pay === "Nasiya";
    const paidAmount = isCredit ? Math.max(0, Math.min(total, Number(paid) || 0)) : total;

    const sale = {
      id: uid(),
      shopId: req.user.shopId,
      branchId: branchId || null,
      customerId: customerId || null,
      ts: Date.now(),
      items: lines,
      total,
      profit,
      pay: pay || "Naqd",
      paid: paidAmount, // outstanding debt = total - paid
    };
    d.sales.push(sale);
    return { sale };
  });

  if (result.error) return res.status(400).json({ error: result.error });
  res.json(result.sale);
});

// GET /api/sales/today  -> today's sales (newest first), enriched with customer name
router.get("/today", (req, res) => {
  const data = db.read();
  const from = startOfToday();
  const rows = data.sales
    .filter((s) => s.shopId === req.user.shopId && s.ts >= from)
    .sort((a, b) => b.ts - a.ts)
    .map((s) => withCustomer(s, data));
  res.json(rows);
});

// GET /api/sales/stats?days=7  -> aggregates for the profit report
router.get("/stats", (req, res) => {
  const days = Math.max(1, Math.min(365, Number(req.query.days) || 7));
  const data = db.read();
  const mineSales = data.sales.filter((s) => s.shopId === req.user.shopId);
  const mineProducts = data.products.filter((p) => p.shopId === req.user.shopId);
  const from = days === 1 ? startOfToday() : Date.now() - days * 86400000;
  const sales = mineSales.filter((s) => s.ts >= from);

  const revenue = sales.reduce((a, s) => a + s.total, 0);
  const profit = sales.reduce((a, s) => a + s.profit, 0);
  const count = sales.length;
  const avg = count ? revenue / count : 0;

  res.json({
    revenue,
    profit,
    count,
    avg,
    daily: dailySeries(mineSales),
    top: topProducts(sales),
    pays: payBreakdown(sales),
    low: mineProducts
      .filter((p) => p.stock <= p.low)
      .sort((a, b) => a.stock - b.stock)
      .map((p) => ({ id: p.id, name: p.name, stock: p.stock, low: p.low })),
  });
});

// GET /api/sales/summary  -> everything the Dashboard needs, in one call
router.get("/summary", (req, res) => {
  const data = db.read();
  const shopId = req.user.shopId;
  const sales = data.sales.filter((s) => s.shopId === shopId);
  const products = data.products.filter((p) => p.shopId === shopId);
  const today = startOfToday();
  const monthFrom = Date.now() - 30 * 86400000;

  const todays = sales.filter((s) => s.ts >= today);
  const month = sales.filter((s) => s.ts >= monthFrom);

  const outstanding = sales.reduce((a, s) => a + Math.max(0, s.total - (s.paid ?? s.total)), 0);
  const returns = data.returns.filter((r) => r.shopId === shopId && r.ts >= monthFrom);
  const returnSum = returns.reduce((a, r) => a + r.amount, 0);

  res.json({
    today: {
      revenue: todays.reduce((a, s) => a + s.total, 0),
      profit: todays.reduce((a, s) => a + s.profit, 0),
      count: todays.length,
    },
    month: {
      revenue: month.reduce((a, s) => a + s.total, 0),
      profit: month.reduce((a, s) => a + s.profit, 0),
      count: month.length,
      returns: returnSum,
    },
    debtsOutstanding: outstanding,
    lowStock: products.filter((p) => p.stock <= p.low).length,
    customers: data.customers.filter((c) => c.shopId === shopId).length,
    daily: dailySeries(sales),
    top: topProducts(month),
    recent: sales
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 6)
      .map((s) => withCustomer(s, data)),
  });
});

/* ---------- helpers ---------- */
function withCustomer(s, data) {
  const c = s.customerId ? data.customers.find((x) => x.id === s.customerId) : null;
  return { ...s, customerName: c ? c.name : null, outstanding: Math.max(0, s.total - (s.paid ?? s.total)) };
}
function dailySeries(sales) {
  const out = [];
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(d.getDate() - i);
    const start = d.getTime();
    const end = start + 86400000;
    out.push({ ts: start, total: sales.filter((x) => x.ts >= start && x.ts < end).reduce((a, x) => a + x.total, 0) });
  }
  return out;
}
function topProducts(sales) {
  const map = {};
  sales.forEach((s) =>
    s.items.forEach((it) => {
      map[it.name] = map[it.name] || { qty: 0, sum: 0 };
      map[it.name].qty += it.qty;
      map[it.name].sum += it.price * it.qty;
    })
  );
  return Object.entries(map)
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 6);
}
function payBreakdown(sales) {
  const m = {};
  sales.forEach((s) => (m[s.pay] = (m[s.pay] || 0) + s.total));
  return Object.entries(m)
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total);
}
function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

module.exports = router;
