'use strict';
/**
 * القشرة الثابتة: بتفتح فورًا، بتوري شاشة تحميل من تصميم الموقع،
 * وبعدين بتجيب البيانات من تطبيق Render وترسم نفس الصفحات بنفس القوالب.
 */
(function () {
  var BASE = window.SITE_BASE || '';
  var API = window.SITE_API || '';
  var root = document.getElementById('root');
  var boot = document.getElementById('boot');
  var bootVisible = false;
  var bootDone = false;
  var bootTimer = null;
  var bootShownAt = 0;
  var startedAt = performance.now();
  var cache = Object.create(null);
  var currentPath = null;
  var currentQuery = '';

  window.__perf = { startedAt: startedAt, bootShownAt: null, contentPaintedAt: null };

  function scheduleBoot() {
    clearTimeout(bootTimer);
    bootTimer = setTimeout(showBoot, 120);
  }

  function showBoot() {
    if (bootVisible || bootDone || !boot) return;
    bootVisible = true;
    bootShownAt = performance.now();
    window.__perf.bootShownAt = bootShownAt;
    boot.classList.add('is-visible');
  }

  function hideBoot() {
    bootDone = true;
    clearTimeout(bootTimer);
    if (!boot || !bootVisible) {
      if (boot) boot.style.display = 'none';
      return;
    }
    boot.classList.remove('is-visible');
    setTimeout(function () {
      boot.style.display = 'none';
    }, 300);
  }

  scheduleBoot();

  function setMeta(name, value) {
    var el = document.querySelector('meta[name="' + name + '"]');
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('name', name);
      document.head.appendChild(el);
    }
    el.setAttribute('content', value);
  }

  function fixLinks(scope) {
    var els = scope.querySelectorAll('[href], [src]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      for (var a = 0; a < 2; a++) {
        var attr = a === 0 ? 'href' : 'src';
        var v = el.getAttribute(attr);
        if (!v || v.charAt(0) !== '/') continue;
        if (v.indexOf('/uploads/') === 0) el.setAttribute(attr, BASE + v);
        else if (v.indexOf('/assets/') === 0 || v === '/favicon.svg') el.setAttribute(attr, BASE + v);
        else if (v.indexOf('/admin') === 0) el.setAttribute(attr, API + v);
        else if (v === '/' || v.indexOf('/#') === 0) el.setAttribute(attr, BASE + v);
        else if (/^\/car\/\d+$/.test(v)) el.setAttribute(attr, BASE + v);
      }
    }
    var forms = scope.querySelectorAll('form[action^="/"]');
    for (var f = 0; f < forms.length; f++) {
      var action = forms[f].getAttribute('action');
      if (action.indexOf('/admin') === 0) continue;
      forms[f].setAttribute('action', BASE + action);
    }
  }

  function paint(html, path) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    document.title = doc.title || document.title;
    var desc = doc.querySelector('meta[name="description"]');
    if (desc) setMeta('description', desc.getAttribute('content') || '');
    document.body.className = doc.body.className || '';
    root.innerHTML = doc.body.innerHTML;
    fixLinks(root);
    currentPath = path;
    if (typeof window.__siteInit === 'function') window.__siteInit();
    if (typeof window.__staticFiltersInit === 'function') window.__staticFiltersInit();
    requestAnimationFrame(function () {
      root.classList.add('is-ready');
      window.__perf.contentPaintedAt = performance.now();
      hideBoot();
    });
  }

  function showError() {
    root.innerHTML =
      '<div style="min-height:70vh;display:grid;place-items:center;padding:48px 20px;background:var(--canvas,#f5f6f8)">' +
      '<div style="max-width:420px;text-align:center;background:var(--paper,#fff);border:1px solid var(--line,#e4e8ed);' +
      'border-radius:var(--radius,18px);padding:32px 26px;box-shadow:var(--shadow-sm,0 1px 3px rgba(16,24,40,.08))">' +
      '<div style="width:56px;height:56px;margin:0 auto 16px;border-radius:16px;overflow:hidden;background:var(--accent,#b31f2f);display:grid;place-items:center">' +
      '<img src="' + BASE + '/assets/logo.jpg" alt="" width="56" height="56" style="width:56px;height:56px;object-fit:cover;display:block"></div>' +
      '<h1 style="margin:0 0 8px;font-size:1.12rem;font-weight:800;color:var(--text,#1c2530)">مش قادرين نحمّل بيانات العربيات</h1>' +
      '<p style="margin:0 0 20px;font-size:.9rem;line-height:1.7;color:var(--muted,#6b7683)">يمكن النت قطع في النص. جرّب تحديث الصفحة وهتلاقي كل حاجة زي ما هي.</p>' +
      '<button type="button" onclick="location.reload()" class="btn btn--primary" style="font:inherit;font-weight:700;color:#fff;' +
      'background:var(--accent,#b31f2f);border:0;border-radius:12px;padding:12px 26px;cursor:pointer">جرّب تاني</button>' +
      '</div></div>';
    root.classList.add('is-ready');
    window.__perf.contentPaintedAt = performance.now();
    hideBoot();
  }

  function fetchJSON(path) {
    if (cache[path]) return Promise.resolve(cache[path]);
    return fetch(BASE + path, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json().then(function (data) {
        cache[path] = data;
        return data;
      });
    });
  }

  function render(path, query, opts) {
    opts = opts || {};
    if (!opts.skipBoot) {
      bootDone = false;
      scheduleBoot();
      root.classList.remove('is-ready');
    }
    var carMatch = /^\/car\/(\d+)$/.exec(path);
    var job = carMatch
      ? fetchJSON('/data/car-' + carMatch[1] + '.json').then(function (props) {
          return window.Views.detailPage(props);
        })
      : fetchJSON('/data/home.json').then(function (props) {
          return window.Views.homePage(props);
        });

    return job
      .then(function (html) {
        paint(html, path);
        if (!opts.noHistory) {
          var url = BASE + (path === '/' ? '/' : path + '/') + (query || '');
          if (opts.replace) history.replaceState({ path: path, query: query }, '', url);
          else history.pushState({ path: path, query: query }, '', url);
        }
        if (opts.hash) scrollToHash(opts.hash);
        else window.scrollTo(0, 0);
      })
      .catch(function () {
        if (!cache['/data/home.json']) showError();
      });
  }

  function scrollToHash(hash) {
    if (!hash || hash === '#') return;
    var el = document.querySelector(hash);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    var href = a.getAttribute('href') || '';
    var car = new RegExp('^' + BASE + '/car/(\\d+)$').exec(href);
    if (car) {
      e.preventDefault();
      render('/car/' + car[1]);
      return;
    }
    if (href === BASE + '/' || href === BASE || href.indexOf(BASE + '/#') === 0) {
      e.preventDefault();
      var hash = href.indexOf('#') >= 0 ? href.slice(href.indexOf('#')) : '';
      if (currentPath === '/') {
        if (hash) scrollToHash(hash);
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        render('/', '', { hash: hash });
      }
    }
  });

  // تحميل مسبق لصفحة العربية أول ما الماوس ييجي على اللينك
  document.addEventListener(
    'pointerover',
    function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (!a) return;
      var m = new RegExp('^' + BASE + '/car/(\\d+)$').exec(a.getAttribute('href') || '');
      if (m && !cache['/data/car-' + m[1] + '.json']) {
        fetchJSON('/data/car-' + m[1] + '.json').catch(function () {});
      }
    },
    { passive: true }
  );

  window.addEventListener('popstate', function (e) {
    var path = (e.state && e.state.path) || pathFromLocation();
    render(path, '', { noHistory: true });
  });

  function pathFromLocation() {
    var p = location.pathname;
    if (p.indexOf(BASE) === 0) p = p.slice(BASE.length);
    if (!p) p = '/';
    if (p.length > 1 && p.charAt(p.length - 1) === '/') p = p.slice(0, -1);
    return p;
  }

  // أول تحميل: اللينك المباشر لصفحة عربية بيشتغل كمان
  render(pathFromLocation(), '', { replace: true, noHistory: false });
})();
