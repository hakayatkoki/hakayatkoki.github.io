/* لعبة التلوين — المحرّك.
   كل حاجة محلية: مفيش مكتبة، مفيش خط خارجي، مفيش إنترنت، مفيش دفع. */
(function () {
  'use strict';

  var PAGES = window.COLORING_PAGES || [];
  var WHITE = '#FFFFFF';
  var PALETTE = [
    '#E8453C', '#F2801F', '#F7D046', '#5FB65A', '#0F6B5F', '#2E9BD6',
    '#8FD3EE', '#8E6CE0', '#F06292', '#8D6E63', '#221E19', '#FFFFFF'
  ];

  function $(id) { return document.getElementById(id); }
  var pickEl = $('pick'), drawEl = $('draw'), gridEl = $('grid'), stageEl = $('stage'),
      palEl = $('palette'), nameEl = $('pageName'), sheetEl = $('saved'),
      sheetImg = $('savedImg'), sheetTxt = $('savedTxt'), undoBtn = $('undo');

  var color = PALETTE[0];
  var erasing = false;
  var drawing = false;
  var lastEl = null;
  var curPage = -1;
  var undoStack = [];
  var pageState = {};
  var soundOn = true;
  var actx = null;

  /* ---------- صوت خفيف عند التلوين ---------- */
  function blip(hex) {
    if (!soundOn) return;
    try {
      if (!actx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        actx = new AC();
      }
      if (actx.state === 'suspended') actx.resume();
      var o = actx.createOscillator(), g = actx.createGain();
      var n = parseInt(String(hex).slice(1, 3), 16) || 120;
      o.type = 'sine';
      o.frequency.value = 380 + (n % 60) * 6;
      g.gain.value = 0.05;
      o.connect(g); g.connect(actx.destination);
      var t = actx.currentTime;
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
      o.start(t); o.stop(t + 0.15);
    } catch (e) { /* الصوت مش أساسي */ }
  }

  /* ---------- شاشة اختيار الصفحة ---------- */
  function buildGrid() {
    gridEl.innerHTML = PAGES.map(function (p, i) {
      return '<button class="pcard" type="button" data-i="' + i + '">' +
        '<span class="dot"></span>' + p.svg +
        '<span>' + p.name + '</span></button>';
    }).join('');
  }

  gridEl.addEventListener('click', function (e) {
    var c = e.target.closest('.pcard');
    if (c) openPage(parseInt(c.dataset.i, 10));
  });

  function markUsed(i) {
    var c = gridEl.querySelector('.pcard[data-i="' + i + '"]');
    if (c && pageState[i]) c.classList.add('used');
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
    var all = palEl.querySelectorAll('.sw');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i] === b);
  });

  function setErase(on) {
    erasing = on;
    $('erase').classList.toggle('on', on);
    if (on) {
      var all = palEl.querySelectorAll('.sw');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    } else if (!palEl.querySelector('.sw.on')) {
      var first = palEl.querySelector('.sw[data-c="' + color + '"]');
      if (first) first.classList.add('on');
    }
  }

  /* ---------- صفحة الرسم ---------- */
  function openPage(i) {
    var p = PAGES[i];
    if (!p) return;
    if (curPage >= 0) pageState[curPage] = stageEl.innerHTML;
    curPage = i;
    nameEl.textContent = p.name;
    stageEl.innerHTML = pageState[i] || p.svg;
    undoStack = [];
    lastEl = null;
    syncUndo();
    pickEl.classList.remove('on');
    drawEl.classList.add('on');
    setErase(false);
  }

  $('toPick').addEventListener('click', backToPick);

  function backToPick() {
    if (curPage >= 0) {
      pageState[curPage] = stageEl.innerHTML;
      markUsed(curPage);
    }
    curPage = -1;
    drawEl.classList.remove('on');
    pickEl.classList.add('on');
  }

  /* ---------- التلوين باللمس ---------- */
  function regionAt(x, y) {
    var els = document.elementsFromPoint(x, y) || [];
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e && e.classList && e.classList.contains('rg') && stageEl.contains(e)) return e;
    }
    return null;
  }

  function paint(x, y) {
    var el = regionAt(x, y);
    if (!el || el === lastEl) return;
    lastEl = el;
    var want = erasing ? WHITE : color;
    var prev = el.style.fill || el.getAttribute('fill') || WHITE;
    if (prev.toUpperCase() === want.toUpperCase() && el.style.fill) return;
    el.style.fill = want;
    undoStack.push({ el: el, prev: prev });
    if (undoStack.length > 600) undoStack.shift();
    syncUndo();
    blip(want);
  }

  stageEl.addEventListener('pointerdown', function (e) {
    if (e.button && e.button !== 0) return;
    drawing = true;
    lastEl = null;
    paint(e.clientX, e.clientY);
    e.preventDefault();
  }, { passive: false });

  stageEl.addEventListener('pointermove', function (e) {
    if (!drawing) return;
    paint(e.clientX, e.clientY);
    e.preventDefault();
  }, { passive: false });

  window.addEventListener('pointerup', function () { drawing = false; lastEl = null; });
  window.addEventListener('pointercancel', function () { drawing = false; lastEl = null; });
  stageEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------- تراجع / مسح ---------- */
  function syncUndo() {
    undoBtn.disabled = undoStack.length === 0;
  }

  function undo() {
    var e = undoStack.pop();
    if (!e) return;
    if (e.list) {
      for (var i = 0; i < e.list.length; i++) e.list[i].el.style.fill = e.list[i].prev;
    } else {
      e.el.style.fill = e.prev;
    }
    syncUndo();
  }

  function clearAll() {
    var nodes = stageEl.querySelectorAll('.rg'), list = [];
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].style.fill) {
        list.push({ el: nodes[i], prev: nodes[i].style.fill });
        nodes[i].style.fill = '';
      }
    }
    if (!list.length) return;
    undoStack.push({ list: list });
    syncUndo();
  }

  undoBtn.addEventListener('click', undo);
  $('erase').addEventListener('click', function () { setErase(!erasing); });
  $('clear').addEventListener('click', clearAll);

  /* ---------- حفظ الصورة ---------- */
  var LINE_CSS = '.rg{stroke:#2B2620;stroke-width:13;stroke-linejoin:round;stroke-linecap:round}' +
                 '.ln{fill:none;stroke:#2B2620;stroke-width:13;stroke-linecap:round;stroke-linejoin:round}';

  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function save() {
    var svg = stageEl.querySelector('svg');
    if (!svg) return;
    var c = svg.cloneNode(true);
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    c.setAttribute('width', '1080');
    c.setAttribute('height', '1080');
    var st = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    st.appendChild(document.createTextNode(LINE_CSS));
    c.insertBefore(st, c.firstChild);
    var txt = new XMLSerializer().serializeToString(c);
    var img = new Image();
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = 1080; cv.height = 1080;
      var g = cv.getContext('2d');
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, 0, 1080, 1080);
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
          a.href = url;
          a.download = 'koki-coloring-' + ((PAGES[curPage] || {}).id || 'page') + '.png';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } catch (err2) { /* لو المتصفح رفض، الصورة ظاهرة في الورقة */ }
      }
      sheetEl.hidden = false;
    };
    img.onerror = function () { alert('معلش، الحفظ مش شغال على الجهاز ده.'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(txt);
  }

  $('save').addEventListener('click', save);
  $('savedOk').addEventListener('click', function () { sheetEl.hidden = true; });

  /* ---------- صوت ---------- */
  $('snd').addEventListener('click', function () {
    soundOn = !soundOn;
    this.classList.toggle('on', soundOn);
    this.textContent = soundOn ? '🔊' : '🔇';
  });

  /* ---------- رجوع للأبليكيشن ---------- */
  var embedded = false;
  try { embedded = window.parent && window.parent !== window; } catch (e) { embedded = true; }
  var backParam = (location.search.match(/[?&]back=([^&]+)/) || [])[1];
  var showBack = backParam === '1' ||
    (backParam !== '0' && (embedded || window.history.length > 1));
  if (showBack) $('back').hidden = false;
  $('back').addEventListener('click', function () {
    if (embedded) {
      try { window.parent.postMessage({ type: 'letters-game:back' }, '*'); return; } catch (e) { /* ignore */ }
    }
    if (window.history.length > 1) { window.history.back(); return; }
    location.href = '/';
  });

  /* ---------- إقلاع ---------- */
  buildGrid();
  buildPalette();
  syncUndo();
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
})();
