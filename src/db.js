'use strict';
/**
 * كل التعامل مع قاعدة البيانات في الملف ده لوحده.
 * لو احتجت تنقل الموقع لاستضافة تانية أو تغيّر قاعدة البيانات،
 * الملف ده هو المكان الوحيد اللي هتلمسه.
 */
const fs = require('node:fs');
const path = require('node:path');

let DatabaseSync;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch (err) {
  console.error('\n[خطأ] النسخة دي من Node مش فيها SQLite المدمج.');
  console.error('محتاج Node 22.5 أو أحدث. جرّب: node --experimental-sqlite server.js\n');
  throw err;
}

const ROOT = path.join(__dirname, '..');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const DB_FILE = process.env.DB_FILE ? path.resolve(process.env.DB_FILE) : path.join(DATA_DIR, 'showroom.db');

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });

const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA busy_timeout = 5000;');

/* ------------------------------- schema ------------------------------- */

db.exec(`
CREATE TABLE IF NOT EXISTS cars (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code          TEXT    NOT NULL UNIQUE,
  make          TEXT    NOT NULL,
  model         TEXT    NOT NULL,
  trim          TEXT,
  year          INTEGER,
  price         INTEGER,
  price_note    TEXT,
  down_type     TEXT,
  down_value    INTEGER,
  finance_rate  REAL,
  finance_years INTEGER,
  condition     TEXT    NOT NULL DEFAULT 'used',
  km            INTEGER,
  transmission  TEXT    NOT NULL DEFAULT 'automatic',
  fuel          TEXT    NOT NULL DEFAULT 'petrol',
  engine_cc     INTEGER,
  color         TEXT,
  area          TEXT,
  body_type     TEXT,
  seats         INTEGER,
  features      TEXT,
  description   TEXT,
  status        TEXT    NOT NULL DEFAULT 'available',
  featured      INTEGER NOT NULL DEFAULT 0,
  views         INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL,
  sold_at       TEXT
);
CREATE INDEX IF NOT EXISTS idx_cars_status ON cars(status);
CREATE INDEX IF NOT EXISTS idx_cars_make ON cars(make);
CREATE INDEX IF NOT EXISTS idx_cars_price ON cars(price);

CREATE TABLE IF NOT EXISTS car_photos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  car_id     INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  filename   TEXT    NOT NULL,
  is_main    INTEGER NOT NULL DEFAULT 0,
  position   INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_photos_car ON car_photos(car_id);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admins (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  username   TEXT NOT NULL UNIQUE,
  pass_hash  TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`);

const now = () => new Date().toISOString();
const plain = (row) => (row ? { ...row } : null);

/* ------------------------------ settings ------------------------------ */

const DEFAULT_SETTINGS = {
  showroom_name: 'الشامي موتورز',
  tagline: 'زيرو ومستعمل، وتقسيط — في قلب المقطم',
  about:
    'الشامي موتورز معرض سيارات في المقطم، على محطة ChillOut للبنزين. عندنا عربيات زيرو بضمان الوكيل، ومستعمل بحالة مختارة، وكل حاجة بتتفرج عليها في المعرض وتتجرب قبل أي قرار. بنسهّل التقسيط مع البنوك وشركات التمويل.',
  phone: '201140878624',
  whatsapp: '201140878624',
  address: 'شارع ٩، المقطم، القاهرة — على محطة ChillOut للبنزين',
  hours: '',
  map_url: 'https://maps.app.goo.gl/4yHZddwvpVtfsh1b7',
  instagram: '@shamymotors',
  hero_image: '',
  logo: '',
  currency: 'جنيه',
};

function getSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const out = { ...DEFAULT_SETTINGS };
  for (const r of rows) if (r.value !== '') out[r.key] = r.value;
  return out;
}

const SAVABLE_SETTINGS = [
  'showroom_name', 'tagline', 'about', 'phone', 'whatsapp', 'address',
  'hours', 'map_url', 'instagram', 'logo', 'hero_image',
];

function saveSettings(values) {
  const stmt = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  for (const [k, v] of Object.entries(values)) {
    if (!SAVABLE_SETTINGS.includes(k)) continue;
    stmt.run(k, String(v ?? ''));
  }
  return getSettings();
}

/* -------------------------------- admin -------------------------------- */

function findAdmin(username) {
  return plain(db.prepare('SELECT * FROM admins WHERE username = ? COLLATE NOCASE').get(String(username || '')));
}

function countAdmins() {
  return db.prepare('SELECT COUNT(*) AS n FROM admins').get().n;
}

