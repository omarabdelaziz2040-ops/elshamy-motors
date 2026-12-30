/* نسخة المتصفح من قوالب الموقع — مولّدة تلقائيًا من src/util.js و src/views.js */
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
'use strict';
/** دوال تنسيق مشتركة بين الصفحات. */

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const nf = new Intl.NumberFormat('en-US');

function money(value, currency = 'جنيه') {
  const n = Number(value) || 0;
  return `${nf.format(n)} ${currency}`;
}

function num(value) {
  return nf.format(Number(value) || 0);
}

function shortMoney(value) {
  const n = Number(value) || 0;
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return (m % 1 === 0 ? m.toFixed(0) : m.toFixed(2).replace(/0$/, '')) + ' مليون';
  }
  if (n >= 1000) return Math.round(n / 1000) + ' ألف';
  return String(n);
}

const TRANSMISSIONS = { automatic: 'أوتوماتيك', manual: 'مانيوال' };
const FUELS = { petrol: 'بنزين', diesel: 'ديزل', hybrid: 'هايبرد', electric: 'كهرباء', gas: 'غاز طبيعي' };
const BODIES = {
  sedan: 'سيدان', hatchback: 'هاتشباك', suv: 'SUV', pickup: 'بيك أب', van: 'فان', coupe: 'كوبيه', moto: 'موتوسيكل',
};

function transmissionLabel(v) {
  return TRANSMISSIONS[v] || 'أوتوماتيك';
}
function fuelLabel(v) {
  return FUELS[v] || 'بنزين';
}
function bodyLabel(v) {
  return BODIES[v] || '';
}

function carTitle(car) {
  const parts = [car.make, car.model, car.trim, car.year].filter((x) => x !== null && x !== undefined && x !== '');
  return parts.join(' ');
}

function carName(car) {
  return [car.make, car.model, car.trim].filter(Boolean).join(' ');
}

/** السعر رقم ولا «عند الاتصال» */
function hasPrice(car) {
  return car.price !== null && car.price !== undefined && car.price !== '';
}

function priceLabel(car, currency = 'جنيه') {
  return hasPrice(car) ? money(car.price, currency) : 'السعر عند الاتصال';
}

function hasDown(car) {
  return Boolean(car.down_type) && car.down_value !== null && car.down_value !== undefined;
}

/** «مقدم 10%» أو «مقدم 500,000 جنيه» */
function downLabel(car, currency = 'جنيه') {
  if (!hasDown(car)) return '';
  if (car.down_type === 'percent') return `مقدم ${num(car.down_value)}%`;
  return `مقدم ${money(car.down_value, currency)}`;
}

function hasFinance(car) {
  return Boolean(
    car.finance_rate !== null && car.finance_rate !== undefined && car.finance_rate !== '' &&
    car.finance_years && car.price
  );
}

/** القسط الشهري بطريقة الفايدة الثابتة: (السعر - المقدم) × (1 + الفايدة × السنين) ÷ (السنين × 12) */
function monthlyInstalment(price, down, ratePct, years) {
  const financed = Math.max(Number(price) - Number(down), 0);
  const total = financed * (1 + (Number(ratePct) / 100) * Number(years));
  return { financed, total, monthly: total / (Number(years) * 12) };
}

function conditionLabel(car) {
  return car.condition === 'new' ? 'زيرو' : 'مستعمل';
}

function carMessage(car, settings) {
  const name = carName(car) + (car.year ? ` ${car.year}` : '');
  const price = hasPrice(car) ? ` بسعر ${money(car.price, settings.currency)}` : '';
  const down = hasDown(car) ? ` (${downLabel(car, settings.currency)})` : '';
  return (
    `السلام عليكم، شفت ${name} على موقع ${settings.showroom_name} (كود ${car.code})${price}${down}.` +
    ` ممكن أعرف السعر والتفاصيل وأزور المعرض؟`
  );
}

function waLink(phone, text) {
  const p = String(phone || '').replace(/[^\d]/g, '');
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}

function timeAgo(iso) {
  const then = new Date(iso).getTime();
  if (!then) return '';
  const diff = Date.now() - then;
  const day = 86400000;
  if (diff < 60000) return 'دلوقتي';
  if (diff < 3600000) return `من ${Math.floor(diff / 60000)} دقيقة`;
  if (diff < day) return `من ${Math.floor(diff / 3600000)} ساعة`;
  if (diff < day * 30) return `من ${Math.floor(diff / day)} يوم`;
  return new Date(iso).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
}

function dateLabel(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** بناء رابط نسبي مع الحفاظ على الفلاتر الحالية. */
function withParams(base, params, overrides = {}) {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, ...overrides })) {
    if (v === '' || v === null || v === undefined || v === 'all') continue;
    usp.set(k, String(v));
  }
  const qs = usp.toString();
  return qs ? `${base}?${qs}` : base;
}

