'use strict';
/**
 * سيرفر موقع المعرض — Node فقط، بدون أي مكتبات خارجية.
 * التشغيل: npm start   (أو node server.js)
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const dbm = require('./src/db');
const auth = require('./src/auth');
const { send, html, redirect, readBody, parseUrlEncoded, parseMultipart, sniffImage, serveFile, safeUploadName } = require('./src/http');
const { esc, num, transmissionLabel, fuelLabel, money } = require('./src/util');
const views = require('./src/views');
const adminViews = require('./src/views-admin');
const { seedIfEmpty } = require('./src/seed');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const UPLOAD_DIR = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.join(ROOT, 'uploads');
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const MAX_UPLOAD_TOTAL = 40 * 1024 * 1024;

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
seedIfEmpty();

/* ------------------------------ أدوات مساعدة ----------------------------- */

function originOf(req) {
  const proto = req.headers['x-forwarded-proto'] || (req.socket.encrypted ? 'https' : 'http');
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${String(proto).split(',')[0]}://${host}`;
}

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

const SORTS = new Set(['newest', 'price_asc', 'price_desc', 'km_asc']);
const STATUSES = new Set(['available', 'sold', 'all']);

function parseFilters(qs) {
  const str = (k, max = 80) => (qs.get(k) || '').trim().slice(0, max);
  const intOrUndef = (k) => {
    const v = qs.get(k);
    if (v === null || v.trim() === '') return undefined;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
  };
  const sort = SORTS.has(qs.get('sort')) ? qs.get('sort') : 'newest';
  const status = STATUSES.has(qs.get('status')) ? qs.get('status') : 'available';
  const transmission = qs.get('transmission') === 'manual' || qs.get('transmission') === 'automatic' ? qs.get('transmission') : '';
  const condition = qs.get('condition') === 'new' || qs.get('condition') === 'used' ? qs.get('condition') : '';
  const fuel = ['petrol', 'diesel', 'hybrid', 'electric', 'gas'].includes(qs.get('fuel')) ? qs.get('fuel') : '';
  return {
    condition,
    fuel,
    model: str('model', 60),
    q: str('q'),
    make: str('make', 60),
    minPrice: intOrUndef('minPrice'),
    maxPrice: intOrUndef('maxPrice'),
    minYear: intOrUndef('minYear'),
    maxYear: intOrUndef('maxYear'),
    transmission,
    sort,
    status,
    page: Math.max(1, parseInt(qs.get('page'), 10) || 1),
    perPage: 24,
  };
}

function filtersForView(f) {
  const out = {};
  for (const [k, v] of Object.entries(f)) {
    if (v === '' || v === undefined || v === null) continue;
    if (k === 'sort' && v === 'newest') continue;
    if (k === 'status' && v === 'available') continue;
    if (k === 'perPage' || k === 'page') continue;
    out[k] = v;
  }
  return out;
}

/* -------------------------------- الموقع -------------------------------- */

function handleHome(req, res, url) {
  html(res, 200, views.homePage(homeProps(req, url)));
}

function handleCar(req, res, url, id) {
  const props = carProps(req, id, { countView: true });
  if (!props) return html(res, 404, views.notFoundPage(dbm.getSettings(), originOf(req) + url.pathname));
  html(res, 200, views.detailPage(props));
}

/* --------------------------- بيانات الصفحات (JSON) ------------------------ */

function homeProps(req, url) {
  const filters = parseFilters(url.searchParams);
  const settings = dbm.getSettings();
  const facets = dbm.facets();
  const counts = dbm.counts();
  const result = dbm.searchCars(filters);
  const sold = filters.status === 'available' ? dbm.soldCars(4) : [];
  return {
    settings,
    cars: result.cars,
    filters,
    facets,
    counts,
    sold,
    total: result.total,
    page: result.page,
    pages: result.pages,
    canonical: originOf(req) + '/',
  };
}

function carProps(req, id, { countView = false } = {}) {
  const settings = dbm.getSettings();
  const car = dbm.getCar(id);
  if (!car) return null;
  const photos = dbm.getPhotos(car.id);
  const similar = dbm.similarCars(car, 3);
  if (countView) dbm.bumpViews(car.id);
  return { settings, car, photos, similar, canonical: originOf(req) + `/car/${car.id}`, origin: originOf(req) };
}