function createAdmin(username, passHash) {
  db.prepare('INSERT INTO admins (username, pass_hash, created_at) VALUES (?, ?, ?)').run(username, passHash, now());
}

function setAdminPassword(id, passHash) {
  db.prepare('UPDATE admins SET pass_hash = ? WHERE id = ?').run(passHash, id);
}

function setAdminUsername(id, username) {
  db.prepare('UPDATE admins SET username = ? WHERE id = ?').run(username, id);
}

/* --------------------------------- cars -------------------------------- */

const SORTS = {
  newest: 'c.created_at DESC, c.id DESC',
  price_asc: 'c.price IS NULL, c.price ASC, c.id DESC',
  price_desc: 'c.price IS NULL, c.price DESC, c.id DESC',
  km_asc: 'c.km IS NULL, c.km ASC, c.id DESC',
  year_desc: 'c.year DESC, c.id DESC',
};

function buildWhere(f) {
  const where = [];
  const params = [];

  const status = f.status === 'sold' ? 'sold' : f.status === 'all' ? 'all' : 'available';
  if (status !== 'all') {
    where.push('c.status = ?');
    params.push(status);
  }
  if (f.make) {
    where.push('c.make = ?');
    params.push(f.make);
  }
  if (f.model) {
    where.push('c.model = ?');
    params.push(f.model);
  }
  if (f.fuel) {
    where.push('c.fuel = ?');
    params.push(f.fuel);
  }
  if (f.condition === 'new' || f.condition === 'used') {
    where.push('c.condition = ?');
    params.push(f.condition);
  }
  if (f.transmission === 'automatic' || f.transmission === 'manual') {
    where.push('c.transmission = ?');
    params.push(f.transmission);
  }
  if (Number.isFinite(f.minPrice)) {
    where.push('c.price >= ?');
    params.push(f.minPrice);
  }
  if (Number.isFinite(f.maxPrice)) {
    where.push('c.price <= ?');
    params.push(f.maxPrice);
  }
  if (Number.isFinite(f.minYear)) {
    where.push('c.year >= ?');
    params.push(f.minYear);
  }
  if (Number.isFinite(f.maxYear)) {
    where.push('c.year <= ?');
    params.push(f.maxYear);
  }
  if (f.q) {
    const like = `%${f.q.replace(/[%_]/g, (m) => '\\' + m)}%`;
    where.push(
      "(c.make LIKE ? ESCAPE '\\' OR c.model LIKE ? ESCAPE '\\' OR (c.make || ' ' || c.model) LIKE ? ESCAPE '\\' OR c.code LIKE ? ESCAPE '\\' OR c.color LIKE ? ESCAPE '\\')"
    );
    params.push(like, like, like, like, like);
  }
  return { sql: where.length ? 'WHERE ' + where.join(' AND ') : '', params, status };
}

const PHOTO_JOIN = `
  LEFT JOIN car_photos p ON p.car_id = c.id AND p.is_main = 1
`;

function searchCars(filters = {}) {
  const { sql: where, params } = buildWhere(filters);
  const order = SORTS[filters.sort] || SORTS.newest;
  const perPage = Math.min(Math.max(parseInt(filters.perPage, 10) || 12, 1), 48);
  const page = Math.max(parseInt(filters.page, 10) || 1, 1);
  const offset = (page - 1) * perPage;

  const total = db.prepare(`SELECT COUNT(*) AS n FROM cars c ${where}`).get(...params).n;
  const rows = db
    .prepare(
      `SELECT c.*, p.filename AS main_photo,
              (SELECT COUNT(*) FROM car_photos pp WHERE pp.car_id = c.id) AS photo_count
       FROM cars c ${PHOTO_JOIN} ${where}
       ORDER BY ${order}
       LIMIT ? OFFSET ?`
    )
    .all(...params, perPage, offset);

  return { cars: rows.map(plain), total, page, perPage, pages: Math.max(1, Math.ceil(total / perPage)) };
}

function getCar(id) {
  return plain(
    db
      .prepare(
        `SELECT c.*, p.filename AS main_photo FROM cars c ${PHOTO_JOIN} WHERE c.id = ?`
      )
      .get(Number(id))
  );
}

function getCarByCode(code) {
  return plain(db.prepare('SELECT * FROM cars WHERE code = ?').get(String(code)));
}

function getPhotos(carId) {
  return db
    .prepare('SELECT * FROM car_photos WHERE car_id = ? ORDER BY is_main DESC, position ASC, id ASC')
    .all(Number(carId))
    .map(plain);
}