module.exports = {
  esc,
  money,
  num,
  shortMoney,
  nf,
  transmissionLabel,
  fuelLabel,
  bodyLabel,
  carTitle,
  carName,
  carMessage,
  hasPrice,
  priceLabel,
  downLabel,
  hasDown,
  hasFinance,
  monthlyInstalment,
  conditionLabel,
  waLink,
  timeAgo,
  dateLabel,
  withParams,
  TRANSMISSIONS,
  FUELS,
  BODIES,
};

  });
  define('views', function (module, exports, require) {
'use strict';
/** صفحات الموقع العامة. */
const {
  esc,
  money,
  num,
  shortMoney,
  transmissionLabel,
  fuelLabel,
  bodyLabel,
  carTitle,
  carName,
  hasPrice,
  priceLabel,
  downLabel,
  hasDown,
  hasFinance,
  monthlyInstalment,
  conditionLabel,
  waLink,
  carMessage,
  timeAgo,
  dateLabel,
  withParams,
} = require('util');

const PRICE_STEPS = [0, 400000, 600000, 800000, 1000000, 1500000, 2000000, 3000000, 4000000, 6000000];

function logoSvg(size = 40) {
  return `<svg class="brand-mark" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true" focusable="false">
    <rect x="0" y="0" width="40" height="40" rx="11" fill="currentColor"/>
    <text x="20" y="28.5" text-anchor="middle" font-family="Cairo, sans-serif" font-size="23" font-weight="800" fill="#fff">ص</text>
    <circle cx="32.5" cy="7.5" r="3.4" fill="#E0452B"/>
  </svg>`;
}

function brandMark(settings, size = 42) {
  if (settings.logo) {
    return `<img class="brand-logo" src="/uploads/${esc(settings.logo)}" alt="${esc(settings.showroom_name)}" width="${size}" height="${size}" style="width:${size}px;height:${size}px">`;
  }
  return logoSvg(size);
}

function head({ title, description, canonical, css = '/assets/site.css', jsonld = '', themeColor = '#101720' }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="${themeColor}">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ar_EG">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta name="format-detection" content="telephone=no">
<link rel="preload" href="/assets/fonts/cairo-arabic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/cairo-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${css}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${jsonld}
</head>`;
}

function header(settings, { active = '', transparent = false } = {}) {
  const wa = waLink(settings.whatsapp, `السلام عليكم، عايز أستفسر عن العربيات المتاحة في ${settings.showroom_name}`);
  return `<header class="site-header${transparent ? ' site-header--onDark' : ''}" data-header>
  <div class="wrap header-inner">
    <a class="brand" href="/" aria-label="${esc(settings.showroom_name)} — الرئيسية">
      ${brandMark(settings, 42)}
      <span class="brand-text">
        <span class="brand-name">${esc(settings.showroom_name)}</span>
        <span class="brand-sub">زيرو ومستعمل وتقسيط</span>
      </span>
    </a>
    <nav class="nav" aria-label="التنقل الرئيسي">
      <a href="/" class="${active === 'home' ? 'is-active' : ''}">الرئيسية</a>
      <a href="/#stock" class="${active === 'stock' ? 'is-active' : ''}">العربيات المتاحة</a>
      <a href="/#about" class="${active === 'about' ? 'is-active' : ''}">عن المعرض</a>
      <a href="/#contact" class="${active === 'contact' ? 'is-active' : ''}">تواصل معنا</a>
    </nav>
    <div class="header-actions">
      <a class="btn btn--wa btn--sm header-wa" href="${wa}" target="_blank" rel="noopener">
        ${waIcon(18)} <span>واتساب</span>
      </a>
      <button class="icon-btn nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="mobileNav" aria-label="القائمة">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
    </div>
  </div>
  <div class="mobile-nav" id="mobileNav" hidden>
    <a href="/">الرئيسية</a>
    <a href="/#stock">العربيات المتاحة</a>
    <a href="/#about">عن المعرض</a>
    <a href="/#contact">تواصل معنا</a>
    <a class="mobile-nav__call" href="tel:+${esc(String(settings.phone).replace(/\D/g, ''))}">${phoneIcon(18)} اتصل بينا</a>
  </div>
</header>`;
}

function waIcon(size = 20) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.83 9.83 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.11.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.8-.23-.09-.39-.13-.56.12-.16.25-.64.8-.79.97-.14.16-.29.18-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.12.17 1.73 2.65 4.2 3.71.59.25 1.05.4 1.4.51.59.19 1.13.16 1.55.1.47-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.14-1.18-.06-.11-.22-.17-.47-.29Z"/></svg>`;
}

function phoneIcon(size = 18) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2.5 2.5 0 0 1-2.7 2.5A16.5 16.5 0 0 1 4 5.7 2.5 2.5 0 0 1 6.5 3Z"/></svg>`;
}

function footer(settings, { total = 0 } = {}) {
  const tel = `+${String(settings.phone).replace(/\D/g, '')}`;
  return `<footer class="site-footer" id="contact">
  <div class="wrap footer-grid">
    <div class="footer-brand">
      <div class="brand brand--footer">
        ${brandMark(settings, 44)}
        <span class="brand-text">
          <span class="brand-name">${esc(settings.showroom_name)}</span>
          <span class="brand-sub">زيرو ومستعمل وتقسيط</span>
        </span>
      </div>
      <p class="footer-tagline">${esc(settings.tagline)}</p>
      <a class="btn btn--wa btn--sm" href="${waLink(settings.whatsapp, 'السلام عليكم، عايز أستفسر عن عربية')}" target="_blank" rel="noopener">${waIcon(17)} كلّمنا واتساب</a>
    </div>
    <div class="footer-col">
      <h4>المعرض</h4>
      <p>${esc(settings.address)}</p>
      ${settings.map_url ? `<p><a href="${esc(settings.map_url)}" target="_blank" rel="noopener">افتح الموقع على الخريطة ↗</a></p>` : ''}
      ${settings.hours ? `<p class="footer-hours">${esc(settings.hours)}</p>` : ''}
    </div>
    <div class="footer-col">
      <h4>تواصل</h4>
      <p><a href="tel:${esc(tel)}" dir="ltr">${esc(settings.phone)}</a></p>
      ${settings.instagram ? `<p><a href="https://instagram.com/${esc(String(settings.instagram).replace('@', ''))}" target="_blank" rel="noopener" dir="ltr">${esc(settings.instagram)}</a></p>` : ''}
      <p><a href="/#stock">العربيات المتاحة (${num(total)})</a></p>
      <p><a href="/admin/login" rel="nofollow">لوحة تحكم المعرض</a></p>
    </div>
  </div>
  <div class="wrap footer-bottom">
    <span>© ${new Date().getFullYear()} ${esc(settings.showroom_name)}. كل الحقوق محفوظة.</span>
    <span class="footer-note">الأسعار والمواصفات المعروضة للتسهيل فقط، والسعر النهائي بيتأكد في المعرض.</span>
  </div>
</footer>`;
}

/* ------------------------------ كارت العربية ----------------------------- */

function carCard(car, settings, { compact = false } = {}) {
  const sold = car.status === 'sold';
  const img = car.main_photo ? `/uploads/${esc(car.main_photo)}` : '/assets/no-photo.svg';
  const href = `/car/${car.id}`;
  const dataAttrs = [
    `data-make="${esc(car.make || '')}"`,
    `data-model="${esc(car.model || '')}"`,
    `data-year="${esc(car.year || '')}"`,
    `data-price="${hasPrice(car) ? Number(car.price) : ''}"`,
    `data-km="${car.km === null || car.km === undefined ? '' : Number(car.km)}"`,
    `data-cond="${esc(car.condition || '')}"`,
    `data-trans="${esc(car.transmission || '')}"`,
    `data-fuel="${esc(car.fuel || '')}"`,
    `data-body="${esc(car.body_type || '')}"`,
    `data-created="${esc(car.created_at || '')}"`,
    `data-title="${esc(`${carTitle(car)} ${car.code || ''}`)}"`,
  ].join(' ');
  return `<article class="card${sold ? ' card--sold' : ''}" ${dataAttrs}>
  <a class="card-media" href="${href}" aria-label="${esc(carTitle(car))}">
    <img src="${img}" alt="${esc(carTitle(car))}" width="1200" height="800" loading="lazy" decoding="async">
    ${sold ? '<span class="stamp">تم البيع</span>' : ''}
    <span class="card-tags">
      ${car.year ? `<span class="card-year">${esc(car.year)}</span>` : ''}
      <span class="card-cond${car.condition === 'new' ? ' card-cond--new' : ''}">${esc(conditionLabel(car))}</span>
    </span>
    ${car.photo_count > 1 ? `<span class="card-photos">${photoIcon(13)} ${num(car.photo_count)}</span>` : ''}
  </a>
  <div class="card-body">
    <div class="card-top">
      <h3 class="card-title"><a href="${href}">${esc(carName(car))}</a></h3>
      <div class="card-money">
        ${hasPrice(car)
          ? `<div class="card-price">${num(car.price)}<span>${esc(settings.currency)}</span></div>`
          : `<div class="card-ask">السعر عند الاتصال</div>`}
        ${hasDown(car) ? `<div class="card-down">${esc(downLabel(car, settings.currency))}</div>` : ''}
      </div>
    </div>
    <ul class="card-specs">
      ${car.km !== null && car.km !== undefined ? `<li>${num(car.km)} كم</li>` : ''}
      <li>${esc(transmissionLabel(car.transmission))}</li>
      <li>${esc(fuelLabel(car.fuel))}</li>
      ${car.engine_cc ? `<li>${num(car.engine_cc)} سي سي</li>` : ''}
      ${car.area ? `<li class="spec-area">${pinIcon(12)} ${esc(car.area)}</li>` : ''}
    </ul>
    <div class="card-foot">
      <a class="card-link" href="${href}">شوف التفاصيل <span aria-hidden="true">←</span></a>
      <a class="btn btn--wa btn--xs" href="${waLink(settings.whatsapp, carMessage(car, settings))}" target="_blank" rel="noopener">${waIcon(15)} ${hasPrice(car) ? 'واتساب' : 'تواصل معنا'}</a>
    </div>
  </div>
</article>`;
}

function pinIcon(size = 12) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline;vertical-align:-1px"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>`;
}