function jsonApi(res, data, status = 200) {
  send(res, status, JSON.stringify(data), {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
  });
}

function handleApiCars(req, res, url) {
  const filters = parseFilters(url.searchParams);
  const result = dbm.searchCars({ ...filters, perPage: Math.min(filters.perPage, 48) });
  send(
    res,
    200,
    JSON.stringify({
      total: result.total,
      page: result.page,
      pages: result.pages,
      cars: result.cars.map((c) => ({
        id: c.id,
        code: c.code,
        make: c.make,
        model: c.model,
        year: c.year,
        price: c.price,
        km: c.km,
        transmission: c.transmission,
        fuel: c.fuel,
        status: c.status,
        photo: c.main_photo ? `/uploads/${c.main_photo}` : null,
        url: `/car/${c.id}`,
      })),
    }),
    { 'Content-Type': 'application/json; charset=utf-8' }
  );
}

function handleUploads(req, res, url, name) {
  if (!/^[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(name)) {
    return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
  const filePath = path.join(UPLOAD_DIR, name);
  if (!filePath.startsWith(UPLOAD_DIR)) return send(res, 404, 'Not found');
  serveFile(req, res, filePath, { cacheSeconds: 60 * 60 * 24 * 7 });
}

function handleStatic(req, res, url, rest) {
  const clean = path.normalize(rest).replace(/^(\.\.[/\\])+/, '');
  const base = clean.startsWith('fonts/') ? path.join(PUBLIC_DIR, 'fonts') : path.join(PUBLIC_DIR, 'assets');
  const rel = clean.startsWith('fonts/') ? clean.slice('fonts/'.length) : clean;
  const filePath = path.join(base, rel);
  if (!filePath.startsWith(base)) return send(res, 404, 'Not found');
  serveFile(req, res, filePath, { cacheSeconds: 60 * 60 * 24 });
}

function handleSitemap(req, res) {
  const origin = originOf(req);
  const cars = dbm.searchCars({ status: 'all', perPage: 48 }).cars;
  const urls = [
    `<url><loc>${esc(origin)}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    ...cars.map(
      (c) => `<url><loc>${esc(origin)}/car/${c.id}</loc><lastmod>${esc((c.updated_at || '').slice(0, 10))}</lastmod></url>`
    ),
  ];
  send(
    res,
    200,
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`,
    { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }
  );
}

/* ------------------------------- لوحة التحكم ------------------------------ */

function currentAdmin(req) {
  const session = auth.readSession(req);
  if (!session) return null;
  return { id: session.adminId, username: session.username, csrf: session.csrf, sessionId: session.id };
}

function requireAdmin(req, res) {
  const admin = currentAdmin(req);
  if (!admin) {
    redirect(res, '/admin/login');
    return null;
  }
  return admin;
}

function flashFromUrl(url) {
  const m = url.searchParams.get('m');
  return m && /^[a-z]+$/.test(m) ? m : null;
}

function handleAdminLoginPage(req, res, url) {
  if (currentAdmin(req)) return redirect(res, '/admin');
  const settings = dbm.getSettings();
  const locked = auth.isLockedOut(clientIp(req));
  html(res, 200, adminViews.loginPage({ settings, lockedFor: locked }));
}

async function handleAdminLogin(req, res) {
  const settings = dbm.getSettings();
  const ip = clientIp(req);
  const locked = auth.isLockedOut(ip);
  if (locked) {
    return html(res, 429, adminViews.loginPage({ settings, error: 'محاولات كتير غلط. استنى شوية وجرّب تاني.', lockedFor: locked }));
  }
  const body = await readBody(req, 64 * 1024);
  const form = parseUrlEncoded(body);
  const username = String(form.username || '').trim();
  const password = String(form.password || '');
  const admin = dbm.findAdmin(username);
  const ok = admin && auth.verifyPassword(password, admin.pass_hash);
  if (!ok) {
    auth.noteFailure(ip);
    return html(res, 401, adminViews.loginPage({ settings, error: 'اسم المستخدم أو كلمة السر غلط.', username }));
  }
  auth.noteSuccess(ip);
  const id = auth.createSession(admin.id, admin.username);
  const secure = String(req.headers['x-forwarded-proto'] || '').includes('https') || req.socket.encrypted;
  redirect(res, '/admin', { 'Set-Cookie': auth.sessionCookie(id, secure) });
}

function handleAdminLogout(req, res) {
  auth.destroySession(req);
  redirect(res, '/admin/login', { 'Set-Cookie': auth.clearCookie() });
}

function handleAdminList(req, res, url) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const settings = dbm.getSettings();
  const filter = ['all', 'available', 'sold'].includes(url.searchParams.get('filter')) ? url.searchParams.get('filter') : 'all';
  const q = (url.searchParams.get('q') || '').trim().slice(0, 60);
  const result = dbm.searchCars({
    status: filter === 'all' ? 'all' : filter,
    q,
    perPage: 48,
    sort: 'newest',
  });
  html(
    res,
    200,
    adminViews.listPage({
      settings,
      cars: result.cars,
      stats: dbm.stats(),
      admin,
      flash: flashFromUrl(url),
      filter,
      q,
    })
  );
}

function handleAdminNewForm(req, res) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  html(res, 200, adminViews.formPage({ settings: dbm.getSettings(), car: null, photos: [], admin, isNew: true }));
}

