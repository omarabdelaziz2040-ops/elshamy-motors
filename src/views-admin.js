'use strict';
/** صفحات لوحة التحكم. */
const { esc, num, money, transmissionLabel, fuelLabel, bodyLabel, dateLabel, hasPrice, conditionLabel, carName } = require('./util');
const { logoSvg, brandMark } = require('./views');

const MAKES = [
  'تويوتا', 'هيونداي', 'نيسان', 'كيا', 'شيفروليه', 'فيات', 'ميتسوبيشي', 'سكودا', 'فولكس فاجن',
  'رينو', 'بيجو', 'سوزوكي', 'بي واي دي', 'أوبل', 'سيات', 'مرسيدس', 'بي إم دبليو', 'أودي', 'هوندا', 'مازدا',
];

const FLASH = {
  saved: ['تم الحفظ', 'التعديلات ظهرت على الموقع على طول.'],
  created: ['العربية اتضافت', 'العربية ظاهرة دلوقتي على الموقع.'],
  deleted: ['اتشالت', 'العربية اتشالت من الموقع نهائياً.'],
  sold: ['اتعلّمت تم البيع', 'العربية اتشالت من قايمة المتاح وظهرت في «اتباعت من عندنا».'],
  available: ['رجعت متاحة', 'العربية ظهرت تاني في قايمة المتاح.'],
  photomain: ['الصورة الرئيسية اتغيرت', 'الصورة دي بقت أول صورة في الكارت وصفحة العربية.'],
  photodeleted: ['الصورة اتشالت', ''],
  settings: ['الإعدادات اتحدثت', 'التغييرات ظاهرة على الموقع.'],
  password: ['كلمة السر اتغيرت', 'استخدم كلمة السر الجديدة في الدخول الجاي.'],
  seeded: ['تم تجهيز بيانات تجريبية', ''],
};