function getPhotosFor(carIds) {
  if (!carIds.length) return {};
  const marks = carIds.map(() => '?').join(',');
  const rows = db
    .prepare(`SELECT * FROM car_photos WHERE car_id IN (${marks}) ORDER BY is_main DESC, position ASC, id ASC`)
    .all(...carIds);
  const map = {};
  for (const r of rows) (map[r.car_id] ||= []).push(plain(r));
  return map;
}

function similarCars(car, limit = 3) {
  return db
    .prepare(
      `SELECT c.*, p.filename AS main_photo FROM cars c ${PHOTO_JOIN}
       WHERE c.status = 'available' AND c.id <> ?
       ORDER BY CASE WHEN c.make = ? THEN 0 ELSE 1 END, ABS(c.price - ?), c.created_at DESC
       LIMIT ?`
    )
    .all(car.id, car.make, car.price, limit)
    .map(plain);
}

function soldCars(limit = 4) {
  return db
    .prepare(
      `SELECT c.*, p.filename AS main_photo FROM cars c ${PHOTO_JOIN}
       WHERE c.status = 'sold' ORDER BY COALESCE(c.sold_at, c.updated_at) DESC LIMIT ?`
    )
    .all(limit)
    .map(plain);
}

function nextCode() {
  const row = db.prepare("SELECT MAX(CAST(SUBSTR(code, 3) AS INTEGER)) AS n FROM cars WHERE code LIKE 'C-%'").get();
  const n = (row && row.n ? row.n : 1000) + 1;
  return 'C-' + n;
}

const CAR_WRITE_COLS = [
  'code', 'make', 'model', 'trim', 'year', 'price', 'price_note', 'down_type', 'down_value',
  'finance_rate', 'finance_years', 'condition', 'km', 'transmission', 'fuel', 'engine_cc',
  'color', 'area', 'body_type', 'seats', 'features', 'description', 'status', 'featured',
  'created_at', 'updated_at', 'sold_at',
];

const val = (data, col) => {
  if (col === 'created_at' || col === 'updated_at') return data[col];
  if (col === 'sold_at') return data.status === 'sold' ? data[col] : null;
  if (col === 'featured') return data.featured ? 1 : 0;
  if (col === 'condition') return data.condition || 'used';
  if (col === 'status') return data.status || 'available';
  if (col === 'trim' || col === 'price_note' || col === 'down_type' || col === 'area') return data[col] || '';
  return data[col] ?? null;
};

function createCar(data) {
  const ts = now();
  const payload = { ...data, created_at: ts, updated_at: ts, sold_at: ts };
  const info = db
    .prepare(`INSERT INTO cars (${CAR_WRITE_COLS.join(',')}) VALUES (${CAR_WRITE_COLS.map(() => '?').join(',')})`)
    .run(...CAR_WRITE_COLS.map((c) => val(payload, c)));
  return Number(info.lastInsertRowid);
}

function updateCar(id, data) {
  const current = getCar(id);
  if (!current) return false;
  const becameSold = data.status === 'sold' && current.status !== 'sold';
  const cols = CAR_WRITE_COLS.filter((c) => c !== 'code' && c !== 'created_at');
  const payload = { ...data, updated_at: now(), sold_at: current.sold_at || now() };
  const assignments = cols.map((c) => (c === 'sold_at' ? 'sold_at = CASE WHEN ? = \'sold\' THEN ? ELSE NULL END' : `${c} = ?`)).join(', ');
  const values = [];
  for (const c of cols) {
    if (c === 'sold_at') {
      values.push(data.status, payload.sold_at);
    } else {
      values.push(val(payload, c));
    }
  }
  db.prepare(`UPDATE cars SET ${assignments} WHERE id = ?`).run(...values, Number(id));
  return { id: Number(id), becameSold };
}

function setStatus(id, status) {
  db.prepare("UPDATE cars SET status=?, updated_at=?, sold_at = CASE WHEN ? = 'sold' THEN ? ELSE NULL END WHERE id = ?").run(
    status,
    now(),
    status,
    now(),
    Number(id)
  );
}

function deleteCar(id) {
  const photos = getPhotos(id);
  db.prepare('DELETE FROM cars WHERE id = ?').run(Number(id));
  return photos;
}

function bumpViews(id) {
  db.prepare('UPDATE cars SET views = views + 1 WHERE id = ?').run(Number(id));
}

/* -------------------------------- photos ------------------------------- */

