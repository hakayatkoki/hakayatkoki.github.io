/* Arabic alphabet board: wooden tiles, each tap speaks the letter name. */
(function () {
    'use strict';

    /* tile glyphs, in the order children learn them */
    var GLYPHS = ['أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص',
                  'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي'];
    /* spoken names, used for the screen reader and the fallback voice */
    var NAMES = ['ألف', 'باء', 'تاء', 'ثاء', 'جيم', 'حاء', 'خاء', 'دال', 'ذال', 'راء',
                 'زاي', 'سين', 'شين', 'صاد', 'ضاد', 'طاء', 'ظاء', 'عين', 'غين', 'فاء',
                 'قاف', 'كاف', 'لام', 'ميم', 'نون', 'هاء', 'واو', 'ياء'];
    var ROW_SIZES = [5, 6, 6, 6, 5];
    var HUES = [352, 8, 20, 32, 44, 56, 68, 80, 92, 104, 116, 128, 140, 152,
                164, 176, 188, 200, 212, 224, 236, 248, 260, 272, 284, 296, 310, 330];

    var rowsEl = document.getElementById('ab-rows');
    var slotEl = document.getElementById('ab-slot');
    var hintEl = document.getElementById('ab-hint');
    var backEl = document.getElementById('ab-back');

    var tiles = {};
    var current = null;
    var ctx = null;
    var analyser = null;
    var buffers = {};
    var source = null;
    var backHandler = null;

    function colourOf(i) {
        return 'hsl(' + HUES[i] + ' 78% 52%)';
    }

    (function build() {
        var i = 0;
        ROW_SIZES.forEach(function (count) {
            var row = document.createElement('div');
            row.className = 'ab-row';
            for (var k = 0; k < count; k++) {
                var glyph = GLYPHS[i];
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'ab-tile';
                b.textContent = glyph;
                b.setAttribute('aria-label', 'حرف ' + NAMES[i]);
                b.style.setProperty('--c', colourOf(i));
                b.dataset.index = String(i);
                b.addEventListener('click', onTileClick);
                row.appendChild(b);
                tiles[String(i)] = b;
                i++;
            }
            rowsEl.appendChild(row);
        });
    })();

    function onTileClick() {
        tap(Number(this.dataset.index), this);
    }

    function tap(index, el) {
        if (!(index >= 0 && index < GLYPHS.length)) return;
        var previous = document.querySelector('.ab-tile.lit');
        if (previous) previous.classList.remove('lit');
        current = index;
        el.classList.add('lit', 'down');
        window.setTimeout(function () { el.classList.remove('down'); }, 130);

        var colour = colourOf(index);
        var big = document.createElement('div');
        big.className = 'ab-big pop';
        big.textContent = GLYPHS[index];
        big.style.color = colour;
        big.style.textShadow = '0 7px 0 rgba(0,0,0,.13), 0 14px 22px rgba(0,0,0,.18)';

        var ring = document.createElement('div');
        ring.className = 'ab-ring go';

        var oldBig = slotEl.querySelector('.ab-big');
        var oldRing = slotEl.querySelector('.ab-ring');
        if (oldBig) oldBig.remove();
        if (oldRing) oldRing.remove();
        slotEl.appendChild(big);
        slotEl.appendChild(ring);

        hintEl.classList.add('gone');
        slotEl.style.background = 'radial-gradient(120% 95% at 50% 18%, #fffdf7 0%, ' +
            'color-mix(in srgb, ' + colour + ' 15%, #fbf3e2) 62%, #eddcbe 100%)';

        play(index);
        window.__lastTapped = GLYPHS[index];
        window.__lastIndex = index;
        window.__taps = (window.__taps || 0) + 1;
    }

    /* ---------- sound ---------- */

    function fileName(i) {
        return 'audio/' + (i < 10 ? '0' + i : String(i)) + '.mp3';
    }

    function initAudio() {
        var Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return;
        try {
            ctx = new Ctor();
        } catch (e) {
            ctx = null;
            return;
        }
        try {
            analyser = ctx.createAnalyser();
            analyser.fftSize = 2048;
            analyser.connect(ctx.destination);
        } catch (e) {
            analyser = null;
        }
        GLYPHS.forEach(function (glyph, i) {
            fetch(fileName(i))
                .then(function (res) { return res.arrayBuffer(); })
                .then(function (bytes) { return ctx.decodeAudioData(bytes); })
                .then(function (buffer) { buffers[i] = buffer; })
                .catch(function () { /* the tap falls back to the system voice */ });
        });
    }

    function resumeAudio() {
        if (ctx && ctx.state !== 'running') {
            try { ctx.resume(); } catch (e) { /* ignore */ }
        }
    }

    function speakFallback(index) {
        try {
            if (!('speechSynthesis' in window)) return;
            window.speechSynthesis.cancel();
            var u = new SpeechSynthesisUtterance(NAMES[index]);
            u.lang = 'ar-EG';
            u.rate = 0.85;
            window.speechSynthesis.speak(u);
        } catch (e) { /* nothing else to try */ }
    }

    function play(index) {
        if (!ctx) { speakFallback(index); return; }
        resumeAudio();
        var buffer = buffers[index];
        if (!buffer) {
            window.setTimeout(function () {
                if (buffers[index]) play(index);
                else speakFallback(index);
            }, 150);
            return;
        }
        try { if (source) source.stop(); } catch (e) { /* already stopped */ }
        try {
            var s = ctx.createBufferSource();
            s.buffer = buffer;
            s.connect(analyser || ctx.destination);
            s.start(0);
            source = s;
            window.__lastPlayed = index;
            window.__plays = (window.__plays || 0) + 1;
        } catch (e) {
            speakFallback(index);
        }
    }

    /* iOS keeps the audio context suspended until a real touch. */
    document.addEventListener('touchstart', resumeAudio, { passive: true });
    document.addEventListener('pointerdown', resumeAudio);

    /* ---------- back to the games list ---------- */

    var embedded = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
    var params = new URLSearchParams(window.location.search);
    var backParam = params.get('back');

    if (backParam === '1' || (embedded && backParam !== '0')) backEl.hidden = false;

    backEl.addEventListener('click', function () {
        if (backHandler) { backHandler(); return; }
        if (embedded) {
            try { window.parent.postMessage({ type: 'letters-game:back' }, '*'); } catch (e) { /* ignore */ }
            return;
        }
        if (window.history.length > 1) window.history.back();
    });

    window.LettersGame = {
        onBack: function (fn) {
            backHandler = (typeof fn === 'function') ? fn : null;
            backEl.hidden = !backHandler;
        },
        showBack: function (show) { backEl.hidden = !show; },
        play: function (glyph) {
            var i = GLYPHS.indexOf(glyph);
            if (i < 0) return;
            var el = tiles[String(i)];
            if (el) tap(i, el);
        },
        letters: GLYPHS,
        ready: function () { return Object.keys(buffers).length; }
    };

    window.__audioState = function () {
        var rms = 0;
        if (analyser) {
            var data = new Float32Array(analyser.fftSize);
            analyser.getFloatTimeDomainData(data);
            var sum = 0;
            for (var i = 0; i < data.length; i++) sum += data[i] * data[i];
            rms = Math.sqrt(sum / data.length);
        }
        return {
            state: ctx ? ctx.state : null,
            decoded: Object.keys(buffers).length,
            rms: Number(rms.toFixed(4)),
            plays: window.__plays || 0,
            lastPlayed: window.__lastPlayed === undefined ? null : window.__lastPlayed
        };
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAudio);
    } else {
        initAudio();
    }
})();
