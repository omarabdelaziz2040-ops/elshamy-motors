window.__siteInit = function () {
  'use strict';

  // شاشة الاستقبال: بتتشال أول ما الصفحة تبقى جاهزة، وبتحفظ إن الزائر شافها
  var boot = document.getElementById('boot');
  if (boot && !document.documentElement.classList.contains('skip-boot')) {
    var hideBoot = function () {
      boot.classList.add('is-done');
      setTimeout(function () { boot.style.display = 'none'; }, 320);
      try { sessionStorage.setItem('elshamy_seen', '1'); } catch (e) {}
    };
    var bootShown = performance.now();
    var finish = function () {
      var left = Math.max(0, 260 - (performance.now() - bootShown));
      setTimeout(hideBoot, left);
    };
    if (document.readyState === 'complete') finish();
    else window.addEventListener('load', finish, { once: true });
    setTimeout(finish, 1800); // ما تفضلش واقفة لو حاجة علّقت
  }

  // شريط تقدم رفيع لو التحميل اتأخر
  var bar = document.getElementById('pageload');
  if (bar && document.readyState !== 'complete') {
    var barTimer = setTimeout(function () {
      bar.classList.add('is-on');
      var fill = bar.firstElementChild;
      if (fill) fill.style.width = '62%';
    }, 260);
    window.addEventListener('load', function () {
      clearTimeout(barTimer);
      var fill = bar.firstElementChild;
      if (fill) fill.style.width = '100%';
      setTimeout(function () { bar.classList.remove('is-on'); }, 260);
    }, { once: true });
  }

  // صور الكروت بتظهر بنعومة أول ما تتحمّل
  document.querySelectorAll('.card-media img').forEach(function (img) {
    if (img.complete && img.naturalWidth > 0) img.classList.add('is-loaded');
    else {
      img.addEventListener('load', function () { img.classList.add('is-loaded'); }, { once: true });
      img.addEventListener('error', function () { img.classList.add('is-loaded'); }, { once: true });
    }
  });

  var header = document.querySelector('[data-header]');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 6);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  var navToggle = document.querySelector('[data-nav-toggle]');
  var mobileNav = document.getElementById('mobileNav');
  if (navToggle && mobileNav) {
    navToggle.addEventListener('click', function () {
      var open = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!open));
      mobileNav.hidden = open;
    });
    mobileNav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        mobileNav.hidden = true;
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  var filtersToggle = document.querySelector('[data-filters-toggle]');
  var filtersMore = document.querySelector('[data-filters-more]');
  if (filtersToggle && filtersMore) {
    filtersToggle.addEventListener('click', function () {
      var open = filtersMore.classList.toggle('is-open');
      filtersToggle.setAttribute('aria-expanded', String(open));
    });
  }

  var filterForm = document.querySelector('[data-filter-form]');
  if (filterForm) {
    filterForm.querySelectorAll('[data-autosubmit]').forEach(function (el) {
      el.addEventListener('change', function () {
        if (typeof window.__filterSubmit === 'function') window.__filterSubmit();
        else filterForm.submit();
      });
    });
    var search = filterForm.querySelector('input[name="q"]');
    if (search) {
      var timer = null;
      search.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (search.value.trim().length === 0 || search.value.trim().length >= 2) {
            if (typeof window.__filterSubmit === 'function') window.__filterSubmit();
            else filterForm.submit();
          }
        }, 700);
      });
    }
  }

  var gallery = document.querySelector('[data-gallery]');
  if (gallery) {
    var track = gallery.querySelector('[data-gallery-track]');
    var dots = gallery.querySelectorAll('[data-dots] span');
    var thumbs = document.querySelectorAll('.gallery__thumb');

    var setActive = function (index) {
      dots.forEach(function (d, i) {
        d.classList.toggle('is-active', i === index);
      });
      thumbs.forEach(function (t, i) {
        t.classList.toggle('is-active', i === index);
      });
    };

    var goTo = function (index) {
      if (!track || !track.children[index]) return;
      track.scrollTo({ left: track.children[index].offsetLeft - track.offsetLeft, behavior: 'smooth' });
      setActive(index);
    };

    thumbs.forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        goTo(parseInt(thumb.getAttribute('data-index'), 10) || 0);
      });
    });

    if (track) {
      var scrollTimer = null;
      track.addEventListener(
        'scroll',
        function () {
          clearTimeout(scrollTimer);
          scrollTimer = setTimeout(function () {
            var index = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
            setActive(Math.min(index, track.children.length - 1));
          }, 90);
        },
        { passive: true }
      );
    }
  }

  var sticky = document.querySelector('[data-sticky-cta]');
  if (sticky && 'IntersectionObserver' in window) {
    var cta = document.querySelector('.car-cta');
    var observer = new IntersectionObserver(
      function (entries) {
        var visible = entries[0].isIntersecting;
        sticky.classList.toggle('is-visible', !visible && window.scrollY > 240);
      },
      { threshold: 0 }
    );
    if (cta) observer.observe(cta);
  }

  var box = document.querySelector('[data-finance]');
  if (!box) return;
  var price = Number(box.getAttribute('data-price'));
  var rate = Number(box.getAttribute('data-rate'));
  var name = box.getAttribute('data-name');
  var code = box.getAttribute('data-code');
  var cur = box.getAttribute('data-cur') || 'جنيه';
  var downInput = box.querySelector('[data-fin-down]');
  var yearsSelect = box.querySelector('[data-fin-years]');
  var wa = box.querySelector('[data-fin-wa]');
  var phone = (document.querySelector('a[href^="https://wa.me/"]') || {}).href || '';
  var phoneMatch = /wa\.me\/(\d+)/.exec(phone);
  var phoneNum = phoneMatch ? phoneMatch[1] : '';

  var fmt = function (n) {
    return Math.round(n).toLocaleString('en-US');
  };

  var render = function () {
    var down = Math.min(Math.max(Number(downInput.value) || 0, 0), price);
    var years = Number(yearsSelect.value) || 1;
    var financed = Math.max(price - down, 0);
    var total = financed * (1 + (rate / 100) * years);
    var monthly = total / (years * 12);
    var set = function (key, text) {
      var el = box.querySelector('[data-fin="' + key + '"]');
      if (el) el.textContent = text;
    };
    set('down', fmt(down) + ' ' + cur);
    set('financed', fmt(financed) + ' ' + cur);
    set('years', String(years));
    set('monthly', fmt(monthly) + ' ' + cur);
    set('total', fmt(total + down) + ' ' + cur);
    if (wa && phoneNum) {
      var msg = 'السلام عليكم، عايز أعرف تفاصيل تقسيط ' + name + ' (كود ' + code + '): السعر ' + fmt(price) + ' ' + cur +
        '، المقدم ' + fmt(down) + ' ' + cur + '، عدد السنين ' + years + '، والقسط الشهري ' + fmt(monthly) + ' ' + cur + '.';
      wa.href = 'https://wa.me/' + phoneNum + '?text=' + encodeURIComponent(msg);
    }
  };

  downInput.addEventListener('input', render);
  yearsSelect.addEventListener('change', render);
};

window.__siteInit();
