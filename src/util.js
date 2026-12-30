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
