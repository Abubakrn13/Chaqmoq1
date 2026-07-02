/* ============================================================
   routes/ai.js — built-in business analyst (no external API).
   Analyzes the shop's own data with heuristics and answers in
   Uzbek. Available to any shop with active access.
   ============================================================ */
const express = require("express");
const db = require("../db");
const { protect, requireActiveSub } = require("../auth");

const router = express.Router();
router.use(protect);
router.use(requireActiveSub);

const DAY = 86400000;
const money = (n) =>
  Math.round(n || 0).toLocaleString("ru-RU").replace(/\u00a0/g, " ").replace(/,/g, " ");
const sum = (arr, k) => arr.reduce((a, x) => a + (x[k] || 0), 0);

function snapshot(shopId) {
  const d = db.read();
  const sales = d.sales.filter((s) => s.shopId === shopId);
  const products = d.products.filter((p) => p.shopId === shopId);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const t0 = today.getTime();
  const m0 = Date.now() - 30 * DAY;
  const todays = sales.filter((s) => s.ts >= t0);
  const month = sales.filter((s) => s.ts >= m0);

  const topMap = {};
  month.forEach((s) => s.items.forEach((it) => {
    topMap[it.name] = topMap[it.name] || { qty: 0, sum: 0, profit: 0 };
    topMap[it.name].qty += it.qty;
    topMap[it.name].sum += it.price * it.qty;
    topMap[it.name].profit += (it.price - (it.cost || 0)) * it.qty;
  }));
  const top = Object.entries(topMap).map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.sum - a.sum);

  const payMap = {};
  month.forEach((s) => (payMap[s.pay] = (payMap[s.pay] || 0) + s.total));

  return {
    today: { revenue: sum(todays, "total"), profit: sum(todays, "profit"), count: todays.length },
    month: { revenue: sum(month, "total"), profit: sum(month, "profit"), count: month.length },
    debt: sales.reduce((a, s) => a + Math.max(0, s.total - (s.paid ?? s.total)), 0),
    customers: d.customers.filter((c) => c.shopId === shopId).length,
    lowStock: products.filter((p) => p.stock <= p.low).map((p) => ({ nom: p.name, qoldiq: p.stock })),
    top,
    pays: Object.entries(payMap).map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total),
    productCount: products.length,
    hasData: sales.length > 0 || products.length > 0,
  };
}

