/* routes/branches.js — branch directory + per-branch performance. */
const express = require("express");
const crypto = require("crypto");
const db = require("../db");
const { protect, requireActiveSub } = require("../auth");

const router = express.Router();
const uid = () => crypto.randomUUID();
router.use(protect);
router.use(requireActiveSub);

// GET /api/branches  -> branches with 30-day revenue/profit/sales count
router.get("/", (req, res) => {
  const d = db.read();
  const from = Date.now() - 30 * 86400000;
  const sales = d.sales.filter((s) => s.shopId === req.user.shopId && s.ts >= from);
  const rows = d.branches
    .filter((b) => b.shopId === req.user.shopId)
    .map((b) => {
      const bs = sales.filter((s) => (s.branchId || null) === b.id || (!s.branchId && b.name === "Asosiy filial"));
      return {
        ...b,
        revenue: bs.reduce((a, s) => a + s.total, 0),
        profit: bs.reduce((a, s) => a + s.profit, 0),
        count: bs.length,
      };
    });
  res.json(rows);
});

// POST /api/branches  { name, address }
router.post("/", (req, res) => {
  const name = String(req.body?.name || "").trim();
  if (!name) return res.status(400).json({ error: "Filial nomi majburiy" });
  const b = {
    id: uid(),
    shopId: req.user.shopId,
    name,
    address: String(req.body?.address || "").trim(),
    createdAt: Date.now(),
  };
  db.update((d) => d.branches.push(b));
  res.json({ ...b, revenue: 0, profit: 0, count: 0 });
});

// PUT /api/branches/:id
router.put("/:id", (req, res) => {
  const b = db.update((d) => {
    const x = d.branches.find((y) => y.id === req.params.id && y.shopId === req.user.shopId);
    if (!x) return null;
    if (req.body?.name !== undefined) x.name = String(req.body.name).trim();
    if (req.body?.address !== undefined) x.address = String(req.body.address).trim();
    return x;
  });
  if (!b) return res.status(404).json({ error: "Filial topilmadi" });
  res.json(b);
});

// DELETE /api/branches/:id
router.delete("/:id", (req, res) => {
  db.update((d) => {
    d.branches = d.branches.filter((y) => !(y.id === req.params.id && y.shopId === req.user.shopId));
  });
  res.json({ ok: true });
});

module.exports = router;
