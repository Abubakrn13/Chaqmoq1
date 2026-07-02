/* ============================================================
   routes/superadmin.js — platform owner view over all shops.
   Access is time-based: grant N active days per shop.
   ============================================================ */
const express = require("express");
const db = require("../db");
const { requireSuper, subActive } = require("../auth");
const { createShopAccount } = require("./auth");

const router = express.Router();
const DAY = 86400000;
router.use(requireSuper);

// POST /api/superadmin/shops  { shopName, name, phone, password, days, status }
router.post("/shops", async (req, res) => {
  const r = await createShopAccount(req.body || {});
  if (r.error) return res.status(r.code || 400).json({ error: r.error });
  res.json({ shop: r.shop, user: r.user });
});

// GET /api/superadmin/shops  -> every shop with owner + metrics
router.get("/shops", (req, res) => {
  const d = db.read();
  const rows = d.shops.map((s) => {
    const owner = d.users.find((u) => u.shopId === s.id && u.role === "owner");
    const sales = d.sales.filter((x) => x.shopId === s.id);
    return {
      id: s.id,
      name: s.name,
      createdAt: s.createdAt,
      subscription: s.subscription || { status: "active", activeUntil: null },
      owner: owner ? { name: owner.name, phone: owner.phone } : null,
      products: d.products.filter((p) => p.shopId === s.id).length,
      salesCount: sales.length,
      revenue: sales.reduce((a, x) => a + x.total, 0),
    };
  });
  const active = rows.filter((r) => subActive(r.subscription)).length;
  res.json({
    shops: rows.sort((a, b) => b.revenue - a.revenue),
    totals: {
      shops: rows.length,
      active,
      expired: rows.length - active,
      revenue: rows.reduce((a, r) => a + r.revenue, 0),
    },
  });
});

// POST /api/superadmin/shops/:id/subscription  { days, status }
// days -> extend access to now + days. status -> active | suspended.
router.post("/shops/:id/subscription", (req, res) => {
  const { days, status } = req.body || {};
  const shop = db.update((d) => {
    const s = d.shops.find((x) => x.id === req.params.id);
    if (!s) return null;
    s.subscription = s.subscription || {};
    if (status) s.subscription.status = status;
    if (days !== undefined && days !== null && days !== "") {
      const n = Math.max(0, Math.floor(Number(days) || 0));
      s.subscription.startedAt = Date.now();
      s.subscription.activeUntil = Date.now() + n * DAY;
      if (!status) s.subscription.status = "active";
    }
    return s;
  });
  if (!shop) return res.status(404).json({ error: "Do'kon topilmadi" });
  res.json(shop);
});

module.exports = router;
