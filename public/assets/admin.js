(function () {
  document.querySelectorAll('[data-confirm]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (!window.confirm(form.getAttribute('data-confirm'))) e.preventDefault();
    });
  });

  var input = document.querySelector('[data-file-input]');
  var preview = document.querySelector('[data-upload-preview]');
  if (input && preview) {
    input.addEventListener('change', function () {
      preview.innerHTML = '';
      Array.prototype.slice.call(input.files).forEach(function (file) {
        if (!/^image\//.test(file.type)) return;
        var img = document.createElement('img');
        img.alt = '';
        img.src = URL.createObjectURL(file);
        preview.appendChild(img);
      });
    });
  }
})();

(function () {
  var radios = document.querySelectorAll('[data-price-mode]');
  var fields = document.querySelector('[data-price-fields]');
  if (!radios.length || !fields) return;
  var sync = function () {
    var mode = document.querySelector('[data-price-mode]:checked');
    var request = mode && mode.value === 'request';
    fields.classList.toggle('is-hidden', request);
  };
  radios.forEach(function (r) { r.addEventListener('change', sync); });
  sync();
})();

(function () {
  var radios = document.querySelectorAll('[data-down-type]');
  var fields = document.querySelector('[data-down-fields]');
  if (!radios.length || !fields) return;
  var sync = function () {
    var mode = document.querySelector('[data-down-type]:checked');
    fields.classList.toggle('is-hidden', !mode || !mode.value);
  };
  radios.forEach(function (r) { r.addEventListener('change', sync); });
  sync();
})();