function photoIcon(size = 14) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 4.5-4.5a2 2 0 0 1 2.8 0L20 20"/></svg>`;
}

/* -------------------------------- الفلاتر -------------------------------- */

function option(value, label, selected) {
  return `<option value="${esc(value)}"${String(value) === String(selected) ? ' selected' : ''}>${esc(label)}</option>`;
}

function filtersBar(filters, facets, resultCount) {
  const activeCount = ['make', 'model', 'minPrice', 'maxPrice', 'minYear', 'maxYear', 'transmission', 'condition', 'fuel', 'q'].filter(
    (k) => filters[k] !== undefined && filters[k] !== '' && filters[k] !== null
  ).length;

  const chips = [];
  if (filters.q) chips.push(['q', `بحث: ${filters.q}`]);
  if (filters.make) chips.push(['make', filters.make]);
  if (filters.model) chips.push(['model', filters.model]);
  if (filters.fuel) chips.push(['fuel', fuelLabel(filters.fuel)]);
  if (filters.minPrice || filters.maxPrice) {
    const from = filters.minPrice ? `من ${shortMoney(filters.minPrice)}` : '';
    const to = filters.maxPrice ? `لـ ${shortMoney(filters.maxPrice)}` : '';
    chips.push(['price', [from, to].filter(Boolean).join(' ')]);
  }
  if (filters.minYear) chips.push(['minYear', `من ${filters.minYear}`]);
  if (filters.maxYear) chips.push(['maxYear', `لـ ${filters.maxYear}`]);
  if (filters.transmission) chips.push(['transmission', transmissionLabel(filters.transmission)]);
  if (filters.condition) chips.push(['condition', filters.condition === 'new' ? 'زيرو' : 'مستعمل']);

  const priceFrom = PRICE_STEPS.map((p) => option(p, p === 0 ? 'أي سعر' : `${shortMoney(p)} جنيه`, filters.minPrice ?? ''));
  const priceTo = PRICE_STEPS.filter((p) => p > 0).map((p) => option(p, `${shortMoney(p)} جنيه`, filters.maxPrice ?? ''));
  const years = facets.years || [];
  const yearFrom = years.map((y) => option(y, y, filters.minYear ?? ''));
  const yearTo = years.map((y) => option(y, y, filters.maxYear ?? ''));
  const makes = facets.makes.map((m) => option(m.make, `${m.make} (${m.n})`, filters.make ?? ''));

  return `<section class="filters" id="filters" aria-label="فلترة العربيات">
  <form method="get" action="/#stock" data-filter-form>
    <input type="hidden" name="status" value="${esc(filters.status || 'available')}">
    <div class="filters-main">
      <label class="search">
        <span class="sr-only">ابحث بالماركة أو الموديل</span>
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" name="q" value="${esc(filters.q || '')}" placeholder="دوّر بالماركة أو الموديل…" autocomplete="off">
      </label>
      <label class="sort">
        <span class="sr-only">ترتيب</span>
        <select name="sort" data-autosubmit>
          ${option('newest', 'الأحدث', filters.sort || 'newest')}
          ${option('price_asc', 'الأرخص أولاً', filters.sort)}
          ${option('price_desc', 'الأغلى أولاً', filters.sort)}
          ${option('km_asc', 'أقل عداد', filters.sort)}
        </select>
      </label>
      <button class="btn btn--ghost filters-toggle" type="button" data-filters-toggle aria-expanded="false" aria-controls="filtersMore">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"/></svg>
        فلترة${activeCount ? `<span class="count-badge">${activeCount}</span>` : ''}
      </button>
    </div>

    <div class="filters-more" id="filtersMore" data-filters-more>
      <div class="field">
        <span class="field-label">الماركة</span>
        <select name="make" data-autosubmit>${option('', 'كل الماركات', filters.make ?? '')}${makes.join('')}</select>
      </div>
      <div class="field field--range">
        <span class="field-label">السعر (جنيه)</span>
        <div class="range-row">
          <select name="minPrice" data-autosubmit aria-label="أقل سعر">${priceFrom.join('')}</select>
          <span class="range-dash">–</span>
          <select name="maxPrice" data-autosubmit aria-label="أعلى سعر">${option('', 'أي سعر', filters.maxPrice ?? '')}${priceTo.join('')}</select>
        </div>
      </div>
      <div class="field field--range">
        <span class="field-label">سنة الصنع</span>
        <div class="range-row">
          <select name="minYear" data-autosubmit aria-label="من سنة">${option('', 'من', filters.minYear ?? '')}${yearFrom.join('')}</select>
          <span class="range-dash">–</span>
          <select name="maxYear" data-autosubmit aria-label="إلى سنة">${option('', 'إلى', filters.maxYear ?? '')}${yearTo.join('')}</select>
        </div>
      </div>
      <div class="field">
        <span class="field-label">الوقود</span>
        <select name="fuel" data-autosubmit>
          ${option('', 'الكل', filters.fuel ?? '')}
          ${(facets.fuels || []).map((f) => option(f.fuel, fuelLabel(f.fuel), filters.fuel ?? '')).join('')}
        </select>
      </div>
      <div class="field">
        <span class="field-label">الحالة</span>
        <div class="segmented" role="group">
          <label><input type="radio" name="condition" value="" ${!filters.condition ? 'checked' : ''} data-autosubmit><span>الكل</span></label>
          <label><input type="radio" name="condition" value="new" ${filters.condition === 'new' ? 'checked' : ''} data-autosubmit><span>زيرو</span></label>
          <label><input type="radio" name="condition" value="used" ${filters.condition === 'used' ? 'checked' : ''} data-autosubmit><span>مستعمل</span></label>
        </div>
      </div>
      <div class="field">
        <span class="field-label">ناقل الحركة</span>
        <div class="segmented" role="group">
          <label><input type="radio" name="transmission" value="" ${!filters.transmission ? 'checked' : ''} data-autosubmit><span>الكل</span></label>
          <label><input type="radio" name="transmission" value="automatic" ${filters.transmission === 'automatic' ? 'checked' : ''} data-autosubmit><span>أوتوماتيك</span></label>
          <label><input type="radio" name="transmission" value="manual" ${filters.transmission === 'manual' ? 'checked' : ''} data-autosubmit><span>مانيوال</span></label>
        </div>
      </div>
      <div class="filters-submit">
        <button class="btn btn--primary" type="submit">اعرض النتائج</button>
      </div>
    </div>

    ${chips.length ? `<div class="active-filters">
      <span class="active-filters__label">فلتر شغّال:</span>
      ${chips.map(([k, label]) => `<a class="chip" href="${withParams('/', filters, k === 'price' ? { minPrice: '', maxPrice: '' } : { [k]: '' })}">${esc(label)} <span aria-hidden="true">×</span></a>`).join('')}
      <a class="chip chip--clear" href="/#stock">مسح الكل</a>
    </div>` : ''}
  </form>
  <p class="results-count" aria-live="polite">${resultCount ? `${num(resultCount)} عربية ${activeCount ? 'مطابقة لفلترك' : 'متاحة دلوقتي'}` : 'مفيش نتايج'}</p>
</section>`;
}