function adminHead({ title, settings }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#101720">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)} — لوحة التحكم</title>
<link rel="preload" href="/assets/fonts/cairo-arabic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/admin.css">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
</head>`;
}

function adminShell({ title, settings, active, body, admin, flash }) {
  const f = flash && FLASH[flash] ? FLASH[flash] : null;
  return `${adminHead({ title, settings })}
<body class="admin">
<header class="admin-bar">
  <div class="admin-bar__inner">
    <a class="admin-brand" href="/admin">
      ${brandMark(settings, 34)}
      <span><strong>لوحة التحكم</strong><small>${esc(settings.showroom_name)}</small></span>
    </a>
    <nav class="admin-tabs">
      <a href="/admin" class="${active === 'stock' ? 'is-active' : ''}">المخزون</a>
      <a href="/admin/cars/new" class="${active === 'new' ? 'is-active' : ''}">أضف عربية</a>
      <a href="/admin/settings" class="${active === 'settings' ? 'is-active' : ''}">الإعدادات</a>
    </nav>
    <div class="admin-bar__actions">
      <a class="btn btn--sm btn--ghost" href="/" target="_blank" rel="noopener">شوف الموقع ↗</a>
      <form method="post" action="/admin/logout" class="inline-form">
        <input type="hidden" name="_csrf" value="${esc(admin.csrf)}">
        <button class="btn btn--sm btn--quiet" type="submit">خروج</button>
      </form>
    </div>
  </div>
</header>
<main class="admin-main">
  ${f ? `<div class="flash flash--ok" role="status"><strong>${esc(f[0])}</strong> ${esc(f[1])}</div>` : ''}
  ${body}
</main>
<script src="/assets/admin.js" defer></script>
</body>
</html>`;
}

function loginPage({ settings, error, username = '', lockedFor = 0 }) {
  return `${adminHead({ title: 'تسجيل الدخول', settings })}
<body class="admin admin--login">
<main class="login-wrap">
  <form class="login-card" method="post" action="/admin/login" autocomplete="on">
    <div class="login-brand">
      ${brandMark(settings, 52)}
      <div>
        <strong>${esc(settings.showroom_name)}</strong>
        <small>لوحة تحكم المعرض</small>
      </div>
    </div>
    ${error ? `<div class="flash flash--err" role="alert">${esc(error)}</div>` : ''}
    ${lockedFor ? `<div class="flash flash--err" role="alert">محاولات كتير غلط. استنى ${Math.ceil(lockedFor / 60)} دقيقة وجرّب تاني.</div>` : ''}
    <label class="field">
      <span class="field-label">اسم المستخدم</span>
      <input type="text" name="username" value="${esc(username)}" required autocomplete="username" autocapitalize="none" spellcheck="false">
    </label>
    <label class="field">
      <span class="field-label">كلمة السر</span>
      <input type="password" name="password" required autocomplete="current-password">
    </label>
    <button class="btn btn--primary btn--block" type="submit">دخول</button>
    <a class="login-back" href="/">← رجوع للموقع</a>
  </form>
</main>
</body>
</html>`;
}

function statusBadge(car) {
  return car.status === 'sold'
    ? '<span class="pill pill--sold">تم البيع</span>'
    : '<span class="pill pill--live">متاحة</span>';
}

function listPage({ settings, cars, stats, admin, flash, filter = 'all', q = '' }) {
  const rows = cars
    .map(
      (c) => `<tr class="${c.status === 'sold' ? 'row--sold' : ''}">
      <td class="cell-car">
        <div class="cell-car__inner">
          ${c.main_photo ? `<img src="/uploads/${esc(c.main_photo)}" alt="" width="72" height="54" loading="lazy">` : '<span class="thumb-empty"></span>'}
          <div>
            <a class="cell-title" href="/car/${c.id}" target="_blank" rel="noopener">${esc(c.make)} ${esc(c.model)} ${esc(c.year)}</a>
            <small>${esc(c.code)} · ${esc(conditionLabel(c))} · ${c.km !== null ? num(c.km) + ' كم' : 'عداد غير محدد'}</small>
          </div>
        </div>
      </td>
      <td data-label="السعر">${hasPrice(c)
        ? `<strong>${num(c.price)}</strong> <small>${esc(settings.currency)}</small>${c.price_note ? `<br><small>${esc(c.price_note)}</small>` : ''}`
        : `<span class="ask-pill">عند الاتصال</span>${c.price_note ? ` <small>${esc(c.price_note)}</small>` : ''}`}</td>
      <td data-label="الحالة">${statusBadge(c)}</td>
      <td data-label="صور">${num(c.photo_count || 0)}</td>
      <td data-label="مشاهدات">${num(c.views || 0)}</td>
      <td data-label="أضيفت">${esc(dateLabel(c.created_at))}</td>
      <td class="cell-actions">
        <a class="btn btn--xs btn--ghost" href="/admin/cars/${c.id}/edit">تعديل</a>
        <form method="post" action="/admin/cars/${c.id}/status" class="inline-form">
          <input type="hidden" name="_csrf" value="${esc(admin.csrf)}">
          <input type="hidden" name="status" value="${c.status === 'sold' ? 'available' : 'sold'}">
          <button class="btn btn--xs ${c.status === 'sold' ? 'btn--ghost' : 'btn--soft'}" type="submit">${c.status === 'sold' ? 'رجّعها متاحة' : 'تم البيع'}</button>
        </form>
        <form method="post" action="/admin/cars/${c.id}/delete" class="inline-form" data-confirm="متأكد إنك عايز تحذف ${esc(c.make)} ${esc(c.model)}؟ الحذف نهائي.">
          <input type="hidden" name="_csrf" value="${esc(admin.csrf)}">
          <button class="btn btn--xs btn--danger" type="submit">حذف</button>
        </form>
      </td>
    </tr>`
    )
    .join('');

  const body = `
  <div class="page-head">
    <div>
      <h1>المخزون</h1>
      <p>${num(stats.available)} عربية متاحة · ${num(stats.sold)} تم بيعها · ${num(stats.total)} إجمالي</p>
    </div>
    <a class="btn btn--primary" href="/admin/cars/new">+ أضف عربية</a>
  </div>

  <div class="stat-row">
    <div class="stat"><span>متاحة على الموقع</span><strong>${num(stats.available)}</strong></div>
    <div class="stat"><span>اتباعت</span><strong>${num(stats.sold)}</strong></div>
    <div class="stat"><span>مشاهدات العربيات</span><strong>${num(stats.views || 0)}</strong></div>
  </div>

  <div class="toolbar">
    <div class="segmented segmented--sm">
      <a href="/admin" class="${filter === 'all' ? 'is-active' : ''}">الكل</a>
      <a href="/admin?filter=available" class="${filter === 'available' ? 'is-active' : ''}">المتاح</a>
      <a href="/admin?filter=sold" class="${filter === 'sold' ? 'is-active' : ''}">اتباعت</a>
    </div>
    <form class="toolbar-search" method="get" action="/admin">
      ${filter !== 'all' ? `<input type="hidden" name="filter" value="${esc(filter)}">` : ''}
      <input type="search" name="q" value="${esc(q)}" placeholder="دوّر بالماركة أو الكود…">
      <button class="btn btn--sm btn--ghost" type="submit">بحث</button>
    </form>
  </div>

  ${cars.length
      ? `<div class="table-wrap">
    <table class="table">
      <thead><tr><th>العربية</th><th>السعر</th><th>الحالة</th><th>صور</th><th>مشاهدات</th><th>أضيفت</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`
      : `<div class="empty-state">
      <h3>${q ? 'مفيش نتايج للبحث ده' : 'المخزون فاضي'}</h3>
      <p>${q ? 'جرّب كلمة تانية.' : 'ابدأ بإضافة أول عربية، وهتظهر على الموقع على طول.'}</p>
      <a class="btn btn--primary" href="/admin/cars/new">أضف عربية</a>
    </div>`}`;

  return adminShell({ title: 'المخزون', settings, active: 'stock', body, admin, flash });
}

function field({ label, name, value = '', type = 'text', required = false, hint = '', attrs = '', options = null, rows = 0 }) {
  if (options) {
    return `<label class="field">
      <span class="field-label">${esc(label)}${required ? ' <b>*</b>' : ''}</span>
      <select name="${name}" ${attrs}>
        ${options.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(l)}</option>`).join('')}
      </select>
      ${hint ? `<span class="field-hint">${esc(hint)}</span>` : ''}
    </label>`;
  }
  if (rows) {
    return `<label class="field">
      <span class="field-label">${esc(label)}${required ? ' <b>*</b>' : ''}</span>
      <textarea name="${name}" rows="${rows}" ${attrs}>${esc(value)}</textarea>
      ${hint ? `<span class="field-hint">${esc(hint)}</span>` : ''}
    </label>`;
  }
  return `<label class="field">
    <span class="field-label">${esc(label)}${required ? ' <b>*</b>' : ''}</span>
    <input type="${type}" name="${name}" value="${esc(value)}" ${required ? 'required' : ''} ${attrs}>
    ${hint ? `<span class="field-hint">${esc(hint)}</span>` : ''}
  </label>`;
}

