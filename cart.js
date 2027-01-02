/* سلة حكايات كوكي — من غير بوابة دفع.
   الطلب بيتحوّل لكود واحد يروح للبوت على تليجرام:
     o1-<رقم>x<كمية>_<رقم>x<كمية>-<الإجمالي>
   مثال: o1-1x1_3x1_6x1-249
   القيود (من وكيل البوت): حروف وأرقام و- و_ بس · أصناف لحد 10 · كمية 1–20 · الإجمالي أرقام بس · اللينك 64 حرف بالكتير.
   شكل الكود كله في دالة واحدة: buildOrderPayload() — لو الشكل اتغيّر، ده المكان الوحيد. */
(function (w) {
  'use strict';
  var KEY = 'koki_cart_v1';
  var MAX_ITEMS = 10, MIN_QTY = 1, MAX_QTY = 20;
  var BOT = 'https://t.me/HakayatKokiOrdersBot?start=';
  var cat = null, catPromise = null;

  function loadCatalog() {
    if (cat) return Promise.resolve(cat);
    if (catPromise) return catPromise;
    catPromise = fetch('/cart-catalog.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('catalog ' + r.status);
      return r.json();
    }).then(function (d) {
      cat = d.map || d; return cat;
    }).catch(function (e) {
      catPromise = null;           // المحاولة الجاية تعيد التحميل بدل ما تفضل معلّقة
      throw e;
    });
    return catPromise;
  }

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
  }
  function write(items) {
    localStorage.setItem(KEY, JSON.stringify(items));
    paint();
    document.dispatchEvent(new CustomEvent('cart:change', { detail: { items: items } }));
  }
  function priceOf(id) {
    var x = cat && cat[String(id)];
    return x ? Number(x.price) || 0 : 0;
  }
  function add(id, qty) {
    id = String(id); qty = Math.max(MIN_QTY, Math.min(MAX_QTY, qty || 1));
    var items = read(), found = false;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) { items[i].qty = Math.min(MAX_QTY, items[i].qty + qty); found = true; break; }
    }
    if (!found) {
      if (items.length >= MAX_ITEMS) return { ok: false, reason: 'limit' };
      items.push({ id: id, qty: qty });
    }
    write(items);
    return { ok: true, count: count() };
  }
  function setQty(id, qty) {
    var items = read();
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === String(id)) {
        items[i].qty = Math.max(0, Math.min(MAX_QTY, qty));
        if (!items[i].qty) items.splice(i, 1);
        break;
      }
    }
    write(items);
  }
  function remove(id) { setQty(id, 0); }
  function clear() { write([]); }
  function count() { return read().reduce(function (n, x) { return n + x.qty; }, 0); }
  function lines() {
    return read().map(function (x) {
      var c = cat && cat[x.id];
      return { id: x.id, qty: x.qty, name: c ? c.name : ('صنف ' + x.id), price: c ? Number(c.price) || 0 : 0 };
    });
  }
  function total() { return lines().reduce(function (s, l) { return s + l.price * l.qty; }, 0); }

  /* المكان الوحيد لشكل الكود */
  function buildOrderPayload(items, sum) {
    var parts = items.slice(0, MAX_ITEMS).map(function (l) {
      return String(l.id) + 'x' + Math.max(MIN_QTY, Math.min(MAX_QTY, l.qty));
    });
    return 'o1-' + parts.join('_') + '-' + String(Math.round(sum)).replace(/[^0-9]/g, '');
  }
  function orderLink() {
    var code = buildOrderPayload(lines(), total());
    return { code: code, url: BOT + encodeURIComponent(code), length: (BOT + code).length };
  }

  /* عدّاد السلة العائم */
  function paint() {
    var n = count(), el = document.getElementById('cartFab');
    if (!el) return;
    el.hidden = n === 0;
    el.querySelector('.n').textContent = n;
  }

  function inject() {
    if (!document.getElementById('cartFab') && count() >= 0) {
      var a = document.createElement('a');
      a.id = 'cartFab'; a.href = '/cart/'; a.hidden = true;
      a.setAttribute('aria-label', 'السلة');
      a.innerHTML = '🛒 <span class="n">0</span>';
      document.body.appendChild(a);
    }
    document.querySelectorAll('[data-cart-id]').forEach(function (b) {
      if (b.dataset.cartBound) return;
      b.dataset.cartBound = '1';
      b.addEventListener('click', function (e) {
        e.preventDefault();
        var r = add(b.dataset.cartId, 1);
        if (!r.ok) { b.textContent = 'السلة كاملة (10 أصناف)'; return; }
        var old = b.dataset.label || b.textContent;
        b.dataset.label = old;
        b.textContent = '✓ اتضاف للسلة';
        setTimeout(function () { b.textContent = old; }, 1400);
      });
    });
    paint();
  }

  loadCatalog().then(inject).catch(function () { inject(); });

  w.KokiCart = {
    add: add, setQty: setQty, remove: remove, clear: clear, count: count,
    lines: lines, total: total, orderLink: orderLink, buildOrderPayload: buildOrderPayload,
    loadCatalog: loadCatalog, MAX_ITEMS: MAX_ITEMS, MAX_QTY: MAX_QTY
  };
})(window);