/* --------------------------------- الرئيسية -------------------------------- */

function homePage({ settings, cars, filters, facets, counts, sold, total, page, pages, canonical }) {
  const heroWa = waLink(settings.whatsapp, `السلام عليكم، عايز أستفسر عن العربيات المتاحة في ${settings.showroom_name}`);
  const grid = cars.length
    ? cars.map((c) => carCard(c, settings)).join('')
    : `<div class="empty">
        <div class="empty__icon">${photoIcon(30)}</div>
        <h3>مفيش عربية بالمواصفات دي</h3>
        <p>جرّب توسّع البحث شوية، أو كلّمنا واتساب وقولنا بتدوّر على إيه بالظبط.</p>
        <div class="empty__actions">
          <a class="btn btn--primary" href="/#stock">شوف كل العربيات</a>
          <a class="btn btn--wa" href="${heroWa}" target="_blank" rel="noopener">${waIcon(18)} كلّمنا</a>
        </div>
      </div>`;

  const pager =
    pages > 1
      ? `<nav class="pager" aria-label="تصفح الصفحات">
          ${page > 1 ? `<a class="btn btn--ghost btn--sm" href="${withParams('/', filters, { page: page - 1 })}#stock">السابق</a>` : ''}
          <span>صفحة ${num(page)} من ${num(pages)}</span>
          ${page < pages ? `<a class="btn btn--ghost btn--sm" href="${withParams('/', filters, { page: page + 1 })}#stock">التالي</a>` : ''}
        </nav>`
      : '';

  const soldBlock = sold.length
    ? `<section class="sold-strip">
        <div class="wrap">
          <div class="section-head">
            <h2>اتباعت من عندنا</h2>
            <p>عربيات لقيت أصحابها — لو بتدوّر على زيها كلّمنا.</p>
          </div>
          <div class="grid grid--sold">${sold.map((c) => carCard(c, settings)).join('')}</div>
        </div>
      </section>`
    : '';

  return `${head({
    title: `${settings.showroom_name} — زيرو ومستعمل وتقسيط في المقطم`,
    description: `${settings.tagline}. ${counts.available} عربية متاحة دلوقتي بأسعار ومواصفات كاملة، ومعاينة في المعرض.`,
    canonical,
  })}
<body class="page-home">
${header(settings, { active: 'home' })}
<main id="main">
  <section class="hero">
    <div class="hero__bg" aria-hidden="true"></div>
    <div class="wrap hero__inner">
      <div class="hero__text">
        <p class="eyebrow"><span class="dot"></span> معرض سيارات في المقطم — القاهرة</p>
        <h1>زيرو ومستعمل<br><span class="hero__accent">وتقسيط يوصلك</span></h1>
        <p class="hero__lead">عربيات زيرو بضمان الوكيل ومستعمل بحالة مختارة، في معرض الشامي موتورز بالمقطم. اتفرج على المتاح، وكلّمنا واتساب تعرف السعر والتفاصيل.</p>
        <div class="hero__cta">
          <a class="btn btn--primary btn--lg" href="#stock">شوف العربيات المتاحة</a>
          <a class="btn btn--wa btn--lg" href="${heroWa}" target="_blank" rel="noopener">${waIcon(20)} كلّمنا واتساب</a>
        </div>
        <dl class="hero__stats">
          <div><dt>عربيات متاحة</dt><dd>${num(counts.available)}</dd></div>
          <div><dt>زيرو</dt><dd>${num(counts.newCars || 0)}</dd></div>
          <div><dt>مستعمل</dt><dd>${num(counts.usedCars || 0)}</dd></div>
        </dl>
      </div>
      <div class="hero__card">
        ${settings.hero_image
          ? `<figure class="hero__photo">
              <img src="/uploads/${esc(settings.hero_image)}" alt="${esc(settings.showroom_name)}" width="900" height="1100" fetchpriority="high">
              <figcaption>${esc(settings.showroom_name)} — ${esc(settings.address)}</figcaption>
            </figure>`
          : cars[0]
            ? carCard(cars[0], settings)
            : ''}
      </div>
    </div>
  </section>

  <section class="stock" id="stock">
    <div class="wrap">
      <div class="section-head section-head--row">
        <div>
          <h2>العربيات المتاحة</h2>
          <p>كل عربية بصورة واحدة على الأقل، ومواصفات مكتوبة بالكامل.</p>
        </div>
      </div>
      ${filtersBar(filters, facets, total)}
      <div class="grid" id="grid">${grid}</div>
      ${pager}
    </div>
  </section>

  <section class="about" id="about">
    <div class="wrap about__inner">
      <div class="about__text">
        <p class="eyebrow eyebrow--dark"><span class="dot"></span> عن المعرض</p>
        <h2>بنبيع عربية، مش بنبيع كلام</h2>
        <p>${esc(settings.about)}</p>
        <ul class="about__list">
          <li><span class="tick" aria-hidden="true">✓</span> صور ومواصفات محدّثة من المعرض نفسه</li>
          <li><span class="tick" aria-hidden="true">✓</span> معاينة وتجربة قيادة قبل أي قرار</li>
          <li><span class="tick" aria-hidden="true">✓</span> أوراق وملكية بتتسلّم كاملة</li>
        </ul>
      </div>
      <div class="about__card">
        <h3>عايز تشوف العربية على الطبيعة؟</h3>
        <p>${esc(settings.address)}</p>
        <p class="about__hours">${esc(settings.hours)}</p>
        <div class="about__actions">
          <a class="btn btn--wa" href="${heroWa}" target="_blank" rel="noopener">${waIcon(18)} واتساب</a>
          <a class="btn btn--ghost" href="tel:+${esc(String(settings.phone).replace(/\D/g, ''))}">${phoneIcon(17)} اتصل</a>
        </div>
      </div>
    </div>
  </section>

  ${soldBlock}
</main>
${footer(settings, { total: counts.available })}
<script src="/assets/site.js" defer></script>
</body>
</html>`;
}

