/* routes/customers.js — customer directory with live debt totals. */
const express = require("express");
const crypto = require("crypto");
const db = require("../db");
const { protect, requireActiveSub } = require("../auth");

const router = express.Router();
const uid = () => crypto.randomUUID();
router.use(protect);
router.use(requireActiveSub);

function debtOf(customerId, sales) {
  return sales
    .filter((s) => s.customerId === customerId)
    .reduce((a, s) => a + Math.max(0, s.total - (s.paid ?? s.total)), 0);
}

// GET /api/customers
router.get("/", (req, res) => {
  const d = db.read();
  const sales = d.sales.filter((s) => s.shopId === req.user.shopId);
  const rows = d.customers
    .filter((c) => c.shopId === req.user.shopId)
    .map((c) => ({ ...c, debt: debtOf(c.id, sales) }))
    .sort((a, b) => b.debt - a.debt || a.name.localeCompare(b.name));
  res.json(rows);
});

// POST /api/customers  { name, phone, note }
router.post("/", (req, res) => {
  const name = String(req.body?.name || "").trim();
  if (!name) return res.status(400).json({ error: "Mijoz ismi majburiy" });
  const c = {
    id: uid(),
    shopId: req.user.shopId,
    name,
    phone: String(req.body?.phone || "").trim(),
    note: String(req.body?.note || "").trim(),
    createdAt: Date.now(),
  };
  db.update((x) => x.customers.push(c));
  res.json({ ...c, debt: 0 });
});

// PUT /api/customers/:id
router.put("/:id", (req, res) => {
  const c = db.update((d) => {
    const cust = d.customers.find((x) => x.id === req.params.id && x.shopId === req.user.shopId);
    if (!cust) return null;
    ["name", "phone", "note"].forEach((k) => {
      if (req.body?.[k] !== undefined) cust[k] = String(req.body[k]).trim();
    });
    return cust;
  });
  if (!c) return res.status(404).json({ error: "Mijoz topilmadi" });
  res.json(c);
});

// DELETE /api/customers/:id
router.delete("/:id", (req, res) => {
  db.update((d) => {
    d.customers = d.customers.filter((x) => !(x.id === req.params.id && x.shopId === req.user.shopId));
  });
  res.json({ ok: true });
});

module.exports = router;
