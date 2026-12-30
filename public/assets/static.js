'use strict';
/**
 * فلترة وترتيب من غير سيرفر — بتشتغل على الصفحة اللي بتترسم في المتصفح.
 * بتخفي وتظهر الكروت بدل ما تعمل reload.
 */
(function () {
  window.__staticFiltersInit = function () {
    var form = document.querySelector('[data-filter-form]');
    var grid = document.getElementById('grid');
    if (!form || !grid) return;
    if (form.dataset.filtersReady === '1') return;
    form.dataset.filtersReady = '1';

    var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
    if (!cards.length) return;
    var countEl = document.querySelector('.results-count');
    var emptyEl = null;

    function field(name) {
      var el = form.elements[name];
      if (!el) return '';
      if (el.length && !el.tagName) {
        var checked = form.querySelector('input[name="' + name + '"]:checked');
        return checked ? String(checked.value || '') : '';
      }
      return String(el.value || '');
    }

    function numOr(v, fallback) {
      var n = Number(v);
      return v === '' || isNaN(n) ? fallback : n;
    }

    function anyFilter() {
      return ['q', 'make', 'minPrice', 'maxPrice', 'minYear', 'maxYear', 'transmission', 'condition', 'fuel'].some(function (k) {
        return field(k) !== '';
      });
    }

    function matches(card) {
      var d = card.dataset;
      var q = field('q').trim().toLowerCase();
      if (q) {
        var hay = ((d.title || '') + ' ' + (d.make || '') + ' ' + (d.model || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (field('make') && d.make !== field('make')) return false;
      if (field('condition') && d.cond !== field('condition')) return false;
      if (field('transmission') && d.trans !== field('transmission')) return false;
      if (field('fuel') && d.fuel !== field('fuel')) return false;
      var minP = numOr(field('minPrice'), 0);
      var maxP = numOr(field('maxPrice'), 0);
      if (minP && (!d.price || Number(d.price) < minP)) return false;
      if (maxP && (!d.price || Number(d.price) > maxP)) return false;
      var minY = numOr(field('minYear'), 0);
      var maxY = numOr(field('maxYear'), 0);
      if (minY && (!d.year || Number(d.year) < minY)) return false;
      if (maxY && (!d.year || Number(d.year) > maxY)) return false;
      return true;
    }

    function sortCards() {
      var mode = field('sort') || 'newest';
      var sorted = cards.slice().sort(function (a, b) {
        var da = a.dataset, db = b.dataset;
        if (mode === 'price_asc' || mode === 'price_desc') {
          var pa = da.price === '' ? Infinity : Number(da.price);
          var pb = db.price === '' ? Infinity : Number(db.price);
          return mode === 'price_asc' ? pa - pb : pb - pa;
        }
        if (mode === 'km_asc') {
          var ka = da.km === '' ? Infinity : Number(da.km);
          var kb = db.km === '' ? Infinity : Number(db.km);
          return ka - kb;
        }
        return String(db.created || '').localeCompare(String(da.created || ''));
      });
      sorted.forEach(function (c) { grid.appendChild(c); });
    }

    function apply() {
      var shown = 0;
      cards.forEach(function (card) {
        var ok = matches(card);
        card.hidden = !ok;
        if (ok) shown++;
      });
      if (countEl) {
        countEl.textContent = shown
          ? shown + ' عربية ' + (anyFilter() ? 'مطابقة لفلترك' : 'متاحة دلوقتي')
          : 'مفيش نتايج';
      }
      if (!emptyEl) {
        emptyEl = document.createElement('p');
        emptyEl.className = 'empty-hint';
        emptyEl.style.cssText = 'text-align:center;color:#6b7683;padding:28px 0;display:none';
        emptyEl.textContent = 'مفيش عربية مطابقة للفلتر ده — جرّب توسّع البحث.';
        grid.parentNode.insertBefore(emptyEl, grid.nextSibling);
      }
      emptyEl.style.display = shown ? 'none' : 'block';
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); apply(); });
    form.addEventListener('change', function () { sortCards(); apply(); });
    var search = form.elements['q'];
    if (search) {
      var t;
      search.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(apply, 120);
      });
    }

    window.__filterSubmit = function () { sortCards(); apply(); };

    sortCards();
    apply();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.__staticFiltersInit);
  } else {
    window.__staticFiltersInit();
  }
})();