/* ------------------------------- صفحة العربية ------------------------------ */

function detailPage({ settings, car, photos, similar, canonical, origin }) {
  const sold = car.status === 'sold';
  const msg = sold
    ? `السلام عليكم، شفت ${car.make} ${car.model} ${car.year} (كود ${car.code}) على موقع ${settings.showroom_name} وكانت مكتوبة تم البيع. عندكم حاجة زيها؟`
    : carMessage(car, settings);
  const wa = waLink(settings.whatsapp, msg);
  const tel = `+${String(settings.phone).replace(/\D/g, '')}`;

  const gallery = photos.length
    ? photos
    : [{ filename: null }];

  const thumbs = photos.length > 1
    ? `<div class="gallery__thumbs" data-thumbs>
        ${photos
          .map(
            (p, i) => `<button type="button" class="gallery__thumb${i === 0 ? ' is-active' : ''}" data-index="${i}" aria-label="صورة ${i + 1}">
              <img src="/uploads/${esc(p.filename)}" alt="" width="160" height="110" loading="lazy"></button>`
          )
          .join('')}
      </div>`
    : '';

  const slides = gallery
    .map(
      (p, i) => `<figure class="gallery__slide" data-index="${i}">
        <img src="${p.filename ? '/uploads/' + esc(p.filename) : '/assets/no-photo.svg'}" alt="${esc(carTitle(car))}${photos.length > 1 ? ' — صورة ' + (i + 1) : ''}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} width="1200" height="800" decoding="async">
      </figure>`
    )
    .join('');

  const features = (car.features || '')
    .split(/[\n,،]+/)
    .map((f) => f.trim())
    .filter(Boolean);

  const specs = [
    ['الحالة', conditionLabel(car)],
    ['سنة الصنع', car.year || '—'],
    ['العداد', car.km !== null && car.km !== undefined ? (car.km === 0 ? 'زيرو' : `${num(car.km)} كم`) : '—'],
    ['ناقل الحركة', transmissionLabel(car.transmission)],
    ['الوقود', fuelLabel(car.fuel)],
    ['الموتور', car.engine_cc ? `${num(car.engine_cc)} سي سي` : '—'],
    ['اللون', car.color || '—'],
    ['المنطقة', car.area || '—'],
    ['نوع الجسم', bodyLabel(car.body_type) || '—'],
    ['عدد المقاعد', car.seats ? num(car.seats) : '—'],
  ];

  const jsonld = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Car',
    name: carTitle(car),
    vehicleModelDate: String(car.year),
    mileageFromOdometer: { '@type': 'QuantitativeValue', value: car.km, unitCode: 'KMT' },
    vehicleTransmission: transmissionLabel(car.transmission),
    fuelType: fuelLabel(car.fuel),
    color: car.color || undefined,
    sku: car.code,
    image: photos.length ? `${origin}/uploads/${photos[0].filename}` : undefined,
    offers: hasPrice(car)
      ? {
          '@type': 'Offer',
          price: car.price,
          priceCurrency: 'EGP',
          availability: sold ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
          seller: { '@type': 'AutoDealer', name: settings.showroom_name },
        }
      : undefined,
  }).replace(/</g, '\\u003c')}</script>`;

  return `${head({
    title: `${carTitle(car)}${hasPrice(car) ? ` — ${money(car.price, settings.currency)}` : ''} | ${settings.showroom_name}`,
    description: `${carTitle(car)} موديل ${car.year}، ${num(car.km)} كم، ${transmissionLabel(car.transmission)}. ${hasPrice(car) ? `السعر ${money(car.price, settings.currency)}.` : 'السعر عند الاتصال.'} ${settings.showroom_name}.`,
    canonical,
    jsonld,
  })}
