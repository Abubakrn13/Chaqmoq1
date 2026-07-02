/* ============================================================
   server.js — Chaqmoq API server.
   Mounts all API routes and serves frontend/dist in production.
   ============================================================ */
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const authRoutes = require("./routes/auth");

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/products", require("./routes/products"));
app.use("/api/sales", require("./routes/sales"));
app.use("/api/customers", require("./routes/customers"));
app.use("/api/debts", require("./routes/debts"));
app.use("/api/returns", require("./routes/returns"));
app.use("/api/expenses", require("./routes/expenses"));
app.use("/api/branches", require("./routes/branches"));
app.use("/api/superadmin", require("./routes/superadmin"));
app.use("/api/ai", require("./routes/ai"));

app.get("/api/health", (req, res) => res.json({ ok: true, service: "chaqmoq" }));

// Serve the built React app if present (single-command production mode).
const dist = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (req, res) => res.sendFile(path.join(dist, "index.html")));
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, async () => {
  await authRoutes.seedSuperadmin();
  console.log(`\n  Chaqmoq backend → http://localhost:${PORT}`);
  console.log(`  Health check    → http://localhost:${PORT}/api/health\n`);
});
