/* ============================================================
   auth.js — JWT helpers + middleware.
   protect()          : any logged-in user (scoped by shopId)
   requireSuper()     : platform superadmin only
   requireActiveSub() : owner's shop must have an active subscription
   ============================================================ */
const jwt = require("jsonwebtoken");
const db = require("./db");

const SECRET = process.env.JWT_SECRET || "chaqmoq-dev-secret-change-me";

function sign(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: "30d" });
}

function protect(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Avtorizatsiya talab qilinadi" });
  try {
    req.user = jwt.verify(token, SECRET); // { userId, shopId, name, role }
    next();
  } catch (e) {
    return res.status(401).json({ error: "Sessiya muddati tugagan, qayta kiring" });
  }
}

function requireSuper(req, res, next) {
  protect(req, res, () => {
    if (req.user.role !== "superadmin")
      return res.status(403).json({ error: "Faqat superadmin uchun" });
    next();
  });
}

/* Is a shop's access currently active (time-based, no plan tiers)? */
function subActive(sub) {
  return !!(sub && sub.status === "active" && sub.activeUntil && Date.now() <= sub.activeUntil);
}

/* Gate business routes: the shop must have an active subscription.
   Runs AFTER protect (needs req.user). Superadmin is exempt. */
function requireActiveSub(req, res, next) {
  if (req.user && req.user.role === "superadmin") return next();
  const data = db.read();
  const shop = data.shops.find((s) => s.id === req.user.shopId);
  if (!shop || !subActive(shop.subscription)) {
    return res.status(402).json({
      error: "Obuna faol emas — do'kon vaqtincha to'xtatilgan. Faollashtirish uchun bog'laning.",
      code: "SUBSCRIPTION_INACTIVE",
    });
  }
  next();
}

module.exports = { sign, protect, requireSuper, requireActiveSub, subActive, SECRET };