<body class="page-car">
${header(settings, { active: 'stock' })}
<main id="main">
  <div class="wrap">
    <nav class="breadcrumb" aria-label="مسار التصفح">
      <a href="/">الرئيسية</a> <span aria-hidden="true">/</span>
      <a href="/#stock">العربيات</a> <span aria-hidden="true">/</span>
      <span aria-current="page">${esc(car.make)} ${esc(car.model)} ${esc(car.year)}</span>
    </nav>

    <div class="car-layout">
      <div class="car-gallery">
        <div class="gallery" data-gallery>
          <div class="gallery__track" data-gallery-track>${slides}</div>
          ${photos.length > 1 ? `<div class="gallery__dots" data-dots>${photos.map((_, i) => `<span class="${i === 0 ? 'is-active' : ''}"></span>`).join('')}</div>` : ''}
          ${sold ? '<span class="stamp stamp--lg">تم البيع</span>' : ''}
        </div>
        ${thumbs}
      </div>

      <div class="car-info">
        <div class="car-info__head">
          <div>
            <p class="car-code">كود ${esc(car.code)} · أضيفت ${esc(timeAgo(car.created_at))}</p>
            <h1>${esc(car.make)} ${esc(car.model)}${car.trim ? ' ' + esc(car.trim) : ''} ${car.year ? `<span class="car-year">${esc(car.year)}</span>` : ''}</h1>
          </div>
          <span class="status ${sold ? 'status--sold' : 'status--live'}">${sold ? 'تم البيع' : 'متاحة'}</span>
        </div>

        ${hasPrice(car)
          ? `<div class="car-price"><strong>${num(car.price)}</strong> <span>${esc(settings.currency)}</span></div>`
          : `<div class="car-ask">
              <div class="car-ask__text">
                <strong>السعر عند الاتصال</strong>
                <span>كلّمنا واتساب ونقولك السعر والتفاصيل على طول</span>
              </div>
              <a class="btn btn--wa" href="${wa}" target="_blank" rel="noopener">${waIcon(18)} تواصل معنا</a>
            </div>`}
        ${hasDown(car)
          ? `<div class="car-down">
              <span class="car-down__label">${car.down_type === 'percent' ? 'المقدم' : 'المقدم'}</span>
              <strong>${car.down_type === 'percent' ? num(car.down_value) + '%' : num(car.down_value) + ' ' + esc(settings.currency)}</strong>
              <span class="car-down__note">والباقي تقسيط على أقساط شهرية — اسألنا عن القسط</span>
              <a class="btn btn--ghost btn--sm" href="${wa}" target="_blank" rel="noopener">اسأل عن القسط</a>
            </div>`
          : ''}

        <div class="car-cta">
          <a class="btn btn--wa btn--lg btn--block" href="${wa}" target="_blank" rel="noopener">${waIcon(20)} ${sold ? 'اسأل عن عربية زيها' : 'كلّمنا واتساب عن العربية دي'}</a>
          <a class="btn btn--ghost btn--lg btn--block" href="tel:${esc(tel)}">${phoneIcon(18)} اتصل بالمعرض</a>
        </div>
        <p class="car-cta__hint">الرسالة بتوصل للمعرض وفيها كود العربية، فمش هتحتاج تشرح بتتكلم عن أنهي واحدة.</p>

        ${financeBlock(car, settings)}

        <dl class="spec-grid">
          ${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}
        </dl>

        ${features.length ? `<div class="car-features"><h2>الكماليات</h2><ul>${features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}

        ${car.description ? `<div class="car-desc"><h2>كلام صاحب المعرض</h2><p>${esc(car.description).replace(/\n/g, '<br>')}</p></div>` : ''}

        <div class="car-note">
          <strong>ملاحظة</strong>
          <p>السعر والمواصفات بيتأكدوا في المعرض قبل الشراء. المعاينة والتجربة مجاناً وبدون أي التزام.</p>
        </div>
      </div>
    </div>

    ${similar.length ? `<section class="similar">
      <div class="section-head"><h2>عربيات ممكن تعجبك كمان</h2></div>
      <div class="grid">${similar.map((c) => carCard(c, settings)).join('')}</div>
    </section>` : ''}
  </div>
</main>
<div class="sticky-cta" data-sticky-cta>
  <div class="sticky-cta__price">${hasPrice(car) ? `<strong>${num(car.price)}</strong> ${esc(settings.currency)}` : 'السعر عند الاتصال'}${hasDown(car) ? `<span class="sticky-cta__down">${esc(downLabel(car, settings.currency))}</span>` : ''}</div>
  <a class="btn btn--wa btn--block" href="${wa}" target="_blank" rel="noopener">${waIcon(18)} ${sold ? 'اسأل عن زيها' : 'واتساب'}</a>
</div>
${footer(settings, { total: 0 })}
<script src="/assets/site.js" defer></script>
</body>
</html>`;
}


