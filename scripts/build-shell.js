'use strict';
/**
 * بناء «القشرة» الثابتة للموقع (HTML/CSS/JS) اللي بتتحط على GitHub Pages.
 * الصفحة بتفتح فورًا من غير سيرفر، وبعدين بتجيب بيانات العربيات من تطبيق Render
 * وترسم نفس صفحات الموقع بنفس القوالب والتصميم.
 *
 * الاستخدام: npm run shell
 */
const fs = require('node:fs');
const path = require('node:path');
const views = require('../src/views');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs');
const BASE = (process.env.BASE_PATH || '/elshamy-motors').replace(/\/+$/, '');
const API = (process.env.API_ORIGIN || 'https://elshamy-motors.onrender.com').replace(/\/+$/, '');

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

/** يحوّل util.js + views.js لملف واحد يشتغل في المتصفح بنفس الكود. */
function buildViewsBundle() {
  const util = fs.readFileSync(path.join(ROOT, 'src', 'util.js'), 'utf8');
  const viewsSrc = fs.readFileSync(path.join(ROOT, 'src', 'views.js'), 'utf8').replace(
    /require\(['"]\.\/util['"]\)/g,
    "require('util')"
  );
  return `/* نسخة المتصفح من قوالب الموقع — مولّدة تلقائيًا من src/util.js و src/views.js */
(function () {
  var defs = {}, cache = {};
  function define(name, fn) { defs[name] = fn; }
  function require(name) {
    if (cache[name]) return cache[name].exports;
    var m = { exports: {} };
    cache[name] = m;
    defs[name](m, m.exports, require);
    return m.exports;
  }
  define('util', function (module, exports, require) {
${util}
  });
  define('views', function (module, exports, require) {
${viewsSrc}
  });
  window.Views = require('views');
  window.Util = require('util');
})();
`;
}

function shellHtml({ title, description, logoMark }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0e141b">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ar_EG">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta name="format-detection" content="telephone=no">
<link rel="preload" href="${BASE}/assets/fonts/cairo-arabic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${BASE}/assets/fonts/cairo-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="${BASE}/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${BASE}/data/home.json" as="fetch" type="application/json" crossorigin>
<style>
  html { background: #0e141b; }
  body { margin: 0; background: #ffffff; font-family: 'Cairo', 'Noto Sans Arabic', system-ui, sans-serif; }
  /* شاشة التحميل */
  .boot {
    position: fixed; inset: 0; z-index: 9999; display: grid; place-items: center;
    background: radial-gradient(120% 120% at 50% 0%, #1a2330 0%, #0e141b 62%, #0b1015 100%);
    color: #fff; opacity: 0; transition: opacity 260ms ease; pointer-events: none;
  }
  .boot.is-visible { opacity: 1; pointer-events: auto; }
  .boot__inner { text-align: center; padding: 0 28px; transform: translateY(-2vh); }
  .boot__logo {
    width: 74px; height: 74px; margin: 0 auto 18px; border-radius: 20px; overflow: hidden;
    background: #b31f2f; display: grid; place-items: center;
    box-shadow: 0 18px 40px -18px rgba(179, 31, 47, 0.9);
  }
  .boot__logo img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .boot__name { font-size: 1.42rem; font-weight: 800; letter-spacing: 0.01em; }
  .boot__sub { margin-top: 6px; font-size: 0.92rem; color: rgba(255, 255, 255, 0.62); }
  .boot__bar {
    position: relative; width: 168px; height: 3px; margin: 22px auto 0; border-radius: 999px;
    background: rgba(255, 255, 255, 0.13); overflow: hidden;
  }
  .boot__bar span {
    position: absolute; inset: 0; width: 40%; border-radius: 999px;
    background: linear-gradient(90deg, #b31f2f, #e0452b);
    animation: bootSlide 1.15s cubic-bezier(0.45, 0, 0.55, 1) infinite;
  }
  @keyframes bootSlide {
    0% { transform: translateX(160%); }
    100% { transform: translateX(-260%); }
  }
  .boot__hint { margin-top: 14px; font-size: 0.76rem; color: rgba(255, 255, 255, 0.38); }
  @media (prefers-reduced-motion: reduce) {
    .boot__bar span { animation-duration: 2.6s; }
  }
  /* المحتوى بيدخل بنعومة بعد ما البيانات توصل */
  #root { opacity: 0; transition: opacity 320ms ease; }
  #root.is-ready { opacity: 1; }
  .boot-error { max-width: 420px; margin: 18vh auto; text-align: center; padding: 0 24px; color: #1c2530; }
  .boot-error h1 { font-size: 1.1rem; margin: 0 0 8px; }
  .boot-error p { color: #6b7683; font-size: 0.9rem; margin: 0 0 18px; }
  .boot-error button {
    font: inherit; font-weight: 700; color: #fff; background: #b31f2f; border: 0; border-radius: 12px;
    padding: 11px 22px; cursor: pointer;
  }
</style>
<link rel="stylesheet" href="${BASE}/assets/site.css">
</head>
<body class="page-home">
<div class="boot" id="boot" role="status" aria-live="polite">
  <div class="boot__inner">
    <div class="boot__logo">${logoMark}</div>
    <div class="boot__name">الشامي موتورز</div>
    <div class="boot__sub">بنجهّز العربيات…</div>
    <div class="boot__bar"><span></span></div>
    <div class="boot__hint">لحظات وتلاقي كل العربيات والأسعار</div>
  </div>
</div>
<div id="root"></div>
<script>window.SITE_BASE = ${JSON.stringify(BASE)}; window.SITE_API = ${JSON.stringify(API)};</script>
<script src="${BASE}/assets/views.js" defer></script>
<script src="${BASE}/assets/site.js" defer></script>
<script src="${BASE}/assets/static.js" defer></script>
<script src="${BASE}/assets/shell.js" defer></script>
</body>
</html>
`;
}

function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
  for (const file of ['site.css', 'site.js', 'static.js', 'no-photo.svg', 'shell.js']) {
    fs.copyFileSync(path.join(ROOT, 'public', 'assets', file), path.join(OUT, 'assets', file));
  }
  copyDir(path.join(ROOT, 'public', 'fonts'), path.join(OUT, 'assets', 'fonts'));
  fs.copyFileSync(path.join(ROOT, 'public', 'favicon.svg'), path.join(OUT, 'favicon.svg'));
  fs.writeFileSync(path.join(OUT, 'assets', 'views.js'), buildViewsBundle());

  // لوجو المعرض للشاشة الأولى — من غير ما نلمس السيرفر
  const logo = path.join(ROOT, 'uploads', 'logo-elshamy.jpg');
  let logoMark = views.logoSvg(74).replace(/width="74" height="74"/, 'width="74" height="74" style="width:74px;height:74px"');
  if (fs.existsSync(logo)) {
    fs.copyFileSync(logo, path.join(OUT, 'assets', 'logo.jpg'));
    logoMark = `<img src="${BASE}/assets/logo.jpg" alt="الشامي موتورز" width="74" height="74">`;
  }

  const title = 'الشامي موتورز — زيرو ومستعمل وتقسيط في المقطم';
  const description = 'معرض الشامي موتورز في المقطم — عربيات زيرو ومستعمل، أسعار ومواصفات كاملة، ومعاينة في المعرض.';

  fs.writeFileSync(path.join(OUT, 'index.html'), shellHtml({ title, description, logoMark }));
  // أي لينك جوه الموقع (زي /car/14) بيرجع لنفس القشرة
  fs.writeFileSync(path.join(OUT, '404.html'), shellHtml({ title, description, logoMark }));
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /admin\n');

  console.log(`\n  القشرة الثابتة جاهزة في docs/ (${(fs.statSync(path.join(OUT, 'index.html')).size / 1024).toFixed(1)} KB)`);
  console.log(`  الموقع: ${BASE}/   |   البيانات: ${API}\n`);
}

main();
