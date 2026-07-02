/* routes/returns.js — product returns that restock inventory. */
const express = require("express");
const crypto = require("crypto");
const db = require("../db");
const { protect, requireActiveSub } = require("../auth");

const router = express.Router();
const uid = () => crypto.randomUUID();
router.use(protect);
router.use(requireActiveSub);

// GET /api/returns  -> recent returns (newest first)
router.get("/", (req, res) => {
  const d = db.read();
  res.json(
    d.returns.filter((r) => r.shopId === req.user.shopId).sort((a, b) => b.ts - a.ts)
  );
});

// POST /api/returns  { items:[{productId, qty}], reason }
router.post("/", (req, res) => {
  const { items, reason } = req.body || {};
  if (!Array.isArray(items) || !items.length)
    return res.status(400).json({ error: "Qaytariladigan mahsulot tanlanmadi" });

  const result = db.update((d) => {
    const lines = [];
    for (const it of items) {
      const p = d.products.find((x) => x.id === it.productId && x.shopId === req.user.shopId);
      if (!p) return { error: "Mahsulot topilmadi" };
      const qty = Math.max(1, Math.floor(Number(it.qty) || 1));
      lines.push({ productId: p.id, name: p.name, price: p.price, qty });
      p.stock += qty; // restock
    }
    const amount = lines.reduce((a, l) => a + l.price * l.qty, 0);
    const ret = {
      id: uid(),
      shopId: req.user.shopId,
      ts: Date.now(),
      items: lines,
      amount,
      reason: String(reason || "").trim(),
    };
    d.returns.push(ret);
    return { ret };
  });
  if (result.error) return res.status(400).json({ error: result.error });
  res.json(result.ret);
});

module.exports = router;
