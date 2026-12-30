'use strict';
/**
 * بياخد نسخة من بيانات العربيات وصورها من تطبيق Render ويحطها في docs/
 * عشان الموقع العام يبقى ثابت بالكامل على GitHub Pages.
 *
 * الاستخدام: npm run snapshot
 *   API_ORIGIN  عنوان التطبيق (افتراضي https://elshamy-motors.onrender.com)
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs');
const API = (process.env.API_ORIGIN || 'https://elshamy-motors.onrender.com').replace(/\/+$/, '');

async function getJSON(pathname) {
  const res = await fetch(API + pathname, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`${pathname} → HTTP ${res.status}`);
  return res.json();
}

async function getBinary(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'uploads'), { recursive: true });

  const home = await getJSON('/api/home');
  fs.writeFileSync(path.join(OUT, 'data', 'home.json'), JSON.stringify(home));

  const ids = Array.from(new Set(home.cars.concat(home.sold || []).map((c) => c.id)));
  const photos = new Set();
  if (home.settings && home.settings.logo) photos.add(home.settings.logo);
  if (home.settings && home.settings.hero_image) photos.add(home.settings.hero_image);
  for (const car of home.cars.concat(home.sold || [])) {
    if (car.main_photo) photos.add(car.main_photo);
  }

  let carPages = 0;
  for (const id of ids) {
    const car = await getJSON('/api/car/' + id);
    fs.writeFileSync(path.join(OUT, 'data', `car-${id}.json`), JSON.stringify(car));
    for (const p of car.photos || []) if (p.filename) photos.add(p.filename);
    carPages++;
  }

  let downloaded = 0;
  for (const name of photos) {
    const target = path.join(OUT, 'uploads', name);
    if (fs.existsSync(target) && fs.statSync(target).size > 0) continue;
    const buf = await getBinary(`${API}/uploads/${encodeURIComponent(name)}`);
    fs.writeFileSync(target, buf);
    downloaded++;
  }

  const bytes = fs.readdirSync(path.join(OUT, 'uploads')).reduce((sum, f) => sum + fs.statSync(path.join(OUT, 'uploads', f)).size, 0);
  console.log(`\n  نسخة البيانات جاهزة: ${ids.length} عربية (${carPages} صفحة)، ${photos.size} صورة (${(bytes / 1024 / 1024).toFixed(1)} ميجا، تنزيل جديد ${downloaded})`);
}

main().catch((err) => {
  console.error('فشل أخذ النسخة:', err.message);
  process.exit(1);
});
