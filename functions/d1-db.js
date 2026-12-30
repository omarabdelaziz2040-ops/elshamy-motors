// قراءة البيانات من D1 بنفس شكل src/db.js — النسخة دي async لأن D1 كده.
// المتوقع: نفس أعمدة قاعدة SQLite الحالية (شوف cf/schema.sql).

const plain = (row) => (row ? { ...row } : row);

export function makeDb(d1) {
  const all = async (sql, ...params) => (await d1.prepare(sql).bind(...params).all()).results || [];
  const one = async (sql, ...params) => (await d1.prepare(sql).bind(...params).first()) || null;

  return {
    async getSettings() {
      const row = await one('SELECT * FROM settings WHERE id = 1');
      return row ? plain(row) : {};
    },

    async counts() {
      const available = (await one("SELECT COUNT(*) AS n FROM cars WHERE status='available'")).n;
      const sold = (await one("SELECT COUNT(*) AS n FROM cars WHERE status='sold'")).n;
      const makes = (await one("SELECT COUNT(DISTINCT make) AS n FROM cars WHERE status='available'")).n;
      const isNew = (await one("SELECT COUNT(*) AS n FROM cars WHERE status='available' AND condition='new'")).n;
      return { available, sold, makes, newCars: isNew, usedCars: Math.max(0, available - isNew) };
    },

    async facets() {
      const makes = await all(
        "SELECT make, COUNT(*) AS n FROM cars WHERE status='available' GROUP BY make ORDER BY n DESC, make ASC"
      );
      const years = (await all("SELECT DISTINCT year FROM cars WHERE status='available' AND year IS NOT NULL ORDER BY year DESC")).map(
        (r) => r.year
      );
      return { makes, years, models: [], fuels: [], conditions: [], range: {} };
    },

    async listCars({ status = 'available', sort = 'newest', limit = 24, offset = 0 } = {}) {
      const where = status === 'all' ? '' : 'WHERE c.status = ?';
      const params = status === 'all' ? [] : [status];
      const order =
        sort === 'price_asc'
          ? 'c.price IS NULL, c.price ASC'
          : sort === 'price_desc'
            ? 'c.price IS NULL, c.price DESC'
            : sort === 'km_asc'
              ? 'c.km IS NULL, c.km ASC'
              : 'c.created_at DESC';
      const rows = await all(
        `SELECT c.*, (SELECT filename FROM car_photos p WHERE p.car_id = c.id ORDER BY p.position LIMIT 1) AS main_photo,
                (SELECT COUNT(*) FROM car_photos p WHERE p.car_id = c.id) AS photo_count
           FROM cars c ${where} ORDER BY ${order} LIMIT ? OFFSET ?`,
        ...params,
        limit,
        offset
      );
      const total = (await one(`SELECT COUNT(*) AS n FROM cars c ${where}`, ...params)).n;
      return { cars: rows.map(plain), total, page: Math.floor(offset / limit) + 1, pages: Math.max(1, Math.ceil(total / limit)) };
    },

    async soldCars(limit = 4) {
      const rows = await all(
        `SELECT c.*, (SELECT filename FROM car_photos p WHERE p.car_id = c.id ORDER BY p.position LIMIT 1) AS main_photo
           FROM cars c WHERE c.status='sold' ORDER BY c.sold_at DESC LIMIT ?`,
        limit
      );
      return rows.map(plain);
    },

    async getCar(id) {
      const row = await one(
        `SELECT c.*, (SELECT filename FROM car_photos p WHERE p.car_id = c.id ORDER BY p.position LIMIT 1) AS main_photo
           FROM cars c WHERE c.id = ?`,
        Number(id)
      );
      return plain(row);
    },

    async getPhotos(carId) {
      return (await all('SELECT * FROM car_photos WHERE car_id = ? ORDER BY position', Number(carId))).map(plain);
    },

    async similarCars(car, limit = 3) {
      const rows = await all(
        `SELECT c.*, (SELECT filename FROM car_photos p WHERE p.car_id = c.id ORDER BY p.position LIMIT 1) AS main_photo
           FROM cars c WHERE c.status='available' AND c.id != ? AND (c.make = ? OR c.body_type = ?)
          ORDER BY (c.make = ?) DESC, c.created_at DESC LIMIT ?`,
        Number(car.id),
        car.make,
        car.body_type || '',
        car.make,
        limit
      );
      return rows.map(plain);
    },

    async bumpViews(id) {
      await d1.prepare('UPDATE cars SET views = views + 1 WHERE id = ?').bind(Number(id)).run();
    },
  };
}