function handleAdminEditForm(req, res, id) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const car = dbm.getCar(id);
  const settings = dbm.getSettings();
  if (!car) return html(res, 404, adminViews.errorPage({ settings, message: 'العربية دي مش موجودة.', admin }));
  html(
    res,
    200,
    adminViews.formPage({ settings, car, photos: dbm.getPhotos(car.id), admin, isNew: false, flash: flashFromUrl(new URL(req.url, 'http://x')) })
  );
}

/* ------------------------------ قراءة النموذج ----------------------------- */

function validateCar(form) {
  const errors = {};
  const clean = {};
  const str = (k, max = 200) => String(form[k] || '').trim().slice(0, max);
  const int = (k, min, max) => {
    const v = String(form[k] ?? '').trim();
    if (v === '') return null;
    const n = Number(v);
    if (!Number.isFinite(n)) return null;
    return Math.min(Math.max(Math.round(n), min), max);
  };

  clean.make = str('make', 60);
  clean.model = str('model', 60);
  clean.trim = str('trim', 60);
  if (!clean.make) errors.make = 'اكتب الماركة.';
  if (!clean.model) errors.model = 'اكتب الموديل.';

  clean.year = int('year', 1980, 2030);
  if (String(form.year || '').trim() !== '' && !clean.year) errors.year = 'سنة الصنع لازم تكون بين 1980 و2030.';

  // السعر: رقم ولا «عند الاتصال»
  if (form.price_mode === 'request') {
    clean.price = null;
    clean.price_note = str('price_note', 60);
  } else {
    clean.price = int('price', 0, 1_000_000_000);
    if (clean.price === null || clean.price === 0) errors.price = 'اكتب السعر، أو اختار «السعر عند الاتصال».';
    clean.price_note = '';
  }

  const downType = form.down_type === 'percent' || form.down_type === 'amount' ? form.down_type : '';
  clean.down_type = downType;
  clean.down_value = downType ? int('down_value', 0, 100_000_000) : null;
  if (downType === 'percent' && (clean.down_value === null || clean.down_value > 100)) {
    errors.down_value = 'نسبة المقدم لازم تكون بين 0 و100.';
  }
  if (downType === 'amount' && !clean.down_value) {
    errors.down_value = 'اكتب مبلغ المقدم.';
  }

  const rateRaw = String(form.finance_rate ?? '').trim();
  const rate = rateRaw === '' ? null : Number(rateRaw);
  clean.finance_rate = rate !== null && Number.isFinite(rate) && rate >= 0 && rate <= 100 ? rate : null;
  if (rateRaw !== '' && clean.finance_rate === null) errors.finance_rate = 'نسبة الفايدة لازم تكون بين 0 و100.';
  const years = int('finance_years', 0, 10);
  clean.finance_years = years && years > 0 ? years : null;

  clean.km = int('km', 0, 5_000_000);
  clean.condition = form.condition === 'new' ? 'new' : 'used';
  clean.transmission = form.transmission === 'manual' ? 'manual' : 'automatic';
  clean.fuel = ['petrol', 'diesel', 'hybrid', 'electric', 'gas'].includes(form.fuel) ? form.fuel : 'petrol';
  clean.body_type = ['sedan', 'hatchback', 'suv', 'pickup', 'van', 'coupe', 'moto'].includes(form.body_type) ? form.body_type : 'sedan';
  clean.engine_cc = int('engine_cc', 0, 20000);
  clean.seats = int('seats', 1, 20);
  clean.color = str('color', 40);
  clean.area = str('area', 60);
  clean.features = str('features', 600);
  clean.description = str('description', 2000);
  clean.status = form.status === 'sold' ? 'sold' : 'available';

  return { clean, errors, ok: Object.keys(errors).length === 0 };
}

