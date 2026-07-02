/* ============================================================
   routes/products.js — inventory, scoped to req.user.shopId.
   Includes /barcode/:code for instant scanner lookups.
   ============================================================ */
const express = require("express");
const crypto = require("crypto");
const db = require("../db");
const { protect, requireActiveSub } = require("../auth");

const router = express.Router();
const uid = () => crypto.randomUUID();

router.use(protect);
router.use(requireActiveSub);

// GET /api/products
router.get("/", (req, res) => {
  const data = db.read();
  res.json(data.products.filter((p) => p.shopId === req.user.shopId));
});

// GET /api/products/barcode/:code  -> single product (for the camera scanner)
router.get("/barcode/:code", (req, res) => {
  const data = db.read();
  const p = data.products.find(
    (x) => x.shopId === req.user.shopId && x.barcode === req.params.code
  );
  if (!p) return res.status(404).json({ error: "Bu shtrix-kod bo'yicha mahsulot topilmadi" });
  res.json(p);
});

// POST /api/products
router.post("/", (req, res) => {
  const p = sanitize(req.body);
  if (!p.name) return res.status(400).json({ error: "Mahsulot nomi majburiy" });
  p.id = uid();
  p.shopId = req.user.shopId;
  p.createdAt = Date.now();
  db.update((d) => d.products.push(p));
  res.json(p);
});

// PUT /api/products/:id
router.put("/:id", (req, res) => {
  const patch = sanitize(req.body);
  const result = db.update((d) => {
    const p = d.products.find((x) => x.id === req.params.id && x.shopId === req.user.shopId);
    if (!p) return null;
    Object.assign(p, patch);
    return p;
  });
  if (!result) return res.status(404).json({ error: "Mahsulot topilmadi" });
  res.json(result);
});

// DELETE /api/products/:id
router.delete("/:id", (req, res) => {
  const before = db.read().products.length;
  db.update((d) => {
    d.products = d.products.filter(
      (x) => !(x.id === req.params.id && x.shopId === req.user.shopId)
    );
  });
  res.json({ ok: db.read().products.length < before });
});

function sanitize(b = {}) {
  return {
    name: String(b.name || "").trim(),
    barcode: String(b.barcode || "").trim(),
    category: String(b.category || "Boshqa").trim(),
    price: Math.max(0, Number(b.price) || 0),
    cost: Math.max(0, Number(b.cost) || 0),
    stock: Math.max(0, Math.floor(Number(b.stock) || 0)),
    low: Math.max(0, Math.floor(Number(b.low) || 0)),
  };
}

module.exports = router;
