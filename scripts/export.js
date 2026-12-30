'use strict';
/**
 * تصدير الموقع العام كملفات ثابتة (HTML/CSS/صور) لمجلد docs/
 * الاستخدام:  npm run export
 * المتغيرات الاختيارية:
 *   BASE_PATH     مسار الموقع على الاستضافة (افتراضي /elshamy-motors)
 *   PUBLIC_ORIGIN أصل الدومين (افتراضي https://omarabdelaziz2040-ops.github.io)
 *   PORT          بورت السيرفر المؤقت (افتراضي 3987)
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs');
const PORT = Number(process.env.PORT || 3987);
const BASE = (process.env.BASE_PATH || '/elshamy-motors').replace(/\/+$/, '');
const ORIGIN = (process.env.PUBLIC_ORIGIN || 'https://omarabdelaziz2040-ops.github.io').replace(/\/+$/, '');
const PUBLIC_URL = ORIGIN + BASE;
const ADMIN_URL = (process.env.ADMIN_URL || 'https://elshamy-motors.onrender.com').replace(/\/+$/, '');
const LOCAL = `http://127.0.0.1:${PORT}`;

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

function rewriteHtml(html) {
  let out = html;
  out = out.split(LOCAL).join(PUBLIC_URL);
  // كل المسارات المطلقة تتحول لمسار الموقع على الاستضافة
  out = out.replace(/(href|src|action)="\/(?!\/)/g, `$1="${BASE}/`);
  // صفحات العربيات تبقى مجلدات فيها index.html
  out = out.replace(new RegExp(`${BASE}/car/(\\d+)"`, 'g'), `${BASE}/car/$1/"`);
  // لوحة التحكم تفضل على تطبيق Render (الصفحات العامة بس هي الثابتة)
  out = out.replace(new RegExp(`${BASE}/admin`, 'g'), `${ADMIN_URL}/admin`);
  // سكربت الفلترة الثابتة + شيل زر «مزيد» لو موجود
  out = out.replace('</body>', `<script src="${BASE}/assets/static.js" defer></script>\n</body>`);
  return out;
}

function rewriteCss(css) {
  return css.replace(/url\((['"]?)\//g, (_m, q) => `url(${q}${BASE}/`);
}

async function getText(pathname) {
  const res = await fetch(LOCAL + pathname);
  const text = await res.text();
  return { status: res.status, text };
}

function waitForServer(child) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    let done = false;
    const tick = async () => {
      if (done) return;
      try {
        const res = await fetch(LOCAL + '/', { signal: AbortSignal.timeout(2000) });
        if (res.ok) {
          done = true;
          return resolve();
        }
      } catch {
        /* لسه بيقوم */
      }
      if (Date.now() - started > 30000) {
        done = true;
        child.kill('SIGKILL');
        return reject(new Error('السيرفر ماردش في الوقت المناسب'));
      }
      setTimeout(tick, 250);
    };
    tick();
  });
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  const child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });

  try {
    await waitForServer(child);

    const home = await getText('/');
    if (home.status !== 200) throw new Error('الصفحة الرئيسية رجّعت ' + home.status);
    fs.writeFileSync(path.join(OUT, 'index.html'), rewriteHtml(home.text));

    const ids = Array.from(new Set(Array.from(home.text.matchAll(/\/car\/(\d+)/g)).map((m) => m[1])));
    let carCount = 0;
    for (const id of ids) {
      const page = await getText('/car/' + id);
      if (page.status !== 200) continue;
      const dir = path.join(OUT, 'car', id);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), rewriteHtml(page.text));
      carCount++;
    }

    const missing = await getText('/__not_found__');
    fs.writeFileSync(path.join(OUT, '404.html'), rewriteHtml(missing.text));

    // الأصول
    copyDir(path.join(ROOT, 'public', 'assets'), path.join(OUT, 'assets'));
    copyDir(path.join(ROOT, 'public', 'fonts'), path.join(OUT, 'assets', 'fonts'));
    copyDir(path.join(ROOT, 'uploads'), path.join(OUT, 'uploads'));
    fs.copyFileSync(path.join(ROOT, 'public', 'favicon.svg'), path.join(OUT, 'favicon.svg'));

    for (const file of ['site.css', 'admin.css']) {
      const p = path.join(OUT, 'assets', file);
      if (fs.existsSync(p)) fs.writeFileSync(p, rewriteCss(fs.readFileSync(p, 'utf8')));
    }

    // ملفات مساعدة
    fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
    fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${PUBLIC_URL}/sitemap.xml\n`);
    const urls = [`${PUBLIC_URL}/`].concat(ids.map((id) => `${PUBLIC_URL}/car/${id}/`));
    fs.writeFileSync(
      path.join(OUT, 'sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${u}</loc></url>`)
        .join('\n')}\n</urlset>\n`
    );

    console.log(`\n  تم التصدير: ${carCount} صفحة عربية + الصفحة الرئيسية`);
    console.log(`  المجلد: ${path.relative(ROOT, OUT)}/`);
    console.log(`  العنوان: ${PUBLIC_URL}/\n`);
  } finally {
    child.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('فشل التصدير:', err.message);
  process.exit(1);
});
