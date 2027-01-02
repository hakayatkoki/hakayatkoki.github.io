/* English letters + words board: tap a letter, hear and see the letter, then hear and see a word that starts with it. */
(function (global) {
    'use strict';

    /* the 26 letters, in the same order as the letters game already in the app */
    var GLYPHS = ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"];
    var NAMES = ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"];
    var WORDS = ["Apple","Ball","Cat","Dog","Egg","Fish","Goat","Hat","Ice","Jam","Kite","Lion","Moon","Nest","Orange","Pen","Queen","Rabbit","Sun","Tree","Umbrella","Van","Water","Xylophone","Yak","Zebra"];
    var ROW_SIZES = [5, 5, 6, 5, 5];
    var HUES = [352,16,34,46,62,84,102,124,146,162,176,190,202,214,230,246,262,278,294,310,328,6,40,94,198,316];

/* where the speech actually starts and ends inside each clip, and how far its
       loudness sits from the -18 LUFS the rest is levelled to. Measured with ffmpeg
       from the shipped files, so the letter and its word follow each other without
       the dead air at the end of every clip. */
    var META = {"l":[{"start":0.187,"end":0.664,"gain":2.6},{"start":0.19,"end":0.6,"gain":1.8},{"start":0.188,"end":0.695,"gain":1.7},{"start":0.203,"end":0.666,"gain":1.2},{"start":0.188,"end":0.631,"gain":2.2},{"start":0.192,"end":0.672,"gain":2.8},{"start":0.19,"end":0.709,"gain":0.7},{"start":0.186,"end":0.75,"gain":3.4},{"start":0.194,"end":0.718,"gain":2.5},{"start":0.195,"end":0.708,"gain":0.6},{"start":0.19,"end":0.675,"gain":1.5},{"start":0.186,"end":0.611,"gain":2.7},{"start":0.186,"end":0.647,"gain":2.6},{"start":0.19,"end":0.668,"gain":2.8},{"start":0.199,"end":0.696,"gain":0.7},{"start":0.194,"end":0.646,"gain":2.5},{"start":0.197,"end":0.723,"gain":1.1},{"start":0.193,"end":0.68,"gain":2.4},{"start":0.189,"end":0.658,"gain":4},{"start":0.195,"end":0.663,"gain":2.4},{"start":0.204,"end":0.696,"gain":0.8},{"start":0.19,"end":0.662,"gain":2.8},{"start":0.195,"end":0.896,"gain":0.7},{"start":0.196,"end":0.744,"gain":3.6},{"start":0.194,"end":0.671,"gain":2.3},{"start":0.184,"end":0.702,"gain":0.7}],"w":[{"start":0.049,"end":0.698,"gain":0.4},{"start":0.05,"end":0.76,"gain":0.4},{"start":0.041,"end":0.682,"gain":0.3},{"start":0.048,"end":0.77,"gain":0.5},{"start":0.049,"end":0.59,"gain":0.4},{"start":0.031,"end":0.781,"gain":0.3},{"start":0.051,"end":0.612,"gain":0.4},{"start":0.051,"end":0.684,"gain":0.4},{"start":0,"end":0.674,"gain":0.4},{"start":0,"end":0.731,"gain":0.4},{"start":0.044,"end":0.54,"gain":0.4},{"start":0.042,"end":0.823,"gain":0.4},{"start":0.044,"end":0.726,"gain":0.5},{"start":0.048,"end":0.753,"gain":0.3},{"start":0.052,"end":0.894,"gain":0.5},{"start":0.054,"end":0.61,"gain":0.5},{"start":0.046,"end":0.596,"gain":0.5},{"start":0.045,"end":0.74,"gain":0.6},{"start":0.053,"end":0.708,"gain":0.2},{"start":0.05,"end":0.62,"gain":0.5},{"start":0.044,"end":0.899,"gain":0.5},{"start":0.046,"end":0.78,"gain":0.4},{"start":0.041,"end":0.65,"gain":0.4},{"start":0.041,"end":1.087,"gain":0.4},{"start":0.041,"end":0.596,"gain":0.6},{"start":0.047,"end":0.726,"gain":0.2}]};

    var GAP = 0.12;          /* silence between the letter and its word, in seconds */
    var audio = { ctx: null, buffers: {}, missing: {}, srcs: [], seq: 0 };
    var tiles = [];
    var wordEl = null, letterEl = null, slotEl = null, hintEl = null;

    function pad(i) { return i < 10 ? '0' + i : String(i); }

    function urlOf(kind, i) {
        var map = kind === 'l' ? global.LW_AUDIO_LETTERS : global.LW_AUDIO_WORDS;
        if (map && map[i]) return map[i];
        var base = global.LW_BASE || '';
        return base + (kind === 'l' ? 'audio/' : 'words/') + GLYPHS[i] + '.mp3';
    }

    function metaOf(kind, i) {
        var list = META && META[kind];
        return (list && list[i]) || null;
    }

    function colourOf(i) {
        return 'hsl(' + HUES[i] + ' 78% 52%)';
    }

    /* ---------- build ---------- */

    function initGame(root, opts) {
        if (!root) return;
        opts = opts || {};
        root.innerHTML = '';

        if (/^[A-Za-z]$/.test(GLYPHS[0])) root.classList.add('lw-en');

        var page = document.createElement('div');
        page.className = 'lw-page';

        var board = document.createElement('div');
        board.className = 'lw-board';

        var panel = document.createElement('div');
        panel.className = 'lw-panel';

        slotEl = document.createElement('div');
        slotEl.className = 'lw-slot';

        hintEl = document.createElement('div');
        hintEl.className = 'lw-hint';
        hintEl.setAttribute('aria-hidden', 'true');
        hintEl.textContent = 'A B C';
        slotEl.appendChild(hintEl);

        panel.appendChild(slotEl);
        board.appendChild(panel);

        var rowsEl = document.createElement('div');
        rowsEl.className = 'lw-rows';
        rowsEl.setAttribute('role', 'group');
        rowsEl.setAttribute('aria-label', 'English letters');

        var i = 0;
        ROW_SIZES.forEach(function (count) {
            var row = document.createElement('div');
            row.className = 'lw-row';
            for (var k = 0; k < count; k++) {
                (function (index) {
                    var b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'lw-tile';
                    b.textContent = GLYPHS[index];
                    b.setAttribute('aria-label', 'Letter ' + NAMES[index] + ', ' + WORDS[index]);
                    b.style.setProperty('--c', colourOf(index));
                    b.dataset.index = String(index);
                    b.addEventListener('click', function () { tap(index, b); });
                    row.appendChild(b);
                    tiles[index] = b;
                })(i);
                i++;
            }
            rowsEl.appendChild(row);
        });

        board.appendChild(rowsEl);
        page.appendChild(board);
        root.appendChild(page);

        var embedded = false;
        try { embedded = global.self !== global.top; } catch (e) { embedded = true; }
        var showBack = opts.back === false ? false : embedded;

        if (showBack) {
            var back = document.createElement('button');
            back.type = 'button';
            back.className = 'lw-back';
            back.setAttribute('aria-label', 'Back to games');
            back.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">' +
                '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
            back.addEventListener('click', function () {
                if (typeof opts.onBack === 'function') { opts.onBack(); return; }
                try { global.parent.postMessage({ type: 'letters-game:back' }, '*'); } catch (e) { /* ignore */ }
            });
            root.appendChild(back);
        }

        prepareAudio();
    }

    /* ---------- what the child sees ---------- */

    function render(index) {
        if (tiles[index]) {
            tiles.forEach(function (t) { if (t) t.classList.remove('lit'); });
            tiles[index].classList.add('lit', 'down');
            global.setTimeout(function () {
                if (tiles[index]) tiles[index].classList.remove('down');
            }, 130);
        }

        var old = slotEl.querySelector('.lw-pair');
        if (old) old.parentNode.removeChild(old);

        var colour = colourOf(index);

        var pair = document.createElement('div');
        pair.className = 'lw-pair';

        letterEl = document.createElement('div');
        letterEl.className = 'lw-letter';
        letterEl.textContent = GLYPHS[index];
        letterEl.style.color = colour;
        letterEl.style.textShadow = '0 7px 0 rgba(0,0,0,.13), 0 14px 22px rgba(0,0,0,.18)';

        wordEl = document.createElement('div');
        wordEl.className = 'lw-word';
        wordEl.textContent = WORDS[index];
        wordEl.style.color = 'hsl(' + HUES[index] + ' 62% 34%)';

        pair.appendChild(letterEl);
        pair.appendChild(wordEl);
        slotEl.appendChild(pair);
        slotEl.classList.add('on');
        hintEl.classList.add('gone');
        slotEl.style.background = 'radial-gradient(120% 95% at 50% 18%, #fffdf7 0%, ' +
            'color-mix(in srgb, ' + colour + ' 15%, #fbf3e2) 62%, #eddcbe 100%)';

        fitWord();
        wordEl.classList.add('in');
    }

    /* keep the word on one line and as big as the slot allows */
    function fitWord() {
        if (!wordEl || !slotEl || !slotEl.clientWidth) return;
        var probe = slotEl.querySelector('.lw-probe');
        if (!probe) {
            probe = document.createElement('span');
            probe.className = 'lw-probe';
            slotEl.appendChild(probe);
        }
        probe.textContent = wordEl.textContent;

        var letterW = letterEl ? letterEl.getBoundingClientRect().width : 0;
        var room = slotEl.clientWidth - 24 - letterW - 16;
        if (room < 60) room = 60;

        var max = Math.min(70, Math.round(slotEl.clientHeight * 0.5));
        var size = max;
        var guard = 0;
        while (guard < 50) {
            probe.style.fontSize = size + 'px';
            if (probe.getBoundingClientRect().width <= room || size <= 18) break;
            size -= 2;
            guard++;
        }
        wordEl.style.fontSize = size + 'px';
    }

    /* ---------- sound ---------- */

    function prepareAudio() {
        var Ctor = global.AudioContext || global.webkitAudioContext;
        if (!Ctor) return;
        try { audio.ctx = new Ctor(); } catch (e) { audio.ctx = null; return; }
        load('l');
        load('w');
    }

    /* a clip is either a file next to the page or already inlined as a data URL;
       a data URL is decoded here because the page may forbid fetching one */
    function bytesFor(url) {
        if (url.indexOf('data:') === 0) {
            return new Promise(function (resolve, reject) {
                try {
                    var b64 = url.slice(url.indexOf(',') + 1);
                    var bin = global.atob(b64);
                    var len = bin.length;
                    var arr = new Uint8Array(len);
                    for (var i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
                    resolve(arr.buffer);
                } catch (e) { reject(e); }
            });
        }
        return global.fetch(url).then(function (res) {
            if (!res || !res.ok) throw new Error('missing');
            return res.arrayBuffer();
        });
    }

    function load(kind) {
        for (var i = 0; i < GLYPHS.length; i++) {
            (function (index) {
                var key = kind + index;
                var req;
                try { req = bytesFor(urlOf(kind, index)); } catch (e) { audio.missing[key] = true; return; }
                if (!req || !req.then) { audio.missing[key] = true; return; }
                req.then(function (bytes) {
                    return decode(bytes);
                }).then(function (buffer) {
                    if (buffer) audio.buffers[key] = buffer; else audio.missing[key] = true;
                })['catch'](function () {
                    /* a clip that is not there yet stays silent; the word is still written */
                    audio.missing[key] = true;
                });
            })(i);
        }
    }

    function decode(bytes) {
        return new Promise(function (resolve) {
            var ctx = audio.ctx;
            if (!ctx) { resolve(null); return; }
            var done = function (buffer) { resolve(buffer || null); };
            try {
                var p = ctx.decodeAudioData(bytes, done, function () { resolve(null); });
                if (p && p.then) p.then(done, function () { resolve(null); });
            } catch (e) { resolve(null); }
        });
    }

    function resume() {
        if (audio.ctx && audio.ctx.state !== 'running') {
            try { audio.ctx.resume(); } catch (e) { /* ignore */ }
        }
    }

    function stopAll() {
        audio.srcs.forEach(function (s) {
            s.onended = null;
            try { s.stop(); } catch (e) { /* already stopped */ }
        });
        audio.srcs = [];
        if (global.speechSynthesis) {
            try { global.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
        }
    }

    function startClip(kind, index, onEnd) {
        var buffer = audio.buffers[kind + index];
        if (!buffer) return false;
        var ctx = audio.ctx;
        var meta = metaOf(kind, index);
        var from = meta ? Math.max(0, Math.min(meta.start, buffer.duration - 0.1)) : 0;
        var to = meta ? Math.max(from + 0.1, Math.min(meta.end, buffer.duration)) : buffer.duration;
        var gain = meta && typeof meta.gain === 'number' ? Math.pow(10, meta.gain / 20) : 1;

        var s = ctx.createBufferSource();
        s.buffer = buffer;
        var g = ctx.createGain();
        g.gain.value = gain;
        s.connect(g);
        g.connect(ctx.destination);
        s.onended = function () {
            var at = audio.srcs.indexOf(s);
            if (at >= 0) audio.srcs.splice(at, 1);
            if (onEnd) onEnd();
        };
        try { s.start(0, from, to - from); } catch (e) { try { s.start(0); } catch (e2) { return false; } }
        audio.srcs.push(s);
        global.__lwPlays = (global.__lwPlays || 0) + 1;
        global.__lwLast = kind + index;
        return true;
    }

    function speak(text, lang) {
        try {
            if (!global.speechSynthesis) return;
            var u = new SpeechSynthesisUtterance(text);
            u.lang = lang || 'en-US';
            u.rate = 0.85;
            global.speechSynthesis.speak(u);
        } catch (e) { /* nothing else to try */ }
    }

    function tap(index, el) {
        if (!(index >= 0 && index < GLYPHS.length)) return;
        var seq = ++audio.seq;
        stopAll();
        resume();
        render(index);
        playLetter(index, seq);
    }

    function playLetter(index, seq) {
        if (!audio.ctx) {
            speak(NAMES[index]);
            global.setTimeout(function () {
                if (seq === audio.seq) speak(WORDS[index]);
            }, 900);
            return;
        }
        var started = startClip('l', index, function () {
            if (seq !== audio.seq) return;
            global.setTimeout(function () {
                if (seq === audio.seq) playWord(index, seq);
            }, GAP * 1000);
        });
        if (!started) {
            if (audio.missing['l' + index]) {
                speak(NAMES[index]);
                global.setTimeout(function () {
                    if (seq === audio.seq) playWord(index, seq);
                }, 800);
            } else {
                /* still decoding: try once more in a moment */
                global.setTimeout(function () {
                    if (seq !== audio.seq) return;
                    if (audio.buffers['l' + index]) playLetter(index, seq);
                    else playWord(index, seq);
                }, 180);
            }
        }
    }

    function playWord(index, seq) {
        if (seq !== audio.seq) return;
        var key = 'w' + index;
        if (audio.buffers[key]) {
            startClip('w', index, null);
            if (wordEl) {
                wordEl.classList.remove('say');
                void wordEl.offsetWidth;
                wordEl.classList.add('say');
            }
            return;
        }
        if (audio.missing[key]) return;      /* no clip: the word stays written, in silence */

        var tries = 0;
        (function wait() {
            if (seq !== audio.seq) return;
            if (audio.buffers[key]) { playWord(index, seq); return; }
            if (audio.missing[key] || ++tries > 15) return;
            global.setTimeout(wait, 100);
        })();
    }

    /* iOS keeps the audio context asleep until a real touch */
    global.document.addEventListener('touchstart', resume, { passive: true });
    global.document.addEventListener('pointerdown', resume);
    global.addEventListener('resize', fitWord);
    if (global.document.fonts && global.document.fonts.ready) {
        global.document.fonts.ready.then(function () { fitWord(); })['catch'](function () {});
    }

    global.LW = {
        initGame: initGame,
        play: function (glyph) {
            var i = GLYPHS.indexOf(glyph);
            if (i >= 0) tap(i, tiles[i]);
        },
        letters: GLYPHS,
        words: WORDS,
        ready: function () {
            return { letters: Object.keys(audio.buffers).filter(function (k) { return k[0] === 'l'; }).length,
                     words: Object.keys(audio.buffers).filter(function (k) { return k[0] === 'w'; }).length,
                     seq: audio.seq };
        }
    };
})(window);
