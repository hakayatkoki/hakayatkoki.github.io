/* Teddy jigsaw: one bear picture cut into real interlocking pieces. */
(function (global) {
    'use strict';

    var TEXT = {
        ar: { play: 'يلا نلعب', again: 'من جديد', next: 'التالي', done: 'برافو!', of: 'من', back: 'رجوع إلى الألعاب', dir: 'rtl', label: 'البازل', winSub: 'ركّبت الصورة كلها' },
        en: { play: 'Let’s play', again: 'Again', next: 'Next', done: 'Well done!', of: 'of', back: 'Back to games', dir: 'ltr', label: 'Jigsaw', winSub: 'You finished the picture' }
    };
    var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

    var LEVELS = [
        { n: 8, cols: 2, rows: 4, sc: 2, sr: 4 },
        { n: 12, cols: 3, rows: 4, sc: 3, sr: 4 },
        { n: 18, cols: 3, rows: 6, sc: 3, sr: 6 },
        { n: 24, cols: 4, rows: 6, sc: 4, sr: 6 }
    ];
    /* how strong the hint picture is under the pieces, per stage */
    var GUIDE_OP = [0.22, 0.19, 0.15, 0.11];

    var VBW = 390, VBH = 656, M = 3;
    var ARTW = 260, ARTH = 282;
    var PIC = { x: 57, y: 16, w: 276, h: 298 };
    var TRAY = { x: 2, y: 340, w: 386, h: 306 };
    var PICS = [
        { key: 'bear', ar: 'الدبدوب', en: 'Teddy' },
        { key: 'princess', ar: 'الأميرة', en: 'Princess' },
        { key: 'hero', ar: 'البطل', en: 'Hero' },
        { key: 'castle', ar: 'القصر', en: 'Castle' }
    ];
    var GRADS = {
        bear: ['#fff4e0', '#ffe4c0', '#ffd2a4'],
        princess: ['#ffeaf7', '#ffd3ee', '#eec6ff'],
        hero: ['#33538a', '#1d3257', '#101b30'],
        castle: ['#c6e8ff', '#e7f5ff', '#ffe2b4']
    };
    var SVGNS = 'http://www.w3.org/2000/svg';
    var XLINK = 'http://www.w3.org/1999/xlink';
    var STORE = 'kokitb-jigsaw-unlocked';

    var root, svg, clipBox, guide, layer, targetEl, board;
    var chipsEl, shapesEl, statusEl, playBtn, againBtn, nextBtn, backBtn, won = false;
    var cur = 'bear';
    var lang = 'ar';
    var levelIdx = 0, unlocked = 1;
    var pieces = [];
    var playing = false, selected = null, drag = null, placedCount = 0;
    var actx = null;

    function num(n) {
        var s = String(n);
        if (lang !== 'ar') return s;
        return s.split('').map(function (d) { return AR[+d]; }).join('');
    }
    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
    function f(v) { return Math.round(v * 100) / 100; }

    function el(tag, attrs) {
        var e = document.createElementNS(SVGNS, tag);
        if (attrs) for (var k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
        return e;
    }
    function artUse(key) {
        var u = el('use');
        u.setAttribute('transform', 'translate(' + PIC.x + ' ' + PIC.y + ') scale(' + f(PIC.w / ARTW) + ' ' + f(PIC.h / ARTH) + ')');
        u.setAttribute('href', '#tb-art-' + key);
        u.setAttributeNS(XLINK, 'xlink:href', '#tb-art-' + key);
        return u;
    }
    function artSrc(key) {
        var A = global.TEDDY_ART;
        return (A && A[key]) ? String(A[key]) : '';
    }
    function artImage(key) {
        return '<image href="' + artSrc(key) + '" x="0" y="0" width="' + ARTW + '" height="' + ARTH +
            '" preserveAspectRatio="xMidYMid slice"/>';
    }
    function rng(seed) {
        var s = seed >>> 0;
        return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    }
    function shuffle(a) {
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    /* ---------- the picture ---------- */

    function heart(x, y, sz, fill, op) {
        return '<path d="M' + x + ' ' + (y + sz * 0.62) + ' C' + (x - sz) + ' ' + (y - sz * 0.4) + ' ' + (x - sz * 0.5) + ' ' + (y - sz * 1.5) + ' ' + x + ' ' + (y - sz * 0.5) +
            ' C' + (x + sz * 0.5) + ' ' + (y - sz * 1.5) + ' ' + (x + sz) + ' ' + (y - sz * 0.4) + ' ' + x + ' ' + (y + sz * 0.62) + ' Z" fill="' + (fill || '#ffc9b2') + '" opacity="' + (op == null ? .8 : op) + '"/>';
    }

    function sparkle(x, y, r, fill, op) {
        var q = r * 0.3;
        return '<path d="M' + x + ' ' + (y - r) + ' Q' + (x + q) + ' ' + (y - q) + ' ' + (x + r) + ' ' + y +
            ' Q' + (x + q) + ' ' + (y + q) + ' ' + x + ' ' + (y + r) +
            ' Q' + (x - q) + ' ' + (y + q) + ' ' + (x - r) + ' ' + y +
            ' Q' + (x - q) + ' ' + (y - q) + ' ' + x + ' ' + (y - r) + ' Z" fill="' + (fill || '#fff') + '" opacity="' + (op == null ? .95 : op) + '"/>';
    }

    function rg(id, stops, cx, cy, r) {
        var o = '<radialGradient id="' + id + '" cx="' + (cx || '50%') + '" cy="' + (cy || '50%') + '" r="' + (r || '70%') + '">';
        for (var i = 0; i < stops.length; i++) {
            o += '<stop offset="' + stops[i][0] + '" stop-color="' + stops[i][1] + '"' + (stops[i].length > 2 ? ' stop-opacity="' + stops[i][2] + '"' : '') + '/>';
        }
        return o + '</radialGradient>';
    }
    function lg(id, stops, x1, y1, x2, y2) {
        var o = '<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">';
        for (var i = 0; i < stops.length; i++) {
            o += '<stop offset="' + stops[i][0] + '" stop-color="' + stops[i][1] + '"' + (stops[i].length > 2 ? ' stop-opacity="' + stops[i][2] + '"' : '') + '/>';
        }
        return o + '</linearGradient>';
    }

    /* ---- shared bits ---- */

    function burst(cx, cy, r, color, n, op) {
        var s = '<g opacity="' + (op == null ? .85 : op) + '">';
        s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 1.5) + '" fill="url(#PX-fireglow)"/>';
        for (var i = 0; i < n; i++) {
            var a = (i / n) * Math.PI * 2 + .2;
            var x1 = cx + Math.cos(a) * r * .18, y1 = cy + Math.sin(a) * r * .18;
            var x2 = cx + Math.cos(a) * r, y2 = cy + Math.sin(a) * r;
            s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" stroke="' + color + '" stroke-width="1.6" stroke-linecap="round"/>';
            s += '<circle cx="' + f(x2) + '" cy="' + f(y2) + '" r="1.9" fill="' + color + '"/>';
        }
        s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * .16) + '" fill="#fff" opacity=".9"/>';
        return s + '</g>';
    }

    /* ---- teddy ---- */

    function defsBear(px) {
        return rg(px + '-bg', [[0, '#fffdf8'], [.5, '#ffeed6'], [1, '#f3caa0']], '50%', '32%', '78%') +
            rg(px + '-vig', [[.55, '#b07a4a', 0], [1, '#8a5a2f', .22]], '50%', '45%', '72%') +
            rg(px + '-fur', [[0, '#c79367'], [.45, '#a97a4c'], [1, '#7a5030']], '33%', '24%', '86%') +
            rg(px + '-fur2', [[0, '#bd8a5d'], [.5, '#9d6d43'], [1, '#72492a']], '35%', '22%', '82%') +
            rg(px + '-belly', [[0, '#fbead2'], [.6, '#eed3b0'], [1, '#d4ab7d']], '42%', '32%', '80%') +
            rg(px + '-muz', [[0, '#fef6ea'], [1, '#e7c8a2']], '40%', '30%', '80%') +
            rg(px + '-nose', [[0, '#6d4832'], [1, '#2b1a10']], '34%', '28%', '78%') +
            rg(px + '-inner', [[0, '#efbd98'], [1, '#c4855f']], '40%', '32%', '80%') +
            rg(px + '-shadow', [[0, '#9a6234', .4], [.65, '#9a6234', .13], [1, '#9a6234', 0]], '50%', '50%', '50%') +
            lg(px + '-sheen', [[0, '#ffffff', .5], [1, '#ffffff', 0]], 0, 0, .55, 1);
    }

    function artBear(px) {
        var s = '<rect x="0" y="0" width="260" height="282" fill="url(#' + px + '-bg)"/>';
        s += '<rect x="0" y="0" width="260" height="282" fill="url(#' + px + '-vig)"/>';
        var dots = [[24, 42, 6], [48, 96, 3.4], [232, 36, 5], [254, 96, 3.4], [18, 196, 4.4], [246, 206, 6], [40, 262, 3.6], [238, 264, 4.4], [138, 20, 3.4], [178, 272, 3.4]];
        for (var i = 0; i < dots.length; i++) s += '<circle cx="' + dots[i][0] + '" cy="' + dots[i][1] + '" r="' + dots[i][2] + '" fill="#fff" opacity=".5"/>';
        s += heart(58, 34, 7, '#ffb9a2', .85) + heart(224, 52, 6, '#ffc9b2', .8) + heart(198, 22, 4.6, '#ffd9c6', .85);
        s += '<ellipse cx="140" cy="277" rx="88" ry="16" fill="url(#' + px + '-shadow)"/>';
        // ears
        s += '<circle cx="84" cy="63" r="31" fill="url(#' + px + '-fur)"/><circle cx="84" cy="63" r="17" fill="url(#' + px + '-inner)"/>';
        s += '<circle cx="196" cy="63" r="31" fill="url(#' + px + '-fur)"/><circle cx="196" cy="63" r="17" fill="url(#' + px + '-inner)"/>';
        // body + belly
        s += '<ellipse cx="140" cy="214" rx="73" ry="62" fill="url(#' + px + '-fur2)"/>';
        s += '<ellipse cx="140" cy="222" rx="45" ry="47" fill="url(#' + px + '-belly)"/>';
        // arms
        s += '<ellipse cx="70" cy="206" rx="26" ry="41" fill="url(#' + px + '-fur2)" transform="rotate(-16 70 206)"/>';
        s += '<ellipse cx="210" cy="206" rx="26" ry="41" fill="url(#' + px + '-fur2)" transform="rotate(16 210 206)"/>';
        // feet
        s += '<ellipse cx="102" cy="271" rx="34" ry="26" fill="url(#' + px + '-fur2)"/><ellipse cx="102" cy="275" rx="18" ry="13" fill="url(#' + px + '-belly)"/>';
        s += '<ellipse cx="178" cy="271" rx="34" ry="26" fill="url(#' + px + '-fur2)"/><ellipse cx="178" cy="275" rx="18" ry="13" fill="url(#' + px + '-belly)"/>';
        // head
        s += '<circle cx="140" cy="101" r="58" fill="url(#' + px + '-fur)"/>';
        // fur rim light top-left
        s += '<path d="M92 78 A58 58 0 0 1 176 58" fill="none" stroke="url(#' + px + '-sheen)" stroke-width="7" stroke-linecap="round" opacity=".75"/>';
        s += '<path d="M62 84 A31 31 0 0 1 104 48" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>';
        s += '<path d="M76 178 A73 62 0 0 1 168 160" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".22"/>';
        // muzzle
        s += '<ellipse cx="140" cy="127" rx="35" ry="26" fill="url(#' + px + '-muz)"/>';
        // cheeks
        s += '<circle cx="103" cy="119" r="11" fill="#e08f7c" opacity=".33"/><circle cx="177" cy="119" r="11" fill="#e08f7c" opacity=".33"/>';
        // eyes
        s += '<circle cx="118" cy="99" r="7.4" fill="#3a2417"/><circle cx="162" cy="99" r="7.4" fill="#3a2417"/>';
        s += '<circle cx="120.6" cy="96.2" r="2.7" fill="#fff" opacity=".95"/><circle cx="164.6" cy="96.2" r="2.7" fill="#fff" opacity=".95"/>';
        s += '<circle cx="115.4" cy="102" r="1.3" fill="#fff" opacity=".7"/><circle cx="159.4" cy="102" r="1.3" fill="#fff" opacity=".7"/>';
        // nose + mouth
        s += '<ellipse cx="140" cy="123" rx="11.5" ry="8.8" fill="url(#' + px + '-nose)"/>';
        s += '<ellipse cx="136.6" cy="120" rx="3.6" ry="2.3" fill="#fff" opacity=".55"/>';
        s += '<path d="M140 132 q -10 13 -19 4 M140 132 q 10 13 19 4" fill="none" stroke="#3f2b1e" stroke-width="3.1" stroke-linecap="round"/>';
        // a couple of fur tufts for texture
        s += '<path d="M112 74 q10 -9 22 -4" fill="none" stroke="#6f4a2a" stroke-width="2.2" stroke-linecap="round" opacity=".22"/>';
        s += '<path d="M168 82 q10 -6 16 4" fill="none" stroke="#6f4a2a" stroke-width="2.2" stroke-linecap="round" opacity=".2"/>';
        s += sparkle(214, 128, 7, '#fff', .7) + sparkle(38, 150, 5.5, '#fff', .6);
        return s;
    }

    /* ---- fairy princess ---- */

    function defsPrincess(px) {
        return rg(px + '-bg', [[0, '#fff6fc'], [.45, '#ffdcf2'], [1, '#e8c8ff']], '50%', '26%', '80%') +
            rg(px + '-garden', [[0, '#cdeecb', .95], [1, '#8fce9a', .25]], '50%', '60%', '62%') +
            rg(px + '-glow', [[0, '#ffffff', .85], [.55, '#ffe4f6', .35], [1, '#ffd0ee', 0]], '50%', '50%', '50%') +
            rg(px + '-wing', [[0, '#ffffff', .92], [.45, '#ffe0f4', .78], [1, '#ffb4e2', .5]], '30%', '30%', '80%') +
            lg(px + '-gown', [[0, '#ffb3d5'], [.45, '#ff6fae'], [1, '#d63a78']], .2, 0, .8, 1) +
            lg(px + '-gown2', [[0, '#fff0f7', .95], [1, '#ffc2dd', .6]], 0, 0, 0, 1) +
            rg(px + '-skin', [[0, '#ffe6ce'], [.7, '#fbd0ac'], [1, '#efb98f']], '36%', '28%', '82%') +
            lg(px + '-hair', [[0, '#ffe0a3'], [.45, '#f0bd63'], [1, '#b8813a']], .1, 0, .9, 1) +
            lg(px + '-gold', [[0, '#fff3c4'], [.4, '#ffd24a'], [1, '#d99a1e']], 0, 0, .6, 1) +
            rg(px + '-gem', [[0, '#ffd6f2'], [.45, '#ff5fb0'], [1, '#a41f6b']], '34%', '28%', '80%') +
            rg(px + '-shadow', [[0, '#a465a0', .28], [1, '#a465a0', 0]], '50%', '50%', '50%');
    }

    function flower(x, y, r, petal, core) {
        var s = '';
        for (var i = 0; i < 5; i++) {
            var a = (i / 5) * Math.PI * 2 - Math.PI / 2;
            s += '<circle cx="' + f(x + Math.cos(a) * r * .62) + '" cy="' + f(y + Math.sin(a) * r * .62) + '" r="' + f(r * .52) + '" fill="' + petal + '" opacity=".92"/>';
        }
        return s + '<circle cx="' + x + '" cy="' + y + '" r="' + f(r * .34) + '" fill="' + core + '"/>';
    }

    function artPrincess(px) {
        var s = '<rect x="0" y="0" width="260" height="282" fill="url(#' + px + '-bg)"/>';
        // garden
        s += '<ellipse cx="34" cy="248" rx="86" ry="70" fill="url(#' + px + '-garden)"/>';
        s += '<ellipse cx="232" cy="252" rx="80" ry="66" fill="url(#' + px + '-garden)"/>';
        s += '<ellipse cx="130" cy="288" rx="150" ry="46" fill="#7cc78b" opacity=".45"/>';
        var fl = [[18, 210, 11], [42, 236, 8], [16, 258, 9], [236, 208, 10], [252, 238, 8], [226, 258, 9], [60, 268, 7], [204, 272, 7], [34, 178, 7], [244, 176, 7]];
        for (var i = 0; i < fl.length; i++) s += flower(fl[i][0], fl[i][1], fl[i][2], i % 3 ? '#ffd3e6' : '#fff0f6', '#ffd24a');
        // wings: glow then petals
        s += '<ellipse cx="130" cy="164" rx="104" ry="72" fill="url(#' + px + '-glow)"/>';
        s += '<g opacity=".92" stroke="#ffffff" stroke-width="1.6" stroke-opacity=".75">';
        s += '<path d="M104 148 C58 104 20 116 22 148 C24 180 68 186 104 168 Z" fill="url(#' + px + '-wing)"/>';
        s += '<path d="M98 186 C50 178 26 204 38 226 C50 246 88 234 104 206 Z" fill="url(#' + px + '-wing)"/>';
        s += '<path d="M156 148 C202 104 240 116 238 148 C236 180 192 186 156 168 Z" fill="url(#' + px + '-wing)"/>';
        s += '<path d="M162 186 C210 178 234 204 222 226 C210 246 172 234 156 206 Z" fill="url(#' + px + '-wing)"/>';
        s += '</g>';
        s += '<g stroke="#ffffff" stroke-width="1" opacity=".55" fill="none">';
        s += '<path d="M100 152 q-34 -22 -62 -8"/><path d="M100 176 q-30 6 -46 30"/>';
        s += '<path d="M160 152 q34 -22 62 -8"/><path d="M160 176 q30 6 46 30"/>';
        s += '</g>';
        // skirt
        s += '<path d="M104 196 C78 224 62 258 58 282 L202 282 C198 258 182 224 156 196 Z" fill="url(#' + px + '-gown)"/>';
        s += '<path d="M130 200 C112 226 100 256 96 282 L164 282 C160 256 148 226 130 200 Z" fill="url(#' + px + '-gown2)" opacity=".55"/>';
        s += '<path d="M104 196 C78 224 62 258 58 282" fill="none" stroke="#ffffff" stroke-width="1.6" opacity=".45"/>';
        s += '<path d="M156 196 C182 224 198 258 202 282" fill="none" stroke="#ffffff" stroke-width="1.6" opacity=".45"/>';
        var sp = [[84, 240, 4], [176, 246, 4], [130, 262, 5], [106, 268, 3.4], [154, 274, 3.6], [70, 272, 3.4], [190, 268, 3.4]];
        for (var j = 0; j < sp.length; j++) s += sparkle(sp[j][0], sp[j][1], sp[j][2], '#ffffff', .9);
        // bodice
        s += '<path d="M112 152 q18 -11 36 0 l7 30 q-25 11 -50 0 Z" fill="url(#' + px + '-gown)"/>';
        s += '<path d="M118 158 q12 -7 24 0 l3 12 q-15 6 -30 0 Z" fill="#ffffff" opacity=".35"/>';
        s += '<circle cx="130" cy="184" r="5" fill="url(#' + px + '-gem)"/><circle cx="128.4" cy="182.4" r="1.6" fill="#fff" opacity=".8"/>';
        // arms
        s += '<ellipse cx="100" cy="184" rx="10.5" ry="21" fill="url(#' + px + '-skin)" transform="rotate(18 100 184)"/>';
        s += '<ellipse cx="160" cy="184" rx="10.5" ry="21" fill="url(#' + px + '-skin)" transform="rotate(-18 160 184)"/>';
        s += '<circle cx="92" cy="202" r="8" fill="url(#' + px + '-skin)"/><circle cx="168" cy="202" r="8" fill="url(#' + px + '-skin)"/>';
        // hair back
        s += '<path d="M84 108 C80 60 104 40 130 40 C156 40 180 60 176 108 C186 140 186 160 178 174 C172 150 170 132 166 122 L94 122 C90 132 88 150 82 174 C74 160 74 140 84 108 Z" fill="url(#' + px + '-hair)"/>';
        // neck + face
        s += '<rect x="122" y="132" width="16" height="16" fill="url(#' + px + '-skin)"/>';
        s += '<circle cx="130" cy="104" r="38" fill="url(#' + px + '-skin)"/>';
        // fringe
        s += '<path d="M92 100 C94 66 112 52 130 52 C150 52 168 66 168 98 C160 84 148 76 130 78 C112 80 100 88 92 100 Z" fill="url(#' + px + '-hair)"/>';
        s += '<path d="M100 74 C110 60 122 56 134 56" fill="none" stroke="#fff6d8" stroke-width="3" stroke-linecap="round" opacity=".65"/>';
        s += '<path d="M92 106 C86 128 88 150 96 168" fill="none" stroke="url(#' + px + '-hair)" stroke-width="10" stroke-linecap="round"/>';
        s += '<path d="M168 106 C174 128 172 150 164 168" fill="none" stroke="url(#' + px + '-hair)" stroke-width="10" stroke-linecap="round"/>';
        // tiara
        s += '<path d="M106 60 L112 42 L121 54 L130 36 L139 54 L148 42 L154 60 Z" fill="url(#' + px + '-gold)" stroke="#c08f24" stroke-width="1.2"/>';
        s += '<circle cx="130" cy="50" r="4.2" fill="url(#' + px + '-gem)"/><circle cx="128.6" cy="48.4" r="1.4" fill="#fff" opacity=".85"/>';
        s += '<circle cx="113" cy="55" r="2.4" fill="#fff" opacity=".85"/><circle cx="147" cy="55" r="2.4" fill="#fff" opacity=".85"/>';
        // face
        s += '<circle cx="116" cy="106" r="5.4" fill="#3f5d8f"/><circle cx="144" cy="106" r="5.4" fill="#3f5d8f"/>';
        s += '<circle cx="116" cy="106" r="2.4" fill="#12233d"/><circle cx="144" cy="106" r="2.4" fill="#12233d"/>';
        s += '<circle cx="117.8" cy="103.8" r="2" fill="#fff"/><circle cx="145.8" cy="103.8" r="2" fill="#fff"/>';
        s += '<circle cx="113.6" cy="108.6" r=".9" fill="#fff" opacity=".8"/><circle cx="141.6" cy="108.6" r=".9" fill="#fff" opacity=".8"/>';
        s += '<path d="M109 97 q7 -5 14 -1" fill="none" stroke="#6b4a2a" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>';
        s += '<path d="M137 96 q7 -4 14 1" fill="none" stroke="#6b4a2a" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>';
        s += '<circle cx="107" cy="118" r="7.5" fill="#f28fa5" opacity=".45"/><circle cx="153" cy="118" r="7.5" fill="#f28fa5" opacity=".45"/>';
        s += '<path d="M123 120 q7 8 14 0" fill="none" stroke="#c9506a" stroke-width="2.6" stroke-linecap="round"/>';
        // wand
        s += '<path d="M188 214 L172 176" stroke="url(#' + px + '-gold)" stroke-width="5" stroke-linecap="round"/>';
        s += '<circle cx="170" cy="170" r="17" fill="url(#' + px + '-glow)"/>';
        s += '<path d="M170 154 L175 165 L187 170 L175 175 L170 187 L165 175 L153 170 L165 165 Z" fill="url(#' + px + '-gold)" stroke="#fff3c4" stroke-width="1.2"/>';
        s += sparkle(170, 170, 5, '#fff', .95);
        s += sparkle(60, 96, 8, '#fff', .9) + sparkle(206, 118, 6, '#fff', .85) + sparkle(74, 152, 5, '#ffe9f8', .9);
        s += sparkle(150, 62, 4.4, '#fff', .8) + sparkle(44, 60, 5.5, '#fff', .8);
        return s;
    }

    /* ---- armoured hero ---- */

    function defsHero(px) {
        return rg(px + '-bg', [[0, '#3d66a8'], [.45, '#1d3560'], [1, '#0a1324']], '50%', '34%', '76%') +
            rg(px + '-halo', [[0, '#8fc4ff', .5], [.5, '#5a8fd8', .18], [1, '#2a4a7d', 0]], '50%', '50%', '50%') +
            rg(px + '-red', [[0, '#ff6b6f'], [.35, '#e0202c'], [.78, '#a80f18'], [1, '#6d0a11']], '30%', '22%', '88%') +
            rg(px + '-red2', [[0, '#f04a4f'], [.5, '#c31a24'], [1, '#7d0d14']], '35%', '20%', '85%') +
            lg(px + '-gold', [[0, '#fff6d0'], [.22, '#ffdc7a'], [.6, '#e8a92a'], [1, '#a9700f']], .1, 0, .9, 1) +
            rg(px + '-gold2', [[0, '#fff2c0'], [.5, '#f0b432'], [1, '#9c6608']], '34%', '26%', '82%') +
            rg(px + '-eye', [[0, '#ffffff'], [.5, '#cdf3ff'], [1, '#5fd0f5']], '50%', '50%', '60%') +
            lg(px + '-steel', [[0, '#ffffff', .75], [.5, '#dbe8f5', .18], [1, '#ffffff', 0]], 0, 0, .8, 1) +
            rg(px + '-core', [[0, '#ffffff'], [.45, '#8fe6ff'], [1, '#2a9fd6']], '50%', '50%', '60%');
    }

    function artHero(px) {
        var s = '<rect x="0" y="0" width="260" height="282" fill="url(#' + px + '-bg)"/>';
        s += '<ellipse cx="130" cy="120" rx="118" ry="112" fill="url(#' + px + '-halo)"/>';
        // shoulders
        s += '<path d="M4 282 q10 -66 76 -84 l100 0 q66 18 76 84 Z" fill="url(#' + px + '-red2)"/>';
        s += '<path d="M20 282 q10 -50 62 -66 l96 0 q52 16 62 66 Z" fill="url(#' + px + '-red)"/>';
        s += '<path d="M26 268 q16 -40 60 -52" fill="none" stroke="url(#' + px + '-steel)" stroke-width="7" stroke-linecap="round" opacity=".5"/>';
        s += '<path d="M234 268 q-16 -40 -60 -52" fill="none" stroke="url(#' + px + '-steel)" stroke-width="5" stroke-linecap="round" opacity=".3"/>';
        s += '<path d="M96 206 l68 0 l-4 14 l-60 0 Z" fill="url(#' + px + '-gold)" opacity=".85"/>';
        // neck
        s += '<rect x="112" y="196" width="36" height="26" fill="#7d0d14"/>';
        s += '<rect x="116" y="198" width="28" height="8" fill="#c31a24" opacity=".8"/>';
        // helmet dome
        s += '<path d="M130 22 q70 0 70 80 v30 q0 64 -70 64 q-70 0 -70 -64 v-30 q0 -80 70 -80 Z" fill="url(#' + px + '-red)"/>';
        s += '<path d="M130 22 q70 0 70 80 v30 q0 64 -70 64 q-70 0 -70 -64 v-30 q0 -80 70 -80 Z" fill="none" stroke="#6d0a11" stroke-width="3.5"/>';
        // specular streak on the dome
        s += '<path d="M84 96 q10 -52 52 -58 q-26 20 -28 60 Z" fill="url(#' + px + '-steel)" opacity=".65"/>';
        s += '<path d="M196 108 q-6 -34 -28 -48" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".22"/>';
        // gold faceplate
        s += '<path d="M130 54 q44 0 44 56 v24 q0 48 -44 48 q-44 0 -44 -48 v-24 q0 -56 44 -56 Z" fill="url(#' + px + '-gold)"/>';
        s += '<path d="M130 54 q44 0 44 56 v24 q0 48 -44 48 q-44 0 -44 -48 v-24 q0 -56 44 -56 Z" fill="none" stroke="#8a5c07" stroke-width="2.6"/>';
        s += '<path d="M130 56 q40 0 40 52 v4 q-40 -14 -80 0 v-4 q0 -52 40 -52 Z" fill="#fff3c4" opacity=".45"/>';
        // eyes with glow
        s += '<ellipse cx="108" cy="112" rx="18" ry="11" fill="#0b1a2a" opacity=".55"/>';
        s += '<ellipse cx="152" cy="112" rx="18" ry="11" fill="#0b1a2a" opacity=".55"/>';
        s += '<path d="M96 110 l24 6 l-2 9 l-24 -6 Z" fill="url(#' + px + '-eye)"/>';
        s += '<path d="M164 110 l-24 6 l2 9 l24 -6 Z" fill="url(#' + px + '-eye)"/>';
        s += '<path d="M96 110 l24 6 l-2 9 l-24 -6 Z" fill="none" stroke="#ffffff" stroke-width="1.4" opacity=".9"/>';
        s += '<path d="M164 110 l-24 6 l2 9 l24 -6 Z" fill="none" stroke="#ffffff" stroke-width="1.4" opacity=".9"/>';
        // mouth vent
        s += '<path d="M112 168 q18 12 36 0" fill="none" stroke="#8a5c07" stroke-width="3.4" stroke-linecap="round"/>';
        s += '<path d="M116 160 l28 0" fill="none" stroke="#8a5c07" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>';
        // nose ridge
        s += '<rect x="125" y="140" width="10" height="26" rx="4" fill="url(#' + px + '-gold2)" stroke="#8a5c07" stroke-width="1.6"/>';
        // ear discs
        s += '<circle cx="60" cy="120" r="18" fill="url(#' + px + '-gold2)"/><circle cx="60" cy="120" r="7.5" fill="#8a5c07"/>';
        s += '<circle cx="200" cy="120" r="18" fill="url(#' + px + '-gold2)"/><circle cx="200" cy="120" r="7.5" fill="#8a5c07"/>';
        s += '<circle cx="57" cy="116" r="3" fill="#fff6d0" opacity=".85"/><circle cx="197" cy="116" r="3" fill="#fff6d0" opacity=".85"/>';
        // chest core
        s += '<circle cx="130" cy="250" r="26" fill="url(#' + px + '-gold2)"/>';
        s += '<circle cx="130" cy="250" r="17" fill="#0b1a2a"/>';
        s += '<circle cx="130" cy="250" r="14" fill="url(#' + px + '-core)"/>';
        s += '<circle cx="126" cy="245" r="4.4" fill="#fff" opacity=".9"/>';
        // rim light along the helmet edge
        s += '<path d="M78 74 A70 80 0 0 1 168 26" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity=".35"/>';
        s += sparkle(214, 44, 6, '#cdf3ff', .8) + sparkle(44, 60, 5, '#cdf3ff', .7);
        return s;
    }

    /* ---- storybook castle ---- */

    function defsCastle(px) {
        return lg(px + '-sky', [[0, '#16265c'], [.34, '#2f4a9c'], [.62, '#7a6cb8'], [.84, '#d98bb0'], [1, '#f5b98a']], 0, 0, 0, 1) +
            rg(px + '-glow', [[0, '#ffe9a8', .8], [.5, '#ffc46a', .28], [1, '#ff9f4a', 0]], '50%', '50%', '50%') +
            lg(px + '-stone', [[0, '#fff4e2'], [.45, '#f0dcc0'], [1, '#c9a880']], .1, 0, .9, 1) +
            lg(px + '-stone2', [[0, '#f7e7cd'], [.5, '#e2c9a5'], [1, '#b08f68']], .1, 0, .9, 1) +
            lg(px + '-spire', [[0, '#7fb2f0'], [.4, '#3f6dc4'], [1, '#1c3a7a']], .15, 0, .85, 1) +
            rg(px + '-win', [[0, '#fff6cf'], [.45, '#ffd166'], [1, '#f0902a']], '50%', '40%', '62%') +
            rg(px + '-fireglow', [[0, '#ffffff', .55], [.45, '#ffd6f2', .22], [1, '#ffb0e0', 0]], '50%', '50%', '50%') +
            lg(px + '-bush', [[0, '#2f6b4a'], [1, '#123527']], 0, 0, 0, 1) +
            lg(px + '-path', [[0, '#ffd9a0'], [.5, '#c99a6a'], [1, '#7a5a42']], 0, 0, 0, 1);
    }

    function artCastle(px) {
        var s = '<rect x="0" y="0" width="260" height="282" fill="url(#' + px + '-sky)"/>';
        var st = [[20, 40, 1.6], [56, 22, 1.2], [92, 48, 1.5], [128, 18, 1.1], [160, 36, 1.4], [196, 20, 1.3], [228, 44, 1.6], [246, 26, 1.1], [40, 70, 1], [216, 74, 1]];
        for (var i = 0; i < st.length; i++) s += '<circle cx="' + st[i][0] + '" cy="' + st[i][1] + '" r="' + st[i][2] + '" fill="#fff" opacity=".8"/>';
        s += '<g opacity=".22" fill="#ffffff"><ellipse cx="46" cy="92" rx="34" ry="12"/><ellipse cx="74" cy="86" rx="22" ry="9"/><ellipse cx="196" cy="104" rx="30" ry="11"/><ellipse cx="222" cy="98" rx="20" ry="8"/></g>';
        s = s.replace(/url\(#PX-/g, 'url(#' + px + '-');
        s += burst(56, 52, 30, '#ffd6f2', 14, .9).replace(/PX-/g, px + '-');
        s += burst(214, 40, 26, '#cdf3ff', 12, .85).replace(/PX-/g, px + '-');
        s += burst(178, 86, 18, '#ffe9a8', 10, .7).replace(/PX-/g, px + '-');
        // ground
        s += '<path d="M0 282 q40 -34 92 -34 q54 0 92 34 Z" fill="url(#' + px + '-bush)"/>';
        s += '<path d="M0 282 q56 -22 130 -22 q74 0 130 22 Z" fill="#0e2a20" opacity=".55"/>';
        // side towers
        s += '<rect x="34" y="150" width="48" height="112" fill="url(#' + px + '-stone2)"/>';
        s += '<rect x="178" y="150" width="48" height="112" fill="url(#' + px + '-stone2)"/>';
        s += '<path d="M26 152 L58 92 L90 152 Z" fill="url(#' + px + '-spire)"/>';
        s += '<path d="M170 152 L202 92 L234 152 Z" fill="url(#' + px + '-spire)"/>';
        s += '<path d="M58 92 L58 78" stroke="#e8c47a" stroke-width="2.4"/><circle cx="58" cy="76" r="3" fill="#ffd24a"/>';
        s += '<path d="M202 92 L202 78" stroke="#e8c47a" stroke-width="2.4"/><circle cx="202" cy="76" r="3" fill="#ffd24a"/>';
        // centre tower
        s += '<rect x="96" y="126" width="68" height="136" fill="url(#' + px + '-stone)"/>';
        s += '<path d="M86 128 L130 44 L174 128 Z" fill="url(#' + px + '-spire)"/>';
        s += '<path d="M130 44 L130 26" stroke="#e8c47a" stroke-width="2.6"/><circle cx="130" cy="24" r="3.4" fill="#ffd24a"/>';
        s += '<path d="M132 30 l26 8 l-26 8 Z" fill="#ff6b6b"/>';
        // battlements
        s += '<g fill="url(#' + px + '-stone)"><rect x="34" y="144" width="10" height="12"/><rect x="52" y="144" width="10" height="12"/><rect x="70" y="144" width="10" height="12"/>' +
            '<rect x="178" y="144" width="10" height="12"/><rect x="196" y="144" width="10" height="12"/><rect x="214" y="144" width="10" height="12"/></g>';
        // lit windows with halos
        s += '<circle cx="130" cy="164" r="26" fill="url(#' + px + '-glow)" opacity=".8"/>';
        s += '<rect x="120" y="150" width="20" height="30" rx="9" fill="url(#' + px + '-win)"/>';
        s += '<rect x="122" y="152" width="7" height="26" rx="3.5" fill="#fff6cf" opacity=".55"/>';
        var win = [[48, 172, 10, 16], [66, 172, 10, 16], [192, 172, 10, 16], [210, 172, 10, 16], [48, 210, 10, 16], [66, 210, 10, 16], [192, 210, 10, 16], [210, 210, 10, 16], [106, 196, 9, 14], [146, 196, 9, 14]];
        for (var w = 0; w < win.length; w++) {
            s += '<circle cx="' + (win[w][0] + win[w][2] / 2) + '" cy="' + (win[w][1] + win[w][3] / 2) + '" r="13" fill="url(#' + px + '-glow)" opacity=".45"/>';
            s += '<rect x="' + win[w][0] + '" y="' + win[w][1] + '" width="' + win[w][2] + '" height="' + win[w][3] + '" rx="' + (win[w][2] / 2) + '" fill="url(#' + px + '-win)"/>';
        }
        // gate
        s += '<path d="M0 0" fill="none"/>';
        s += '<circle cx="130" cy="248" r="34" fill="url(#' + px + '-glow)" opacity=".55"/>';
        s += '<path d="M112 262 v-20 a18 18 0 0 1 36 0 v20 Z" fill="#3a2417"/>';
        s += '<path d="M116 262 v-18 a14 14 0 0 1 28 0 v18 Z" fill="url(#' + px + '-win)"/>';
        s += '<path d="M130 240 v22" stroke="#3a2417" stroke-width="2"/>';
        // path with warm light
        s += '<path d="M108 282 L118 262 L142 262 L152 282 Z" fill="url(#' + px + '-path)" opacity=".9"/>';
        // little lamps
        s += '<circle cx="92" cy="252" r="7" fill="url(#' + px + '-glow)"/><circle cx="92" cy="252" r="2.6" fill="#ffe9a8"/>';
        s += '<circle cx="168" cy="252" r="7" fill="url(#' + px + '-glow)"/><circle cx="168" cy="252" r="2.6" fill="#ffe9a8"/>';
        return s;
    }

    function artDefs(px, key) {
        if (key === 'princess') return defsPrincess(px);
        if (key === 'hero') return defsHero(px);
        if (key === 'castle') return defsCastle(px);
        return defsBear(px);
    }

    function artFor(key, px) {
        if (key === 'princess') return artPrincess(px);
        if (key === 'hero') return artHero(px);
        if (key === 'castle') return artCastle(px);
        return artBear(px);
    }

    function gradMarkup(gid, stops) {
        return '<linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="' + stops[0] + '"/>' +
            '<stop offset=".55" stop-color="' + stops[1] + '"/>' +
            '<stop offset="1" stop-color="' + stops[2] + '"/></linearGradient>';
    }

    function picLabel(key) {
        for (var i = 0; i < PICS.length; i++) if (PICS[i].key === key) return lang === 'ar' ? PICS[i].ar : PICS[i].en;
        return key;
    }

    /* ---------- jigsaw geometry ---------- */

    function edgeD(ax, ay, bx, by, flip) {
        if (!flip) return 'L ' + f(bx) + ' ' + f(by);
        var dx = bx - ax, dy = by - ay, len = Math.sqrt(dx * dx + dy * dy);
        var ux = dx / len, uy = dy / len;
        var r = 0.175 * len;
        var t1 = 0.365, t2 = 0.635;
        var p1x = ax + ux * len * t1, p1y = ay + uy * len * t1;
        var p2x = ax + ux * len * t2, p2y = ay + uy * len * t2;
        var sweep = flip > 0 ? 1 : 0;
        return 'L ' + f(p1x) + ' ' + f(p1y) + ' A ' + f(r) + ' ' + f(r) + ' 0 1 ' + sweep + ' ' + f(p2x) + ' ' + f(p2y) + ' L ' + f(bx) + ' ' + f(by);
    }

    function buildPaths(L) {
        var cw = PIC.w / L.cols, ch = PIC.h / L.rows;
        var rnd = rng(1013 + levelIdx * 271);
        var hE = [], vE = [], r, c;
        for (r = 0; r <= L.rows; r++) { hE[r] = []; for (c = 0; c < L.cols; c++) hE[r][c] = rnd() < 0.5 ? 1 : -1; }
        for (r = 0; r < L.rows; r++) { vE[r] = []; for (c = 0; c <= L.cols; c++) vE[r][c] = rnd() < 0.5 ? 1 : -1; }
        var out = [];
        for (r = 0; r < L.rows; r++) {
            for (c = 0; c < L.cols; c++) {
                var x0 = PIC.x + c * cw, x1 = x0 + cw, y0 = PIC.y + r * ch, y1 = y0 + ch;
                var d = 'M ' + f(x0) + ' ' + f(y0);
                d += ' ' + edgeD(x0, y0, x1, y0, r > 0 ? hE[r][c] : 0);
                d += ' ' + edgeD(x1, y0, x1, y1, c < L.cols - 1 ? vE[r][c + 1] : 0);
                d += ' ' + edgeD(x1, y1, x0, y1, r < L.rows - 1 ? -hE[r + 1][c] : 0);
                d += ' ' + edgeD(x0, y1, x0, y0, c > 0 ? -vE[r][c] : 0);
                d += ' Z';
                out.push(d);
            }
        }
        return { d: out, cw: cw, ch: ch };
    }

    /* ---------- build ---------- */

    function build(host) {
        root = host;
        lang = (root.getAttribute('data-lang') === 'en') ? 'en' : 'ar';
        var t = TEXT[lang];
        load();

        root.innerHTML = '';
        root.className = 'tb-root tb-' + lang;
        root.setAttribute('dir', t.dir);
        root.setAttribute('lang', lang);

        var top = document.createElement('div');
        top.className = 'tb-top';

        var embedded = false;
        try { embedded = global.self !== global.top; } catch (e) { embedded = true; }
        if (embedded) {
            backBtn = document.createElement('button');
            backBtn.type = 'button';
            backBtn.className = 'tb-back';
            backBtn.setAttribute('aria-label', t.back);
            backBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">' +
                '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
            backBtn.addEventListener('click', function () {
                try { global.parent.postMessage({ type: 'letters-game:back' }, '*'); } catch (e) { /* ignore */ }
            });
            top.appendChild(backBtn);
        }

        shapesEl = document.createElement('div');
        shapesEl.className = 'tb-shapes';
        top.appendChild(shapesEl);

        chipsEl = document.createElement('div');
        chipsEl.className = 'tb-chips';
        top.appendChild(chipsEl);
        root.appendChild(top);

        var wrap = document.createElement('div');
        wrap.className = 'tb-wrap';

        svg = el('svg', { class: 'tb-stage', viewBox: '0 0 ' + VBW + ' ' + VBH, preserveAspectRatio: 'xMidYMid meet' });
        svg.setAttribute('aria-label', t.label);
        svg.setAttribute('role', 'img');

        var defs = el('defs');
        defs.innerHTML = '<linearGradient id="tb-wood" x1="0" y1="0" x2="0.35" y2="1">' +
            '<stop offset="0" stop-color="#dda86c"/><stop offset=".42" stop-color="#c0874d"/><stop offset="1" stop-color="#9c6535"/>' +
            '</linearGradient>' +
            '<linearGradient id="tb-well" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#5c3b20"/><stop offset="1" stop-color="#7c5230"/>' +
            '</linearGradient>';
        PICS.forEach(function (pc) {
            var gEl = el('g', { id: 'tb-art-' + pc.key });
            if (artSrc(pc.key)) {
                gEl.innerHTML = artImage(pc.key);
            } else {
                var tmp = el('g');
                tmp.innerHTML = artDefs('tbg-' + pc.key, pc.key) + gradMarkup('tbg-' + pc.key, GRADS[pc.key]);
                while (tmp.firstChild) defs.appendChild(tmp.firstChild);
                gEl.innerHTML = artFor(pc.key, 'tbg-' + pc.key);
            }
            defs.appendChild(gEl);
        });
        clipBox = el('g', { id: 'tb-clips' });
        defs.appendChild(clipBox);
        svg.appendChild(defs);

        board = el('g', { class: 'tb-board' });
        board.innerHTML =
            '<rect x="' + (PIC.x - 14) + '" y="' + (PIC.y - 14) + '" width="' + (PIC.w + 28) + '" height="' + (PIC.h + 28) + '" rx="20" fill="url(#tb-wood)"/>' +
            '<rect x="' + (PIC.x - 11) + '" y="' + (PIC.y - 11) + '" width="' + (PIC.w + 22) + '" height="' + (PIC.h + 22) + '" rx="17" fill="none" stroke="#f0cfa0" stroke-opacity=".5" stroke-width="2"/>' +
            '<rect x="' + (PIC.x - 4) + '" y="' + (PIC.y - 4) + '" width="' + (PIC.w + 8) + '" height="' + (PIC.h + 8) + '" rx="11" fill="url(#tb-well)"/>';
        svg.appendChild(board);

        var floorRect = el('rect', {
            class: 'tb-floor', x: PIC.x, y: PIC.y, width: PIC.w, height: PIC.h, rx: 5, fill: '#f9f0e1'
        });
        svg.appendChild(floorRect);

        guide = el('g', { class: 'tb-guide' });
        guide.appendChild(artUse(cur));
        svg.appendChild(guide);

        layer = el('g', { class: 'tb-pieces' });
        svg.appendChild(layer);

        targetEl = el('path', { class: 'tb-target', d: 'M0 0' });
        svg.appendChild(targetEl);

        wrap.appendChild(svg);

        root.appendChild(wrap);

        var hud = document.createElement('div');
        hud.className = 'tb-hud';

        statusEl = document.createElement('p');
        statusEl.className = 'tb-status';
        statusEl.textContent = '';

        playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'tb-btn tb-play';
        playBtn.textContent = t.play;
        playBtn.addEventListener('click', start);

        againBtn = document.createElement('button');
        againBtn.type = 'button';
        againBtn.className = 'tb-btn tb-again';
        againBtn.textContent = t.again;
        againBtn.hidden = true;
        againBtn.addEventListener('click', start);

        nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'tb-btn tb-next';
        nextBtn.textContent = t.next;
        nextBtn.hidden = true;
        nextBtn.addEventListener('click', function () { setLevel(levelIdx + 1); });

        hud.appendChild(statusEl);
        var row = document.createElement('div');
        row.className = 'tb-row';
        row.appendChild(nextBtn);
        row.appendChild(playBtn);
        row.appendChild(againBtn);
        hud.appendChild(row);
        root.appendChild(hud);

        svg.addEventListener('pointerdown', onStageDown);
        renderShapes();
        setLevel(0);
    }

    /* ---------- levels ---------- */

    function setLevel(i) {
        if (i < 0 || i >= LEVELS.length) return;
        levelIdx = i;
        var L = LEVELS[i];
        playing = false; selected = null; drag = null; placedCount = 0;
        setWinMsg(false);
        if (svg) svg.classList.remove('tb-win');
        if (statusEl) statusEl.textContent = '';
        if (playBtn) playBtn.hidden = false;
        if (againBtn) againBtn.hidden = true;
        if (nextBtn) nextBtn.hidden = true;
        if (guide) { guide.classList.remove('on'); guide.style.opacity = ''; }
        if (targetEl) targetEl.setAttribute('d', 'M0 0');

        var built = buildPaths(L);
        if (guide) { guide.innerHTML = ''; guide.appendChild(artUse(cur)); }
        if (clipBox) clipBox.innerHTML = '';
        if (layer) layer.innerHTML = '';
        pieces = [];

        for (var k = 0; k < built.d.length; k++) {
            var d = built.d[k];
            var clip = el('clipPath', { id: 'tb-clip-' + k, clipPathUnits: 'userSpaceOnUse' });
            clip.appendChild(el('path', { d: d }));
            clipBox.appendChild(clip);

            var g = el('g', { class: 'tb-piece', 'data-i': String(k) });
            var inner = el('g', { 'clip-path': 'url(#tb-clip-' + k + ')' });
            inner.appendChild(artUse(cur));
            g.appendChild(inner);
            g.appendChild(el('path', { class: 'tb-edge', d: d }));
            layer.appendChild(g);

            var bb = g.querySelector('.tb-edge').getBBox();
            pieces.push({
                i: k, el: g, d: d, bbox: bb,
                cx: bb.x + bb.width / 2, cy: bb.y + bb.height / 2,
                rdx: 0, rdy: 0, ra: 0, placed: true, raf: 0
            });
            render(pieces[k]);
        }
        updateStatus();
        renderChips();
    }

    function renderShapes() {
        if (!shapesEl) return;
        shapesEl.innerHTML = '';
        PICS.forEach(function (pc) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'tb-shape' + (pc.key === cur ? ' on' : '');
            b.setAttribute('aria-label', picLabel(pc.key));
            b.innerHTML = '<svg viewBox="0 0 260 282" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
                (artSrc(pc.key)
                    ? '<image href="' + artSrc(pc.key) + '" x="0" y="0" width="260" height="282" preserveAspectRatio="xMidYMid slice"/>'
                    : '<defs>' + artDefs('tbt-' + pc.key, pc.key) + gradMarkup('tbt-' + pc.key, GRADS[pc.key]) + '</defs>' + artFor(pc.key, 'tbt-' + pc.key)) +
                '</svg>';
            b.addEventListener('click', function () {
                if (pc.key === cur) return;
                unlockAudio();
                setPicture(pc.key);
            });
            shapesEl.appendChild(b);
        });
    }

    function setPicture(key) {
        if (!GRADS[key] || key === cur) return;
        cur = key;
        save();
        renderShapes();
        setLevel(levelIdx);
        blip(640, 0.06, 0.05);
    }

    function renderChips() {
        if (!chipsEl) return;
        chipsEl.innerHTML = '';
        LEVELS.forEach(function (L, i) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'tb-chip' + (i === levelIdx ? ' on' : '') + (i >= unlocked ? ' locked' : '');
            b.setAttribute('aria-label', num(L.n));
            b.innerHTML = '<span class="tb-chip-n">' + num(L.n) + '</span>' +
                '<svg class="tb-lock" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="4.5" y="10.5" width="15" height="10" rx="2.6" fill="currentColor"/></svg>';
            if (i < unlocked) {
                b.addEventListener('click', function () {
                    if (i === levelIdx && !playing) return;
                    unlockAudio();
                    setLevel(i);
                });
            } else {
                b.disabled = true;
            }
            chipsEl.appendChild(b);
        });
    }

    function updateStatus() {
        if (!statusEl) return;
        var t = TEXT[lang];
        statusEl.textContent = playing ? (num(placedCount) + ' ' + t.of + ' ' + num(pieces.length)) : '';
    }

    /* ---------- scatter ---------- */

    function start() {
        if (playing) return;
        unlockAudio();
        var L = LEVELS[levelIdx];
        playing = true; selected = null; placedCount = 0;
        setWinMsg(false);
        if (svg) svg.classList.remove('tb-win');
        if (playBtn) playBtn.hidden = true;
        if (againBtn) againBtn.hidden = true;
        if (nextBtn) nextBtn.hidden = true;
        if (guide) { guide.classList.add('on'); guide.style.opacity = String(GUIDE_OP[levelIdx]); }

        var sw = TRAY.w / L.sc, sh = TRAY.h / L.sr;
        var slots = [];
        for (var r = 0; r < L.sr; r++) {
            for (var c = 0; c < L.sc; c++) slots.push([TRAY.x + sw * (c + 0.5), TRAY.y + sh * (r + 0.5)]);
        }
        shuffle(slots);

        pieces.forEach(function (p, k) {
            var s = slots[k % slots.length];
            var dx = s[0] - p.cx + (Math.random() * 12 - 6);
            var dy = s[1] - p.cy + (Math.random() * 12 - 6);
            dx = clamp(dx, M - p.bbox.x, VBW - M - (p.bbox.x + p.bbox.width));
            dy = clamp(dy, M - p.bbox.y, VBH - M - (p.bbox.y + p.bbox.height));
            p.placed = false;
            p.el.classList.remove('placed');
            p.el.classList.add('scatter');
            tweenTo(p, dx, dy, Math.random() * 12 - 6, 520, k * 26);
        });
        updateStatus();
        blip(520, 0.06, 0.05);
    }

    /* ---------- rendering ---------- */

    function render(p) {
        p.el.setAttribute('transform', 'translate(' + f(p.rdx) + ' ' + f(p.rdy) + ') rotate(' + f(p.ra) + ' ' + f(p.cx) + ' ' + f(p.cy) + ')');
    }

    function now() { return (global.performance && performance.now) ? performance.now() : Date.now(); }
    function stopTween(p) {
        if (p.raf) { global.clearTimeout(p.raf); p.raf = 0; }
    }
    function tweenTo(p, dx, dy, a, dur, delay) {
        stopTween(p);
        if (!dur) { p.rdx = dx; p.rdy = dy; p.ra = a; render(p); return; }
        var x0 = p.rdx, y0 = p.rdy, a0 = p.ra;
        var startAt = now() + (delay || 0);
        function step() {
            var k = clamp((now() - startAt) / dur, 0, 1);
            var e = 1 - Math.pow(1 - k, 3);
            p.rdx = x0 + (dx - x0) * e;
            p.rdy = y0 + (dy - y0) * e;
            p.ra = a0 + (a - a0) * e;
            render(p);
            if (k < 1) { p.raf = global.setTimeout(step, 16); }
            else { p.rdx = dx; p.rdy = dy; p.ra = a; render(p); p.raf = 0; }
        }
        p.raf = global.setTimeout(step, Math.max(1, delay || 0));
    }

    /* ---------- pointers ---------- */

    function toUser(evt) {
        var m = svg.getScreenCTM();
        if (!m) return { x: 0, y: 0 };
        var pt = svg.createSVGPoint();
        pt.x = evt.clientX; pt.y = evt.clientY;
        var u = pt.matrixTransform(m.inverse());
        return { x: u.x, y: u.y };
    }

    function pieceNode(node) {
        while (node && node !== svg) {
            if (node.classList && node.classList.contains('tb-piece')) return node;
            node = node.parentNode;
        }
        return null;
    }

    function tol() {
        var L = LEVELS[levelIdx];
        var cw = PIC.w / L.cols, ch = PIC.h / L.rows;
        return Math.max(30, Math.min(46, Math.min(cw, ch) * 0.55));
    }

    function showTarget(p) {
        if (!targetEl) return;
        targetEl.setAttribute('d', p.d);
        targetEl.classList.add('on');
    }
    function hideTarget() {
        if (!targetEl) return;
        targetEl.classList.remove('on');
    }

    function onPieceDown(evt, p) {
        if (!playing || p.placed) return;
        evt.preventDefault();
        evt.stopPropagation();
        unlockAudio();
        stopTween(p);
        var u = toUser(evt);
        drag = { p: p, dx: p.rdx - u.x, dy: p.rdy - u.y, moved: 0, sx: u.x, sy: u.y };
        layer.appendChild(p.el);
        p.el.classList.add('lift');
        clearSelection();
        showTarget(p);
        blip(700, 0.05, 0.04);
    }

    function onPieceMove(evt) {
        if (!drag) return;
        var p = drag.p;
        var u = toUser(evt);
        drag.moved = Math.max(drag.moved, Math.abs(u.x - drag.sx) + Math.abs(u.y - drag.sy));
        var dx = u.x + drag.dx, dy = u.y + drag.dy;
        p.rdx = clamp(dx, M - p.bbox.x, VBW - M - (p.bbox.x + p.bbox.width));
        p.rdy = clamp(dy, M - p.bbox.y, VBH - M - (p.bbox.y + p.bbox.height));
        render(p);
    }

    function onPieceUp() {
        if (!drag) return;
        var p = drag.p, moved = drag.moved;
        drag = null;
        p.el.classList.remove('lift');
        hideTarget();
        if (moved < 8) { select(p); return; }
        tryDrop(p);
    }

    function onStageDown(evt) {
        if (!playing) return;
        var u = toUser(evt);
        if (selected) {
            var s0 = selected;
            var inPic = u.x >= PIC.x - 8 && u.x <= PIC.x + PIC.w + 8 &&
                        u.y >= PIC.y - 8 && u.y <= PIC.y + PIC.h + 8;
            var d0 = Math.sqrt((u.x - s0.cx) * (u.x - s0.cx) + (u.y - s0.cy) * (u.y - s0.cy));
            if (inPic && d0 <= tol()) {
                clearSelection();
                s0.rdx = 0; s0.rdy = 0; s0.ra = 0;
                render(s0);
                blip(660, 0.05, 0.04);
                tryDrop(s0);
                return;
            }
        }
        var node = pieceNode(evt.target);
        if (node) {
            var p = pieces[Number(node.getAttribute('data-i'))];
            if (p) { onPieceDown(evt, p); return; }
        }
        if (!selected) return;
        var s = selected;
        clearSelection();
        s.rdx = clamp(u.x - s.cx, M - s.bbox.x, VBW - M - (s.bbox.x + s.bbox.width));
        s.rdy = clamp(u.y - s.cy, M - s.bbox.y, VBH - M - (s.bbox.y + s.bbox.height));
        s.ra = 0;
        render(s);
        blip(660, 0.05, 0.04);
        tryDrop(s);
    }

    function select(p) {
        clearSelection();
        selected = p;
        p.el.classList.add('sel');
        layer.appendChild(p.el);
    }
    function clearSelection() {
        if (selected) selected.el.classList.remove('sel');
        selected = null;
    }

    function tryDrop(p) {
        var d = Math.sqrt(p.rdx * p.rdx + p.rdy * p.rdy);
        if (d <= tol()) {
            p.placed = true;
            p.el.classList.remove('scatter');
            p.el.classList.add('placed');
            tweenTo(p, 0, 0, 0, 160, 0);
            placedCount++;
            updateStatus();
            chime(placedCount === pieces.length);
            if (placedCount === pieces.length) win();
        } else {
            p.el.classList.remove('scatter');
            blip(300, 0.06, 0.04);
        }
    }

    function setWinMsg(on) {
        won = !!on;
        if (!statusEl) return;
        var t = TEXT[lang];
        statusEl.classList.toggle('win', won);
        if (won) {
            statusEl.innerHTML = '<span class="tb-stars2">✦✦✦</span>' +
                '<span class="tb-win-t">' + t.done + '</span>' +
                '<span class="tb-win-s">' + t.winSub + '</span>';
        } else {
            statusEl.innerHTML = '';
        }
    }

    function win() {
        playing = false;
        svg.classList.add('tb-win');
        setWinMsg(true);
        if (againBtn) againBtn.hidden = false;
        if (nextBtn) nextBtn.hidden = !(levelIdx < LEVELS.length - 1);
        if (levelIdx + 1 >= unlocked && levelIdx + 1 < LEVELS.length) {
            unlocked = Math.min(LEVELS.length, levelIdx + 2);
            save();
        }
        renderChips();
    }

    /* ---------- sound ---------- */

    function unlockAudio() {
        var C = global.AudioContext || global.webkitAudioContext;
        if (!C) return;
        if (!actx) { try { actx = new C(); } catch (e) { actx = null; return; } }
        if (actx.state !== 'running') { try { actx.resume(); } catch (e) { /* ignore */ } }
    }
    function tone(freq, dur, vol, delay) {
        if (!actx) return;
        var t0 = actx.currentTime + (delay || 0);
        var o = actx.createOscillator();
        var g = actx.createGain();
        o.type = 'sine';
        o.frequency.value = freq;
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(actx.destination);
        o.start(t0); o.stop(t0 + dur + 0.02);
    }
    function blip(fq, dur, vol) { tone(fq, dur || 0.06, vol || 0.05, 0); }
    function chime(last) {
        tone(880, 0.12, 0.07, 0);
        tone(1174, 0.14, 0.06, 0.09);
        if (last) { tone(1568, 0.2, 0.07, 0.2); tone(2093, 0.24, 0.05, 0.32); }
    }

    /* ---------- progress ---------- */

    function load() {
        try {
            var v = global.localStorage.getItem(STORE);
            if (!v) return;
            if (v.charAt(0) === '{') {
                var o = JSON.parse(v);
                unlocked = clamp(parseInt(o.u, 10) || 1, 1, LEVELS.length);
                if (o.p && GRADS[o.p]) cur = o.p;
            } else {
                unlocked = clamp(parseInt(v, 10) || 1, 1, LEVELS.length);
            }
        } catch (e) { unlocked = 1; }
    }
    function save() {
        try { global.localStorage.setItem(STORE, JSON.stringify({ u: unlocked, p: cur })); } catch (e) { /* ignore */ }
    }

    /* ---------- plumbing ---------- */

    document.addEventListener('pointermove', onPieceMove, { passive: false });
    document.addEventListener('pointerup', onPieceUp);
    document.addEventListener('pointercancel', onPieceUp);

    global.Teddy = {
        init: build,
        start: start,
        setLevel: function (i) { setLevel(i); },
        setPicture: setPicture,
        picture: function () { return cur; },
        state: function () {
            return { level: levelIdx, pieces: pieces.length, playing: playing, placed: placedCount, selected: selected ? selected.i : null, unlocked: unlocked, win: won };
        },
        pos: function (i) {
            var p = pieces[i];
            return p ? { dx: p.rdx, dy: p.rdy, a: p.ra, cx: p.cx, cy: p.cy, placed: p.placed } : null;
        },
        place: function (i) {
            var p = pieces[i];
            if (!p) return;
            stopTween(p);
            p.rdx = 0; p.rdy = 0; p.ra = 0; render(p);
            tryDrop(p);
        },
        reset: function () { try { global.localStorage.removeItem(STORE); } catch (e) { /* ignore */ } unlocked = 1; renderChips(); }
    };
})(window);