function analyze(snap, question) {
  const q = (question || "").toLowerCase();
  const has = (...ws) => ws.some((w) => q.includes(w));
  const L = [];
  const m = snap.month, t = snap.today;
  const margin = m.revenue ? Math.round((m.profit / m.revenue) * 100) : 0;

  if (!snap.hasData) {
    return "Hozircha ma'lumot yo'q. Avval mahsulot qo'shing va bir nechta sotuv qiling — shundan keyin men foyda, qoldiq va qarzlar bo'yicha aniq tahlil beraman.";
  }

  // Debts
  if (has("qarz", "nasiya", "qarzdor", "olib berish")) {
    if (snap.debt > 0) {
      L.push(`Umumiy ochiq qarz: ${money(snap.debt)} so'm.`);
      L.push("Maslahat: eng katta qarzdorlardan boshlab yig'ishni rejalashtiring, nasiyaga muddat va limit belgilang.");
    } else L.push("Ochiq qarzlar yo'q — barcha nasiyalar to'langan. 👍");
    return L.join("\n");
  }

  // Low stock
  if (has("qoldiq", "kam", "ombor", "tugab", "buyurtma", "zaxira")) {
    if (snap.lowStock.length) {
      L.push(`Kam qolgan mahsulotlar (${snap.lowStock.length} ta):`);
      snap.lowStock.slice(0, 8).forEach((p) => L.push(`• ${p.nom} — ${p.qoldiq} dona`));
      L.push("Maslahat: bularni tez orada buyurtma qiling, aks holda sotuv to'xtaydi.");
    } else L.push("Barcha mahsulotlar yetarli — kam qoldiq yo'q.");
    return L.join("\n");
  }

  // Profit / margin
  if (has("foyda", "margin", "marja", "daromad", "oshir")) {
    L.push(`So'nggi 30 kun: tushum ${money(m.revenue)} so'm, sof foyda ${money(m.profit)} so'm (marja ${margin}%).`);
    const bestProfit = [...snap.top].sort((a, b) => b.profit - a.profit)[0];
    if (bestProfit) L.push(`Eng ko'p foyda keltirgan: ${bestProfit.name} (${money(bestProfit.profit)} so'm).`);
    L.push(margin < 15
      ? `Marja pastroq (${margin}%). Past marjali tovarlarga narxni biroz oshiring yoki yetkazib beruvchi narxini qayta ko'rib chiqing.`
      : `Marja yaxshi (${margin}%). Yuqori marjali mahsulotlarni ko'proq targ'ib qiling.`);
    return L.join("\n");
  }

  // Top / best sellers
  if (has("sotildi", "sotil", "top", "mashhur", "ko'p", "yaxshi", "mahsulot")) {
    if (snap.top.length) {
      L.push("So'nggi 30 kun eng ko'p sotilgan (tushum bo'yicha):");
      snap.top.slice(0, 6).forEach((p, i) => L.push(`${i + 1}. ${p.name} — ${p.qty} dona, ${money(p.sum)} so'm`));
      L.push("Maslahat: yuqoridagilarni doim zaxirada saqlang — asosiy daromad manbai shular.");
    } else L.push("Bu davrda sotuv ma'lumoti yo'q.");
    return L.join("\n");
  }

  // Customers
  if (has("mijoz", "xaridor")) {
    L.push(`Mijozlar soni: ${snap.customers} ta. Umumiy ochiq qarz: ${money(snap.debt)} so'm.`);
    L.push("Maslahat: doimiy mijozlar uchun chegirma yoki bonus tizimi joriy qiling.");
    return L.join("\n");
  }

  // Default: full overview + recommendations
  L.push("📊 Do'kon holati:");
  L.push(`• Bugun: tushum ${money(t.revenue)} so'm, foyda ${money(t.profit)} so'm, ${t.count} ta sotuv.`);
  L.push(`• 30 kun: tushum ${money(m.revenue)} so'm, foyda ${money(m.profit)} so'm (marja ${margin}%).`);
  if (snap.debt > 0) L.push(`• Ochiq qarz: ${money(snap.debt)} so'm.`);
  if (snap.lowStock.length) L.push(`• Kam qoldiq: ${snap.lowStock.length} ta mahsulot buyurtma kutmoqda.`);
  if (snap.top[0]) L.push(`• Eng ko'p sotilgan: ${snap.top[0].name}.`);
  L.push("");
  L.push("Tavsiyalar:");
  const recs = [];
  if (snap.lowStock.length) recs.push(`Kam qolgan ${snap.lowStock.length} ta mahsulotni buyurtma qiling.`);
  if (snap.debt > 0) recs.push(`${money(snap.debt)} so'm qarzni yig'ishni rejalashtiring.`);
  if (margin < 15 && m.revenue) recs.push(`Marja past (${margin}%) — narx siyosatini qayta ko'ring.`);
  if (snap.top[0]) recs.push(`"${snap.top[0].name}" kabi top mahsulotlarni ko'proq zaxiralang.`);
  if (!recs.length) recs.push("Ko'rsatkichlar barqaror. Top mahsulotlarni targ'ib qilib sotuvni oshiring.");
  recs.forEach((r) => L.push(`• ${r}`));
  return L.join("\n");
}

// POST /api/ai/chat  { messages:[{role, content}] }
router.post("/chat", (req, res) => {
  const raw = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const lastUser = [...raw].reverse().find((m) => m && m.role === "user" && typeof m.content === "string");
  const question = lastUser ? lastUser.content.slice(0, 500) : "";
  const snap = snapshot(req.user.shopId);
  res.json({ reply: analyze(snap, question) });
});

module.exports = router;
