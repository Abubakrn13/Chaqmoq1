/* ============================================================
   db.js — minimal JSON-file data store.
   Real persistence to disk, zero dependencies, no external DB.
   Collections: shops, users, products, sales, customers,
   returns, expenses, branches.
   Swap this single file for MongoDB/Mongoose later without
   touching the route handlers (same method names).
   ============================================================ */
const fs = require("fs");
const path = require("path");

// DATA_DIR lets you point storage at a persistent disk (e.g. a Railway
// volume) so accounts/data survive restarts and re-deploys. Falls back to
// a local ./data folder for development.
const DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const FILE = path.join(DIR, "db.json");
const COLLECTIONS = [
  "shops",
  "users",
  "products",
  "sales",
  "customers",
  "returns",
  "expenses",
  "branches",
];

function emptyDB() {
  const db = {};
  COLLECTIONS.forEach((c) => (db[c] = []));
  return db;
}

// Make sure every known collection is an array (handles older files).
function normalize(db) {
  COLLECTIONS.forEach((c) => {
    if (!Array.isArray(db[c])) db[c] = [];
  });
  return db;
}

function read() {
  try {
    return normalize(JSON.parse(fs.readFileSync(FILE, "utf8")));
  } catch (e) {
    return emptyDB();
  }
}

function write(db) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
}

if (!fs.existsSync(FILE)) write(emptyDB());

module.exports = {
  read,
  write,
  /** Convenience: load, mutate via callback, persist, return result. */
  update(fn) {
    const db = read();
    const result = fn(db);
    write(db);
    return result;
  },
};