function addPhoto(carId, filename, { isMain = false } = {}) {
  const count = db.prepare('SELECT COUNT(*) AS n FROM car_photos WHERE car_id = ?').get(Number(carId)).n;
  const main = isMain || count === 0;
  if (main) db.prepare('UPDATE car_photos SET is_main = 0 WHERE car_id = ?').run(Number(carId));
  const info = db
    .prepare('INSERT INTO car_photos (car_id, filename, is_main, position, created_at) VALUES (?,?,?,?,?)')
    .run(Number(carId), filename, main ? 1 : 0, count, now());
  return Number(info.lastInsertRowid);
}

function getPhoto(id) {
  return plain(db.prepare('SELECT * FROM car_photos WHERE id = ?').get(Number(id)));
}

function setMainPhoto(photoId) {
  const photo = getPhoto(photoId);
  if (!photo) return null;
  db.prepare('UPDATE car_photos SET is_main = 0 WHERE car_id = ?').run(photo.car_id);
  db.prepare('UPDATE car_photos SET is_main = 1 WHERE id = ?').run(photo.id);
  return photo;
}

function deletePhoto(photoId) {
  const photo = getPhoto(photoId);
  if (!photo) return null;
  db.prepare('DELETE FROM car_photos WHERE id = ?').run(photo.id);
  if (photo.is_main) {
    const next = db.prepare('SELECT id FROM car_photos WHERE car_id = ? ORDER BY position, id LIMIT 1').get(photo.car_id);
    if (next) db.prepare('UPDATE car_photos SET is_main = 1 WHERE id = ?').run(next.id);
  }
  return photo;
}

/* -------------------------------- filters ------------------------------ */

function facets() {
  const makes = db
    .prepare("SELECT make, COUNT(*) AS n FROM cars WHERE status='available' GROUP BY make ORDER BY n DESC, make ASC")
    .all()
    .map(plain);
  const range = db
    .prepare("SELECT MIN(year) AS minYear, MAX(year) AS maxYear, MIN(price) AS minPrice, MAX(price) AS maxPrice FROM cars WHERE status='available'")
    .get();
  const years = db
    .prepare("SELECT DISTINCT year FROM cars WHERE status='available' ORDER BY year DESC")
    .all()
    .map((r) => r.year);
  const conditions = db
    .prepare("SELECT condition, COUNT(*) AS n FROM cars WHERE status='available' GROUP BY condition")
    .all()
    .map(plain);
  const models = db
    .prepare("SELECT model, make, COUNT(*) AS n FROM cars WHERE status='available' GROUP BY make, model ORDER BY make, model")
    .all()
    .map(plain);
  const fuels = db
    .prepare("SELECT fuel, COUNT(*) AS n FROM cars WHERE status='available' GROUP BY fuel ORDER BY n DESC")
    .all()
    .map(plain);
  return { makes, years, range: { ...range }, conditions, models, fuels };
}

function counts() {
  const available = db.prepare("SELECT COUNT(*) AS n FROM cars WHERE status='available'").get().n;
  const sold = db.prepare("SELECT COUNT(*) AS n FROM cars WHERE status='sold'").get().n;
  const makes = db.prepare("SELECT COUNT(DISTINCT make) AS n FROM cars WHERE status='available'").get().n;
  const isNew = db.prepare("SELECT COUNT(*) AS n FROM cars WHERE status='available' AND condition='new'").get().n;
  // كل عربية متاحة مش زيرو بتتحسب مستعمل، زي ما البادج بيعرضها — عشان الأرقام تساوي الإجمالي دايماً
  const used = Math.max(0, available - isNew);
  return { available, sold, makes, newCars: isNew, usedCars: used };
}

function stats() {
  return db
    .prepare("SELECT COUNT(*) AS total, SUM(status='available') AS available, SUM(status='sold') AS sold, SUM(views) AS views FROM cars")
    .get();
}

module.exports = {
  db,
  DB_FILE,
  now,
  getSettings,
  saveSettings,
  DEFAULT_SETTINGS,
  findAdmin,
  countAdmins,
  createAdmin,
  setAdminPassword,
  setAdminUsername,
  searchCars,
  getCar,
  getCarByCode,
  getPhotos,
  getPhotosFor,
  similarCars,
  soldCars,
  nextCode,
  createCar,
  updateCar,
  setStatus,
  deleteCar,
  bumpViews,
  addPhoto,
  getPhoto,
  setMainPhoto,
  deletePhoto,
  facets,
  counts,
  stats,
};