function saveUploadedPhotos(files, carId) {
  let saved = 0;
  for (const file of files) {
    if (!file.data || file.data.length === 0) continue;
    if (file.data.length > MAX_PHOTO_BYTES) continue;
    const sig = sniffImage(file.data);
    if (!sig) continue;
    const name = safeUploadName(sig.ext);
    fs.writeFileSync(path.join(UPLOAD_DIR, name), file.data);
    dbm.addPhoto(carId, name);
    saved += 1;
  }
  return saved;
}

async function readMultipartForm(req) {
  const contentType = String(req.headers['content-type'] || '');
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  if (!m) return { fields: {}, files: [] };
  const body = await readBody(req, MAX_UPLOAD_TOTAL);
  return parseMultipart(body, (m[1] || m[2]).trim());
}

async function handleAdminCreate(req, res) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const { fields, files } = await readMultipartForm(req);
  if (!auth.checkCsrf(admin, fields._csrf)) return send(res, 403, 'جلسة غير صالحة، أعد تحميل الصفحة.', { 'Content-Type': 'text/plain; charset=utf-8' });
  const { clean, errors, ok } = validateCar(fields);
  if (!ok) {
    return html(
      res,
      400,
      adminViews.formPage({ settings: dbm.getSettings(), car: { ...fields }, photos: [], admin, isNew: true, errors })
    );
  }
  const id = dbm.createCar({ ...clean, code: dbm.nextCode() });
  saveUploadedPhotos(files, id);
  redirect(res, `/admin/cars/${id}/edit?m=created`);
}

async function handleAdminUpdate(req, res, id) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const car = dbm.getCar(id);
  if (!car) return send(res, 404, 'العربية مش موجودة', { 'Content-Type': 'text/plain; charset=utf-8' });
  const { fields, files } = await readMultipartForm(req);
  if (!auth.checkCsrf(admin, fields._csrf)) return send(res, 403, 'جلسة غير صالحة، أعد تحميل الصفحة.', { 'Content-Type': 'text/plain; charset=utf-8' });
  const { clean, errors, ok } = validateCar(fields);
  if (!ok) {
    return html(
      res,
      400,
      adminViews.formPage({ settings: dbm.getSettings(), car: { ...car, ...fields }, photos: dbm.getPhotos(car.id), admin, isNew: false, errors })
    );
  }
  dbm.updateCar(car.id, clean);
  saveUploadedPhotos(files, car.id);
  redirect(res, `/admin/cars/${car.id}/edit?m=saved`);
}

async function handleAdminStatus(req, res, id) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const { fields } = await readMultipartForm(req);
  if (!auth.checkCsrf(admin, fields._csrf)) return send(res, 403, 'جلسة غير صالحة', { 'Content-Type': 'text/plain; charset=utf-8' });
  const status = fields.status === 'sold' ? 'sold' : 'available';
  dbm.setStatus(id, status);
  redirect(res, `/admin?m=${status === 'sold' ? 'sold' : 'available'}`);
}

async function handleAdminDelete(req, res, id) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const { fields } = await readMultipartForm(req);
  if (!auth.checkCsrf(admin, fields._csrf)) return send(res, 403, 'جلسة غير صالحة', { 'Content-Type': 'text/plain; charset=utf-8' });
  const photos = dbm.deleteCar(id);
  for (const p of photos) {
    if (p.filename && !p.filename.startsWith('seed-')) {
      try {
        fs.unlinkSync(path.join(UPLOAD_DIR, p.filename));
      } catch {}
    }
  }
  redirect(res, '/admin?m=deleted');
}

async function handlePhotoMain(req, res, photoId) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const { fields } = await readMultipartForm(req);
  if (!auth.checkCsrf(admin, fields._csrf)) return send(res, 403, 'جلسة غير صالحة', { 'Content-Type': 'text/plain; charset=utf-8' });
  const photo = dbm.setMainPhoto(photoId);
  redirect(res, photo ? `/admin/cars/${photo.car_id}/edit?m=photomain` : '/admin');
}

