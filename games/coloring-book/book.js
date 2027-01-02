/* كتاب التلوين — محرّك العيّنة.
   غلاف ٣د، صفحات بتتقلب بالسحب من الشمال لليمين، وتلوين بالإصبع.
   كل حاجة محلية: مفيش مكتبة، مفيش إنترنت، مفيش دفع. */
(function () {
  'use strict';

  var PAGES = window.COLORING_PAGES || [];
  var BOOK = PAGES.slice();                /* الكتاب الكامل: كل الصفحات */
  var WHITE = '#FFFFFF';
  var PALETTE = ['#E8453C', '#F2801F', '#F7D046', '#5FB65A', '#0F6B5F', '#2E9BD6',
                 '#8FD3EE', '#8E6CE0', '#F06292', '#8D6E63', '#221E19', '#FFFFFF'];
  var COVER_COLORS = ['#F2B84B', '#E8734A', '#3FA796', '#2E6FA8', '#F6E3B8',
                      '#7E5BC4', '#E85D75', '#4CAF50'];

  function $(id) { return document.getElementById(id); }
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }

  var coverEl = $('cover'), bookEl = $('book'), vp = $('viewport'), track = $('track'),
      palEl = $('palette'), nameEl = $('pageName'), noEl = $('pageNo'),
      undoBtn = $('undo'), sheetEl = $('saved'), sheetImg = $('savedImg'), sheetTxt = $('savedTxt');

  var cur = 0;
  var color = PALETTE[0];
  var erasing = false;
  var stacks = BOOK.map(function () { return []; });
  var state = {};                           /* صفحات محفوظة لما نتنقل */
  var nodes = [];

  /* ---------- الرجوع للتطبيق ---------- */
  var embedded = (function () { try { return window.parent && window.parent !== window; } catch (e) { return true; } })();
  var backParam = (location.search.match(/[?&]back=([^&]+)/) || [])[1];
  var showBack = backParam === '1' || (backParam !== '0' && (embedded || window.history.length > 1));
  var cvBack = $('cvBack');
  if (cvBack && showBack) cvBack.hidden = false;
  if (cvBack) cvBack.addEventListener('click', function () {
    if (embedded) { try { window.parent.postMessage({ type: 'letters-game:back' }, '*'); return; } catch (e) { /* ignore */ } }
    if (window.history.length > 1) { window.history.back(); return; }
  });

  /* ---------- الغلاف: نلوّن الرسمة نفسها ---------- */
  function colorize(svg, colors) {
    var i = 0;
    return svg.replace(/fill="#fff"/g, function () { return 'fill="' + colors[i++ % colors.length] + '"'; });
  }
  if (PAGES[0]) $('coverArt').innerHTML = colorize(PAGES[0].svg, COVER_COLORS);

  /* ---------- بناء الصفحات ---------- */
  function buildPages() {
    track.innerHTML = BOOK.map(function (p, i) {
      return '<div class="leaf" data-i="' + i + '" style="z-index:' + (BOOK.length - i) + '">' +
        p.svg + '<span class="shade"></span></div>';
    }).join('');
    nodes = Array.prototype.slice.call(track.querySelectorAll('.leaf'));
    applyState();
  }

  function applyState() {
    nodes.forEach(function (n, k) {
      n.classList.remove('drag');
      n.style.transform = (k < cur) ? 'rotateY(-90deg)' : 'rotateY(0deg)';
      n.style.pointerEvents = (k === cur) ? 'auto' : 'none';
      var sh = n.querySelector('.shade');
      if (sh) sh.style.opacity = '0';
    });
  }

  function updateHeader() {
    nameEl.textContent = BOOK[cur].name;
    noEl.innerHTML = '<bdi>' + ar(cur + 1) + '</bdi><bdi>/</bdi><bdi>' + ar(BOOK.length) + '</bdi>';
    undoBtn.disabled = stacks[cur].length === 0;
  }

  function flip(i) {
    cur = Math.max(0, Math.min(BOOK.length - 1, i));
    applyState();
    updateHeader();
  }

  /* ---------- لوحة الألوان ---------- */
  function buildPalette() {
    palEl.innerHTML = PALETTE.map(function (c, i) {
      return '<button class="sw' + (i === 0 ? ' on' : '') + '" type="button" data-c="' + c +
        '" style="background:' + c + '" aria-label="لون ' + (i + 1) + '"></button>';
    }).join('');
  }
  palEl.addEventListener('click', function (e) {
    var b = e.target.closest('.sw');
    if (!b) return;
    color = b.dataset.c;
    setErase(false);
    Array.prototype.forEach.call(palEl.children, function (s) { s.classList.toggle('on', s === b); });
  });

  function setErase(on) {
    erasing = on;
    $('erase').classList.toggle('on', on);
    if (on) {
      Array.prototype.forEach.call(palEl.children, function (s) { s.classList.remove('on'); });
    } else {
      var first = palEl.querySelector('.sw[data-c="' + color + '"]');
      if (first && !palEl.querySelector('.sw.on')) first.classList.add('on');
    }
  }

  /* ---------- الرسم والتلوين ---------- */
  function regionAt(x, y) {
    var els = document.elementsFromPoint(x, y) || [];
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e && e.classList && e.classList.contains('rg') && nodes[cur] && nodes[cur].contains(e)) return e;
    }
    return null;
  }

  var lastPainted = null;

  function paint(x, y) {
    var el = regionAt(x, y);
    if (!el) return null;
    var want = erasing ? WHITE : color;
    var prev = el.style.fill || el.getAttribute('fill') || WHITE;
    if (prev.toUpperCase() === want.toUpperCase() && el.style.fill) return null;
    el.style.fill = want;
    var entry = { el: el, prev: prev };
    stacks[cur].push(entry);
    undoBtn.disabled = false;
    return entry;
  }

  function revert(entry) {
    if (!entry) return;
    entry.el.style.fill = entry.prev;
    var s = stacks[cur];
    var k = s.lastIndexOf(entry);
    if (k >= 0) s.splice(k, 1);
    undoBtn.disabled = s.length === 0;
  }

  /* ---------- السحب والتقليب ---------- */
  var down = false, sx = 0, sy = 0, dx = 0, swipe = false, w = 1;

  vp.addEventListener('pointerdown', function (e) {
    if (e.button && e.button !== 0) return;
    down = true; swipe = false; dx = 0;
    sx = e.clientX; sy = e.clientY;
    w = vp.getBoundingClientRect().width || 1;
    lastPainted = paint(e.clientX, e.clientY);
    e.preventDefault();
  }, { passive: false });

  vp.addEventListener('pointermove', function (e) {
    if (!down) return;
    dx = e.clientX - sx;
    var dy = e.clientY - sy;
    if (!swipe && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) {
      swipe = true;
      revert(lastPainted);
      lastPainted = null;
      nodes[cur].classList.add('drag');
    }
    if (swipe) {
      var prog = Math.max(0, Math.min(1, dx / (w * 0.72)));
      if (dx > 0 && cur < BOOK.length - 1) {
        nodes[cur].style.transform = 'rotateY(' + (-90 * prog) + 'deg)';
        var sh = nodes[cur].querySelector('.shade');
        if (sh) sh.style.opacity = String(0.15 + prog * 0.85);
      } else if (dx < 0 && cur > 0) {
        var bp = Math.max(0, Math.min(1, (-dx) / (w * 0.72)));
        nodes[cur - 1].classList.add('drag');
        nodes[cur - 1].style.transform = 'rotateY(' + (-90 * (1 - bp)) + 'deg)';
        var sh2 = nodes[cur - 1].querySelector('.shade');
        if (sh2) sh2.style.opacity = String((1 - bp) * 0.9);
      }
      e.preventDefault();
    }
  }, { passive: false });

  function endDrag() {
    if (!down) return;
    down = false;
    if (swipe) {
      if (dx > 55 && cur < BOOK.length - 1) {
        nodes[cur].style.transform = 'rotateY(-90deg)';
        var sh = nodes[cur].querySelector('.shade');
        if (sh) sh.style.opacity = '1';
        var from = cur;
        setTimeout(function () { if (cur === from) flip(from + 1); }, 500);
        setTimeout(function () { if (cur === from + 1) applyState(); }, 560);
      } else if (dx < -55 && cur > 0) {
        var back = cur - 1;
        nodes[back].classList.remove('drag');
        nodes[back].style.transform = 'rotateY(0deg)';
        var sh2 = nodes[back].querySelector('.shade');
        if (sh2) sh2.style.opacity = '0';
        setTimeout(function () { if (cur === back + 1) flip(back); }, 520);
      } else {
        applyState();
      }
    }
    swipe = false;
    lastPainted = null;
  }
  vp.addEventListener('pointerup', endDrag);
  vp.addEventListener('pointercancel', endDrag);
  vp.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------- تراجع / ممحاة / حفظ ---------- */
  undoBtn.addEventListener('click', function () {
    var e = stacks[cur].pop();
    if (!e) return;
    e.el.style.fill = e.prev;
    undoBtn.disabled = stacks[cur].length === 0;
  });
  $('erase').addEventListener('click', function () { setErase(!erasing); });

  var LINE_CSS = '.rg{stroke:#2B2620;stroke-width:13;stroke-linejoin:round;stroke-linecap:round}' +
                 '.ln{fill:none;stroke:#2B2620;stroke-width:13;stroke-linecap:round;stroke-linejoin:round}';

  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  $('save').addEventListener('click', function () {
    var svg = nodes[cur].querySelector('svg');
    if (!svg) return;
    var c = svg.cloneNode(true);
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    c.setAttribute('width', '1080');
    c.setAttribute('height', '1080');
    var st = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    st.appendChild(document.createTextNode(LINE_CSS));
    c.insertBefore(st, c.firstChild);
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = 1080; cv.height = 1080;
      var g = cv.getContext('2d');
      g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 1080, 1080);
      g.drawImage(img, 0, 0, 1080, 1080);
      var url = '';
      try { url = cv.toDataURL('image/png'); } catch (err) { url = ''; }
      if (!url) { alert('معلش، الحفظ مش شغال على الجهاز ده.'); return; }
      sheetImg.src = url;
      if (isIOS()) {
        sheetTxt.textContent = 'اضغط مطوّل على الصورة، وبعدين «حفظ في الصور».';
      } else {
        sheetTxt.textContent = 'الصورة اتحفظت في جهازك.';
        try {
          var a = document.createElement('a');
          a.href = url; a.download = 'koki-coloring-' + BOOK[cur].id + '.png';
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
        } catch (err2) { /* الصورة ظاهرة في الورقة */ }
      }
      sheetEl.hidden = false;
    };
    img.onerror = function () { alert('معلش، الحفظ مش شغال على الجهاز ده.'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
  });
  $('savedOk').addEventListener('click', function () { sheetEl.hidden = true; });

  /* ---------- فتح الكتاب ---------- */
  $('open').addEventListener('click', function () {
    coverEl.classList.remove('on');
    bookEl.classList.add('on');
    if (!nodes.length) buildPages();
    flip(0);
  });
  $('toCover').addEventListener('click', function () {
    bookEl.classList.remove('on');
    coverEl.classList.add('on');
  });

  buildPalette();
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
})();