function formPage({ settings, car, photos, errors = {}, admin, flash, isNew }) {
  const v = car || {};
  const err = (name) => (errors[name] ? `<span class="field-error">${esc(errors[name])}</span>` : '');
  const title = isNew ? 'أضف عربية جديدة' : `تعديل ${v.make || ''} ${v.model || ''}`;

  const photoBlock = photos.length
    ? `<div class="photo-grid">
        ${photos
          .map(
            (p) => `<figure class="photo-item${p.is_main ? ' is-main' : ''}">
          <img src="/uploads/${esc(p.filename)}" alt="" width="200" height="140" loading="lazy">
          ${p.is_main ? '<figcaption>الصورة الرئيسية</figcaption>' : ''}
          <div class="photo-item__actions">
            ${p.is_main
                ? ''
                : `<form method="post" action="/admin/photos/${p.id}/main" class="inline-form"><input type="hidden" name="_csrf" value="${esc(admin.csrf)}"><button class="btn btn--xs btn--ghost" type="submit">خليها رئيسية</button></form>`}
            <form method="post" action="/admin/photos/${p.id}/delete" class="inline-form" data-confirm="تشيل الصورة دي؟">
              <input type="hidden" name="_csrf" value="${esc(admin.csrf)}">
              <button class="btn btn--xs btn--danger" type="submit">شيل</button>
            </form>
          </div>
        </figure>`
          )
          .join('')}
      </div>`
    : '<p class="muted">مفيش صور لسه. ارفع صور العربية تحت، وأول صورة بتبقى الرئيسية تلقائياً.</p>';

  const body = `
  <div class="page-head">
    <div>
      <a class="back-link" href="/admin">← رجوع للمخزون</a>
      <h1>${esc(title)}</h1>
      ${!isNew ? `<p>كود ${esc(v.code || '')} · آخر تحديث ${esc(dateLabel(v.updated_at))}</p>` : '<p>الحقول اللي عليها * مطلوبة.</p>'}
    </div>
    ${!isNew ? `<a class="btn btn--ghost" href="/car/${v.id}" target="_blank" rel="noopener">شوفها على الموقع ↗</a>` : ''}
  </div>

  <form method="post" action="${isNew ? '/admin/cars' : `/admin/cars/${v.id}`}" enctype="multipart/form-data" class="car-form">
    <input type="hidden" name="_csrf" value="${esc(admin.csrf)}">

    <section class="card-panel">
      <h2>بيانات العربية</h2>
      <div class="form-grid">
        <div class="field-wrap">
          <label class="field">
            <span class="field-label">الماركة <b>*</b></span>
            <input type="text" name="make" value="${esc(v.make || '')}" required list="makes-list" placeholder="مثال: تويوتا">
            <datalist id="makes-list">${MAKES.map((m) => `<option value="${esc(m)}"></option>`).join('')}</datalist>
          </label>
          ${err('make')}
        </div>
        <div class="field-wrap">
          <label class="field">
            <span class="field-label">الموديل <b>*</b></span>
            <input type="text" name="model" value="${esc(v.model || '')}" required placeholder="مثال: كورولا">
          </label>
          ${err('model')}
        </div>
        <div class="field-wrap">
          <label class="field">
            <span class="field-label">الفئة (اختياري)</span>
            <input type="text" name="trim" value="${esc(v.trim || '')}" placeholder="R-Line / AMG / FR">
          </label>
        </div>
        <div class="field-wrap">
          <label class="field">
            <span class="field-label">سنة الصنع</span>
            <input type="number" name="year" value="${esc(v.year || '')}" min="1980" max="2030" inputmode="numeric" placeholder="2025">
          </label>
          ${err('year')}
        </div>
        <div class="field-wrap field-wrap--full">
          <span class="field-label">السعر</span>
          <div class="price-mode">
            <label><input type="radio" name="price_mode" value="request" ${!hasPrice(v) ? 'checked' : ''} data-price-mode><span>السعر عند الاتصال</span></label>
            <label><input type="radio" name="price_mode" value="fixed" ${hasPrice(v) ? 'checked' : ''} data-price-mode><span>سعر معلن</span></label>
          </div>
          <div class="price-fields" data-price-fields>
            <label class="field">
              <span class="field-label">السعر بالجنيه</span>
              <input type="number" name="price" value="${hasPrice(v) ? esc(v.price) : ''}" min="0" step="1000" inputmode="numeric" placeholder="2990000">
            </label>
            <label class="field">
              <span class="field-label">بدل السعر: مقدم أو ملاحظة</span>
              <input type="text" name="price_note" value="${esc(v.price_note || '')}" placeholder="مقدم 10% / مقدم 500,000" maxlength="60">
            </label>
          </div>
          <span class="field-hint">لو «عند الاتصال»، الموقع بيعرض زرار واتساب جانب السعر بدل ما يسيب مكانه فاضي.</span>
          ${err('price')}
        </div>
        <div class="field-wrap field-wrap--full">
          <span class="field-label">حاسبة التقسيط (سيبها فاضية لو مش عايز الحاسبة تظهر)</span>
          <div class="form-grid" style="margin-top:8px">
            <label class="field">
              <span class="field-label">نسبة الفايدة السنوية %</span>
              <input type="number" name="finance_rate" value="${v.finance_rate ?? ''}" min="0" max="100" step="0.5" inputmode="decimal" placeholder="مثال 18">
              ${err('finance_rate')}
            </label>
            <label class="field">
              <span class="field-label">أقصى عدد سنين</span>
              <input type="number" name="finance_years" value="${v.finance_years ?? ''}" min="1" max="10" inputmode="numeric" placeholder="مثال 5">
              <span class="field-hint">لازم الاتنين يكونوا متسجلين + سعر معلن، وإلا الحاسبة مش بتظهر.</span>
            </label>
          </div>
        </div>
        <div class="field-wrap field-wrap--full">
          <span class="field-label">المقدم (للعربيات اللي عليها تقسيط)</span>
          <div class="price-mode">
            <label><input type="radio" name="down_type" value="" ${!v.down_type ? 'checked' : ''} data-down-type><span>بدون</span></label>
            <label><input type="radio" name="down_type" value="percent" ${v.down_type === 'percent' ? 'checked' : ''} data-down-type><span>نسبة %</span></label>
            <label><input type="radio" name="down_type" value="amount" ${v.down_type === 'amount' ? 'checked' : ''} data-down-type><span>مبلغ بالجنيه</span></label>
          </div>
          <div class="down-fields" data-down-fields>
            <label class="field">
              <span class="field-label">قيمة المقدم</span>
              <input type="number" name="down_value" value="${v.down_value ?? ''}" min="0" inputmode="numeric" placeholder="10 أو 500000">
              <span class="field-hint">هيظهر جنب السعر في الكارت وصفحة العربية، ومش بيتخزن في المواصفات.</span>
            </label>
          </div>
          ${err('down_value')}
        </div>
        <div class="field-wrap">
          <label class="field">
            <span class="field-label">العداد (كم)</span>
            <input type="number" name="km" value="${esc(v.km ?? '')}" min="0" step="1" inputmode="numeric" placeholder="18500">
            <span class="field-hint">سيبها فاضية لو مش معروف، واكتب 0 للزيرو.</span>
          </label>
          ${err('km')}
        </div>
        <div class="field-wrap">
          ${field({
            label: 'حالة العربية',
            name: 'condition',
            value: v.condition || 'used',
            options: [['new', 'زيرو'], ['used', 'مستعمل']],
          })}
        </div>
        <div class="field-wrap">
          ${field({
            label: 'ناقل الحركة',
            name: 'transmission',
            value: v.transmission || 'automatic',
            options: [['automatic', 'أوتوماتيك'], ['manual', 'مانيوال']],
          })}
        </div>
        <div class="field-wrap">
          ${field({
            label: 'الوقود',
            name: 'fuel',
            value: v.fuel || 'petrol',
            options: [['petrol', 'بنزين'], ['diesel', 'ديزل'], ['hybrid', 'هايبرد'], ['electric', 'كهرباء'], ['gas', 'غاز طبيعي']],
          })}
        </div>
        <div class="field-wrap">
          <label class="field">
            <span class="field-label">الموتور (سي سي)</span>
            <input type="number" name="engine_cc" value="${esc(v.engine_cc || '')}" min="0" inputmode="numeric" placeholder="1600">
          </label>
        </div>
        <div class="field-wrap">
          <label class="field">
            <span class="field-label">اللون</span>
            <input type="text" name="color" value="${esc(v.color || '')}" placeholder="أبيض">
          </label>
        </div>
        <div class="field-wrap">
          <label class="field">
            <span class="field-label">المنطقة</span>
            <input type="text" name="area" value="${esc(v.area || '')}" placeholder="المقطم، القاهرة">
          </label>
        </div>
        <div class="field-wrap">
          ${field({
            label: 'نوع الجسم',
            name: 'body_type',
            value: v.body_type || 'sedan',
            options: [['sedan', 'سيدان'], ['hatchback', 'هاتشباك'], ['suv', 'SUV'], ['pickup', 'بيك أب'], ['van', 'فان'], ['coupe', 'كوبيه'], ['moto', 'موتوسيكل']],
          })}
        </div>
        <div class="field-wrap">
          <label class="field">
            <span class="field-label">عدد المقاعد</span>
            <input type="number" name="seats" value="${esc(v.seats || '')}" min="2" max="9" inputmode="numeric" placeholder="5">
          </label>
        </div>
        <div class="field-wrap">
          ${field({
            label: 'الحالة',
            name: 'status',
            value: v.status || 'available',
            options: [['available', 'متاحة'], ['sold', 'تم البيع']],
            hint: 'لما تختار «تم البيع» العربية بتشيل من قايمة المتاح.',
          })}
        </div>
      </div>

      <div class="field-wrap field-wrap--full">
        <label class="field">
          <span class="field-label">الكماليات</span>
          <textarea name="features" rows="2" placeholder="فتحة سقف، كاميرا خلفية، جنوط ألمنيوم">${esc(v.features || '')}</textarea>
          <span class="field-hint">افصل بينهم بفاصلة، وكل واحدة هتظهر كزرار صغير في صفحة العربية.</span>
        </label>
      </div>

      <div class="field-wrap field-wrap--full">
        <label class="field">
          <span class="field-label">وصف من صاحب المعرض</span>
          <textarea name="description" rows="3" placeholder="العربية بحالة الزيرو، صيانة منتظمة في التوكيل، معاينة في المعرض.">${esc(v.description || '')}</textarea>
        </label>
      </div>
    </section>

    <section class="card-panel">
      <h2>الصور</h2>
      ${!isNew ? photoBlock : '<p class="muted">ارفع الصور دلوقتي، وأول صورة بتبقى الرئيسية تلقائياً.</p>'}
      <div class="upload-box">
        <label class="upload-drop">
          <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple data-file-input>
          <span class="upload-drop__icon">＋</span>
          <span class="upload-drop__title">ارفع صور العربية</span>
          <span class="upload-drop__hint">من الموبايل: دوس هنا واختار الكاميرا أو صور من الجهاز · JPG أو PNG أو WEBP · حتى 8 ميجا للصورة · ممكن تختار أكتر من صورة مرة واحدة</span>
        </label>
        <div class="upload-preview" data-upload-preview></div>
        ${err('photos')}
      </div>
    </section>

    <div class="form-actions">
      <button class="btn btn--primary btn--lg" type="submit">${isNew ? 'أضف العربية' : 'احفظ التعديلات'}</button>
      <a class="btn btn--ghost btn--lg" href="/admin">إلغاء</a>
      ${!isNew ? `<span class="form-actions__meta">التعديل بيظهر على الموقع فوراً بعد الحفظ.</span>` : ''}
    </div>
  </form>`;

  return adminShell({ title, settings, active: isNew ? 'new' : 'stock', body, admin, flash });
}