async function handlePhotoDelete(req, res, photoId) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const { fields } = await readMultipartForm(req);
  if (!auth.checkCsrf(admin, fields._csrf)) return send(res, 403, 'جلسة غير صالحة', { 'Content-Type': 'text/plain; charset=utf-8' });
  const photo = dbm.deletePhoto(photoId);
  if (photo && photo.filename && !photo.filename.startsWith('seed-')) {
    try {
      fs.unlinkSync(path.join(UPLOAD_DIR, photo.filename));
    } catch {}
  }
  redirect(res, photo ? `/admin/cars/${photo.car_id}/edit?m=photodeleted` : '/admin');
}

function handleAdminSettingsPage(req, res, url) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  html(res, 200, adminViews.settingsPage({ settings: dbm.getSettings(), admin, flash: flashFromUrl(url) }));
}

const MAX_LOGO_BYTES = 4 * 1024 * 1024;

async function handleAdminSettingsSave(req, res) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const ct = String(req.headers['content-type'] || '');
  let form = {};
  let files = [];
  if (ct.includes('multipart/form-data')) {
    ({ fields: form, files } = await readMultipartForm(req));
  } else {
    form = parseUrlEncoded(await readBody(req, 256 * 1024));
  }
  if (!auth.checkCsrf(admin, form._csrf)) return send(res, 403, 'جلسة غير صالحة', { 'Content-Type': 'text/plain; charset=utf-8' });

  const clean = {};
  for (const key of ['showroom_name', 'tagline', 'about', 'phone', 'whatsapp', 'address', 'hours', 'map_url', 'instagram']) {
    if (typeof form[key] === 'string') clean[key] = form[key].trim().slice(0, 600);
  }
  if (clean.phone) clean.phone = clean.phone.replace(/[^\d+]/g, '').replace(/^\+/, '');
  if (clean.whatsapp) clean.whatsapp = clean.whatsapp.replace(/[^\d+]/g, '').replace(/^\+/, '');

  const current = dbm.getSettings();
  const logoFile = files.find((f) => f.field === 'logo' && f.data && f.data.length > 0);

  if (form.remove_logo === '1' && !logoFile) {
    if (current.logo) {
      try {
        fs.unlinkSync(path.join(UPLOAD_DIR, current.logo));
      } catch {}
    }
    clean.logo = '';
  }

  if (logoFile) {
    const sig = sniffImage(logoFile.data);
    if (!sig) {
      return html(
        res,
        400,
        adminViews.settingsPage({ settings: current, admin, errors: { logo: 'الملف لازم يكون صورة JPG أو PNG أو WEBP.' } })
      );
    }
    if (logoFile.data.length > MAX_LOGO_BYTES) {
      return html(
        res,
        400,
        adminViews.settingsPage({ settings: current, admin, errors: { logo: 'اللوجو كبير أوي، خليه أقل من 4 ميجا.' } })
      );
    }
    const name = 'logo-' + safeUploadName(sig.ext).replace(/^[0-9a-z]+-/, '');
    fs.writeFileSync(path.join(UPLOAD_DIR, name), logoFile.data);
    if (current.logo) {
      try {
        fs.unlinkSync(path.join(UPLOAD_DIR, current.logo));
      } catch {}
    }
    clean.logo = name;
  }

  dbm.saveSettings(clean);
  redirect(res, '/admin/settings?m=settings');
}

async function handleAdminPassword(req, res) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const body = await readBody(req, 64 * 1024);
  const form = parseUrlEncoded(body);
  if (!auth.checkCsrf(admin, form._csrf)) return send(res, 403, 'جلسة غير صالحة', { 'Content-Type': 'text/plain; charset=utf-8' });
  const record = dbm.findAdmin(admin.username);
  const errors = {};
  if (!record || !auth.verifyPassword(String(form.current || ''), record.pass_hash)) errors.current = 'كلمة السر الحالية غلط.';
  if (String(form.next || '').length < 8) errors.next = 'كلمة السر الجديدة لازم تكون 8 حروف على الأقل.';
  if (Object.keys(errors).length) {
    return html(res, 400, adminViews.settingsPage({ settings: dbm.getSettings(), admin, errors }));
  }
  dbm.setAdminPassword(record.id, auth.hashPassword(String(form.next)));
  redirect(res, '/admin/settings?m=password');
}