/* --------------------------- حاسبة التقسيط --------------------------- */

function financeBlock(car, settings) {
  if (!hasFinance(car)) return '';
  const price = Number(car.price);
  const rate = Number(car.finance_rate);
  const maxYears = Number(car.finance_years);
  const defaultDown = !hasDown(car)
    ? 0
    : car.down_type === 'amount'
      ? Number(car.down_value)
      : Math.round((price * Number(car.down_value)) / 100 / 1000) * 1000;
  const down = Math.min(defaultDown, price);
  const calc = monthlyInstalment(price, down, rate, maxYears);
  const cur = settings.currency;
  const yearsOptions = Array.from({ length: maxYears }, (_, i) => i + 1)
    .map((y) => `<option value="${y}"${y === maxYears ? ' selected' : ''}>${y} ${y === 1 ? 'سنة' : 'سنين'}</option>`)
    .join('');
  const waMsg = `السلام عليكم، عايز أعرف تفاصيل تقسيط ${carName(car)} (كود ${car.code}): السعر ${num(price)} ${cur}، المقدم ${num(down)} ${cur}، عدد السنين ${maxYears}، والقسط الشهري ${num(Math.round(calc.monthly))} ${cur}.`;

  return `<section class="finance" data-finance data-rate="${rate}" data-price="${price}" data-name="${esc(carName(car))}" data-code="${esc(car.code)}" data-cur="${esc(cur)}">
    <div class="finance__head">
      <h2>حاسبة التقسيط</h2>
      <p>اختار المقدم وعدد السنين، والقسط بيتحسب على طول.</p>
    </div>
    <p class="finance__formula">القسط الشهري = (السعر − المقدم) × (1 + نسبة الفايدة × عدد السنين) ÷ (عدد السنين × 12)</p>
    <div class="finance__controls">
      <label class="finance__field">
        <span>المقدم (${esc(cur)})</span>
        <input type="number" inputmode="numeric" step="1000" min="0" max="${price}" value="${down}" data-fin-down>
      </label>
      <label class="finance__field">
        <span>عدد السنين</span>
        <select data-fin-years>${yearsOptions}</select>
      </label>
    </div>
    <dl class="finance__rows">
      <div><dt>السعر الكاش</dt><dd data-fin="price">${num(price)} ${esc(cur)}</dd></div>
      <div><dt>المقدم</dt><dd data-fin="down">${num(down)} ${esc(cur)}</dd></div>
      <div><dt>المبلغ الممول</dt><dd data-fin="financed">${num(calc.financed)} ${esc(cur)}</dd></div>
      <div><dt>نسبة الفايدة السنوية</dt><dd data-fin="rate">${num(rate)}%</dd></div>
      <div><dt>عدد السنين</dt><dd data-fin="years">${maxYears}</dd></div>
      <div class="finance__monthly"><dt>القسط الشهري</dt><dd data-fin="monthly">${num(Math.round(calc.monthly))} ${esc(cur)}</dd></div>
      <div><dt>إجمالي المدفوع</dt><dd data-fin="total">${num(Math.round(calc.total + down))} ${esc(cur)}</dd></div>
    </dl>
    <a class="btn btn--wa btn--block" data-fin-wa href="${waLink(settings.whatsapp, waMsg)}" target="_blank" rel="noopener">${waIcon(18)} اسأل عن القسط</a>
    <p class="finance__note">الأرقام تقديرية وبتتأكد مع المعرض حسب البنك أو شركة التمويل.</p>
  </section>`;
}

function notFoundPage(settings, canonical) {
  return `${head({
    title: `الصفحة مش موجودة — ${settings.showroom_name}`,
    description: 'الصفحة اللي بتدوّر عليها مش موجودة.',
    canonical,
  })}
<body>
${header(settings, {})}
<main id="main" class="wrap notfound">
  <h1>الصفحة مش موجودة</h1>
  <p>يمكن العربية اتباعت واتشالت، أو اللينك قديم.</p>
  <div class="empty__actions">
    <a class="btn btn--primary" href="/#stock">شوف العربيات المتاحة</a>
  </div>
</main>
${footer(settings, { total: 0 })}
</body>
</html>`;
}

module.exports = { homePage, detailPage, notFoundPage, carCard, logoSvg, brandMark, waIcon, phoneIcon, head, PRICE_STEPS };

  });
  window.Views = require('views');
  window.Util = require('util');
})();