function settingsPage({ settings, admin, flash, errors = {}, saved = false }) {
  const body = `
  <div class="page-head">
    <div>
      <h1>إعدادات المعرض</h1>
      <p>البيانات دي بتظهر في كل صفحات الموقع، ورقم الواتساب هو اللي بيستقبل رسايل العملاء.</p>
    </div>
  </div>

  <form method="post" action="/admin/settings" enctype="multipart/form-data" class="car-form">
    <input type="hidden" name="_csrf" value="${esc(admin.csrf)}">
    <section class="card-panel">
      <h2>هوية المعرض</h2>
      <div class="logo-row">
        <div class="logo-preview">
          ${settings.logo
            ? `<img src="/uploads/${esc(settings.logo)}" alt="لوجو ${esc(settings.showroom_name)}" width="96" height="96">`
            : `<div class="logo-empty">${logoSvg(72)}</div>`}
        </div>
        <div class="logo-fields">
          <label class="upload-drop upload-drop--sm">
            <input type="file" name="logo" accept="image/jpeg,image/png,image/webp" data-file-input data-single>
            <span class="upload-drop__title">${settings.logo ? 'غيّر اللوجو' : 'ارفع لوجو المعرض'}</span>
            <span class="upload-drop__hint">صورة مربعة أفضل حاجة · JPG أو PNG · حتى 4 ميجا</span>
          </label>
          <div class="upload-preview" data-upload-preview></div>
          ${settings.logo ? `<label class="check-row"><input type="checkbox" name="remove_logo" value="1"> شيل اللوجو الحالي وارجع للأيقونة الافتراضية</label>` : ''}
        </div>
      </div>
      ${errors.logo ? `<span class="field-error">${esc(errors.logo)}</span>` : ''}
    </section>

    <section class="card-panel">
      <h2>بيانات المعرض</h2>
      <div class="form-grid">
        <div class="field-wrap">
          ${field({ label: 'اسم المعرض', name: 'showroom_name', value: settings.showroom_name, required: true })}
        </div>
        <div class="field-wrap">
          ${field({ label: 'جملة تعريفية قصيرة', name: 'tagline', value: settings.tagline })}
        </div>
        <div class="field-wrap">
          ${field({ label: 'رقم الموبايل', name: 'phone', value: settings.phone, attrs: 'inputmode="tel" dir="ltr"', hint: 'بصيغة دولية بدون + مثل 201001234567' })}
        </div>
        <div class="field-wrap">
          ${field({ label: 'رقم الواتساب', name: 'whatsapp', value: settings.whatsapp, attrs: 'inputmode="tel" dir="ltr"', hint: 'نفس الرقم اللي عليه واتساب بيزنس' })}
        </div>
        <div class="field-wrap field-wrap--full">
          ${field({ label: 'العنوان', name: 'address', value: settings.address })}
        </div>
        <div class="field-wrap field-wrap--full">
          ${field({ label: 'مواعيد العمل', name: 'hours', value: settings.hours })}
        </div>
        <div class="field-wrap">
          ${field({ label: 'لينك الموقع على الخريطة', name: 'map_url', value: settings.map_url, attrs: 'dir="ltr"' })}
        </div>
        <div class="field-wrap">
          ${field({ label: 'إنستجرام', name: 'instagram', value: settings.instagram, attrs: 'dir="ltr"' })}
        </div>
        <div class="field-wrap field-wrap--full">
          ${field({ label: 'نبذة عن المعرض', name: 'about', value: settings.about, rows: 4 })}
        </div>
      </div>
    </section>
    <div class="form-actions">
      <button class="btn btn--primary btn--lg" type="submit">احفظ الإعدادات</button>
    </div>
  </form>

  <form method="post" action="/admin/password" class="car-form car-form--narrow">
    <input type="hidden" name="_csrf" value="${esc(admin.csrf)}">
    <section class="card-panel">
      <h2>الدخول</h2>
      <p class="muted">اسم المستخدم الحالي: <b dir="ltr">${esc(admin.username)}</b></p>
      <div class="form-grid">
        <div class="field-wrap">
          <label class="field">
            <span class="field-label">كلمة السر الحالية <b>*</b></span>
            <input type="password" name="current" required autocomplete="current-password">
          </label>
          ${errors.current ? `<span class="field-error">${esc(errors.current)}</span>` : ''}
        </div>
        <div class="field-wrap">
          <label class="field">
            <span class="field-label">كلمة السر الجديدة <b>*</b></span>
            <input type="password" name="next" required minlength="8" autocomplete="new-password">
            <span class="field-hint">8 حروف على الأقل.</span>
          </label>
          ${errors.next ? `<span class="field-error">${esc(errors.next)}</span>` : ''}
        </div>
      </div>
      <div class="form-actions">
        <button class="btn btn--primary" type="submit">غيّر كلمة السر</button>
      </div>
    </section>
  </form>`;

  return adminShell({ title: 'الإعدادات', settings, active: 'settings', body, admin, flash });
}

function errorPage({ settings, message, admin = null }) {
  const body = `<div class="empty-state"><h1>حصلت مشكلة</h1><p>${esc(message)}</p><a class="btn btn--primary" href="/admin">رجوع</a></div>`;
  if (!admin) {
    return `${adminHead({ title: 'خطأ', settings })}<body class="admin"><main class="admin-main">${body}</main></body></html>`;
  }
  return adminShell({ title: 'خطأ', settings, active: '', body, admin });
}

module.exports = { loginPage, listPage, formPage, settingsPage, errorPage };