/* -------------------------------- التوجيه ------------------------------- */

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = decodeURIComponent(url.pathname);
  const method = req.method;

  try {
    if (method === 'GET' || method === 'HEAD') {
      if (p === '/' || p === '') return handleHome(req, res, url);
      if (p === '/api/cars') return handleApiCars(req, res, url);
      if (p === '/api/home') return jsonApi(res, homeProps(req, url));
      let apiCar = /^\/api\/car\/(\d+)$/.exec(p);
      if (apiCar) {
        const props = carProps(req, Number(apiCar[1]), { countView: true });
        if (!props) return jsonApi(res, { error: 'not_found' }, 404);
        return jsonApi(res, props);
      }
      if (p === '/robots.txt') {
        return send(res, 200, `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${originOf(req)}/sitemap.xml\n`, {
          'Content-Type': 'text/plain; charset=utf-8',
        });
      }
      if (p === '/sitemap.xml') return handleSitemap(req, res);
      if (p === '/favicon.svg') return serveFile(req, res, path.join(PUBLIC_DIR, 'favicon.svg'), { cacheSeconds: 86400 });
      if (p === '/admin/login') return handleAdminLoginPage(req, res, url);
      if (p === '/admin' || p === '/admin/') return handleAdminList(req, res, url);
      if (p === '/admin/cars/new') return handleAdminNewForm(req, res);
      if (p === '/admin/settings') return handleAdminSettingsPage(req, res, url);
      let m = /^\/car\/(\d+)$/.exec(p);
      if (m) return handleCar(req, res, url, Number(m[1]));
      m = /^\/admin\/cars\/(\d+)\/edit$/.exec(p);
      if (m) return handleAdminEditForm(req, res, Number(m[1]));
      m = /^\/uploads\/([^/]+)$/.exec(p);
      if (m) return handleUploads(req, res, url, m[1]);
      if (p.startsWith('/assets/')) return handleStatic(req, res, url, p.slice('/assets/'.length));
      return html(res, 404, views.notFoundPage(dbm.getSettings(), originOf(req) + p));
    }

    if (method === 'POST') {
      if (p === '/admin/login') return await handleAdminLogin(req, res);
      if (p === '/admin/logout') return handleAdminLogout(req, res);
      if (p === '/admin/cars') return await handleAdminCreate(req, res);
      if (p === '/admin/settings') return await handleAdminSettingsSave(req, res);
      if (p === '/admin/password') return await handleAdminPassword(req, res);
      let m = /^\/admin\/cars\/(\d+)$/.exec(p);
      if (m) return await handleAdminUpdate(req, res, Number(m[1]));
      m = /^\/admin\/cars\/(\d+)\/status$/.exec(p);
      if (m) return await handleAdminStatus(req, res, Number(m[1]));
      m = /^\/admin\/cars\/(\d+)\/delete$/.exec(p);
      if (m) return await handleAdminDelete(req, res, Number(m[1]));
      m = /^\/admin\/photos\/(\d+)\/main$/.exec(p);
      if (m) return await handlePhotoMain(req, res, Number(m[1]));
      m = /^\/admin\/photos\/(\d+)\/delete$/.exec(p);
      if (m) return await handlePhotoDelete(req, res, Number(m[1]));
      return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
    }

    if (method === 'OPTIONS') {
      return send(res, 204, '', {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Max-Age': '86400',
      });
    }

    send(res, 405, 'Method not allowed', { 'Content-Type': 'text/plain; charset=utf-8' });
  } catch (err) {
    const status = err.status || 500;
    if (status === 413) return send(res, 413, 'الملفات كبيرة أوي. جرّب صور أصغر.', { 'Content-Type': 'text/plain; charset=utf-8' });
    console.error('[خطأ]', req.method, p, err);
    if (!res.headersSent) {
      const settings = (() => {
        try {
          return dbm.getSettings();
        } catch {
          return { showroom_name: 'المعرض' };
        }
      })();
      html(res, 500, views.notFoundPage({ ...settings, showroom_name: 'حصلت مشكلة' }, originOf(req) + p));
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`\n  الموقع شغال على: http://localhost:${PORT}`);
  console.log(`  لوحة التحكم:     http://localhost:${PORT}/admin`);
  console.log(`  قاعدة البيانات:  ${dbm.DB_FILE}\n`);
});

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT', () => server.close(() => process.exit(0)));

module.exports = server;
