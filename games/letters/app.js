/* Alphabet board: wooden tiles, each tap speaks the letter name. */
(function () {
    'use strict';

    var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    var ROW_SIZES = [5, 5, 6, 5, 5];
    var HUES = [352, 16, 34, 46, 62, 84, 102, 124, 146, 162, 176, 190, 202, 214, 230, 246, 262, 278, 294, 310, 328, 6, 40, 94, 198, 316];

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

    /* ---------- board ---------- */

    (function build() {
        var i = 0;
        ROW_SIZES.forEach(function (count) {
            var row = document.createElement('div');
            row.className = 'ab-row';
            for (var k = 0; k < count; k++) {
                var letter = LETTERS[i];
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'ab-tile';
                b.textContent = letter;
                b.setAttribute('aria-label', 'Letter ' + letter);
                b.style.setProperty('--c', colourOf(i));
                b.dataset.letter = letter;
                b.dataset.index = String(i);
                b.addEventListener('click', onTileClick);
                row.appendChild(b);
                tiles[letter] = b;
                i++;
            }
            rowsEl.appendChild(row);
        });
    })();

    function onTileClick(ev) {
        tap(this.dataset.letter, this);
    }

    function tap(letter, el) {
        var index = LETTERS.indexOf(letter);
        if (index < 0) return;
        if (current && tiles[current]) tiles[current].classList.remove('lit');
        current = letter;
        el.classList.add('lit', 'down');
        window.setTimeout(function () { el.classList.remove('down'); }, 130);

        var colour = colourOf(index);
        var big = document.createElement('div');
        big.className = 'ab-big pop';
        big.textContent = letter;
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

        play(letter);
        window.__lastTapped = letter;
        window.__taps = (window.__taps || 0) + 1;
    }

    /* ---------- sound ---------- */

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
        LETTERS.forEach(function (letter) {
            fetch('audio/' + letter + '.mp3')
                .then(function (res) { return res.arrayBuffer(); })
                .then(function (bytes) { return ctx.decodeAudioData(bytes); })
                .then(function (buffer) { buffers[letter] = buffer; })
                .catch(function () { /* the tap falls back to the system voice */ });
        });
    }

    function resumeAudio() {
        if (ctx && ctx.state !== 'running') {
            try { ctx.resume(); } catch (e) { /* ignore */ }
        }
    }

    function speakFallback(letter) {
        try {
            if (!('speechSynthesis' in window)) return;
            window.speechSynthesis.cancel();
            var u = new SpeechSynthesisUtterance(letter);
            u.lang = 'en-US';
            u.rate = 0.85;
            window.speechSynthesis.speak(u);
        } catch (e) { /* nothing else to try */ }
    }

    function play(letter) {
        if (!ctx) { speakFallback(letter); return; }
        resumeAudio();
        var buffer = buffers[letter];
        if (!buffer) {
            window.setTimeout(function () {
                if (buffers[letter]) play(letter);
                else speakFallback(letter);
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
            window.__lastPlayed = letter;
            window.__plays = (window.__plays || 0) + 1;
        } catch (e) {
            speakFallback(letter);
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

    /* Integration hooks for the app shell. */
    window.LettersGame = {
        onBack: function (fn) {
            backHandler = (typeof fn === 'function') ? fn : null;
            backEl.hidden = !backHandler;
        },
        showBack: function (show) { backEl.hidden = !show; },
        play: function (letter) {
            var el = tiles[String(letter).toUpperCase()];
            if (el) tap(el.dataset.letter, el);
        },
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
            lastPlayed: window.__lastPlayed || null
        };
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAudio);
    } else {
        initAudio();
    }
})();
