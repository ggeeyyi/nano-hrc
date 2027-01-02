/* HRC report: the synchronised player, the wipe, the panels. No dependencies. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var dataEl = $('#site-data');
  var DATA = dataEl ? JSON.parse(dataEl.textContent) : {};
  var UI = DATA.ui || {};
  var BASE = document.body.classList.contains('docpage') ? '../' : '';
  var SVG = 'http://www.w3.org/2000/svg';
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HRC = window.HRC = { players: {}, wipes: {} };

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function url(p) { return BASE + p; }
  function el(tag, attrs) {
    var e = document.createElement(tag), k, i, c;
    for (k in attrs || {}) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'class') e.className = attrs[k]; else if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]);
    }
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i];
      if (c == null || c === false) continue;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return e;
  }
  function icon(name) {
    var s = document.createElementNS(SVG, 'svg'), u = document.createElementNS(SVG, 'use');
    s.setAttribute('class', 'ic'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    u.setAttribute('href', '#i-' + name); s.appendChild(u);
    return s;
  }
  function laneClass(g) { g = String(g || '').toLowerCase(); return /^(a0|a1|b|a0c|a1c|bc)$/.test(g) ? 'lane-' + g : ''; }
  function segs(options, value, onPick, cls) {
    // options: [[id, text, disabled, small]]
    var box = el('div', { class: 'segs ' + (cls || '') });
    box.set = function (v) { $$('.seg', box).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === String(v) ? 'true' : 'false'); }); };
    options.forEach(function (o) {
      var b = el('button', { class: 'seg', type: 'button', 'data-v': o[0], disabled: o[2] ? '' : null }, o[1], o[3] ? el('small', { text: o[3] }) : null);
      b.addEventListener('click', function () { box.set(o[0]); onPick(o[0]); });
      box.appendChild(b);
    });
    box.set(value);
    return box;
  }
  function group(label, node) { return el('div', { class: 'grp' }, el('span', { text: label }), node); }

  /* ---------- the divider of a wipe ---------- */
  function makeDivider(host, area) {
    var d = el('div', { class: 'divider', role: 'slider', tabindex: '0', 'aria-label': UI.divider, 'aria-valuemin': '0', 'aria-valuemax': '100' }, icon('grip'));
    var x = 50, api = { el: d, touched: false };
    api.set = function (v) { x = clamp(v, 0, 100); host.style.setProperty('--x', x + '%'); d.setAttribute('aria-valuenow', String(Math.round(x))); };
    api.get = function () { return x; };
    api.fromEvent = function (e) { var r = area.getBoundingClientRect(); api.touched = true; api.set((e.clientX - r.left) / r.width * 100); };
    d.addEventListener('pointerdown', function (e) { d.setPointerCapture(e.pointerId); api.fromEvent(e); e.preventDefault(); e.stopPropagation(); });
    d.addEventListener('pointermove', function (e) { if (d.hasPointerCapture(e.pointerId)) api.fromEvent(e); });
    d.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 2;
      if (e.key === 'ArrowLeft') api.set(x - step); else if (e.key === 'ArrowRight') api.set(x + step); else return;
      api.touched = true; e.preventDefault(); e.stopPropagation();
    });
    api.set(50);
    return api;
  }
  function wlabel(ref, side) {
    return el('span', { class: 'wlabel ' + side + ' ' + laneClass(ref.group || (side === 'l' ? 'A0' : 'B')) },
      ref.tag ? el('b', { text: ref.tag }) : null, ref.label || '');
  }

  /* ---------- still images with a divider ---------- */
  function imageWipe(a, b, opts) {
    opts = opts || {};
    var box = el('div', { class: 'wipe' });
    box.style.aspectRatio = (a.w || 16) + ' / ' + (a.h || 9); box.style.setProperty('--arn', String((a.w || 16) / (a.h || 9)));
    box.appendChild(el('img', { class: 'w-a', src: url(a.src), alt: a.label || '', draggable: 'false' }));
    box.appendChild(el('img', { class: 'w-b', src: url(b.src), alt: b.label || '', draggable: 'false' }));
    box.appendChild(wlabel(a, 'l')); box.appendChild(wlabel(b, 'r'));
    var dv = makeDivider(box, box);
    box.appendChild(dv.el);
    box.addEventListener('pointerdown', function (e) { if (e.button) return; box.setPointerCapture(e.pointerId); dv.fromEvent(e); });
    box.addEventListener('pointermove', function (e) { if (box.hasPointerCapture(e.pointerId)) dv.fromEvent(e); });
    if (opts.sweep && !REDUCED && 'IntersectionObserver' in window) {   // one sweep when it first comes into view
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io.disconnect();
        var t0 = performance.now(), keys = [50, 80, 24, 50], dur = 2200;
        (function run(now) {
          if (dv.touched) return;
          var p = clamp((now - t0) / dur, 0, 1), seg = Math.min(2, Math.floor(p * 3)), q = p * 3 - seg;
          q = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
          dv.set(keys[seg] + (keys[seg + 1] - keys[seg]) * q); dv.touched = false;
          if (p < 1) requestAnimationFrame(run);
        })(t0);
      }, { threshold: .6 });
      io.observe(box);
    }
    box.divider = dv;
    return box;
  }

  /* ---------- N videos on one clock ---------- */
  function SyncPlayer(host, o) {
    this.o = o = Object.assign({ fps: 24, compact: false, modes: ['grid', 'wipe', 'solo'], mode: 'grid', keys: false, loop: true, preload: 'auto', audioFollows: false, cover: 0 }, o);
    this.fps = o.fps; this.lanes = []; this.frame = 0; this.playing = false; this.rate = 1; this.mode = o.mode; this.loop = o.loop;
    this.audio = -1; this.solo = 0; this.wl = 0; this.wr = 1; this.holding = false; this.dragging = false; this._raf = 0;
    this.build(host);
  }
  SyncPlayer.prototype.build = function (host) {
    var me = this, o = this.o;
    this.root = el('div', { class: 'sp' + (o.compact ? ' compact' : '') });
    this.stage = el('div', { class: 'sp-stage' });
    this.btnPlay = el('button', { class: 'sp-btn play', type: 'button', 'aria-label': UI.play }, icon('play'));
    var prev = el('button', { class: 'sp-btn', type: 'button', 'aria-label': UI.prev, title: UI.prev }, icon('prev'));
    var next = el('button', { class: 'sp-btn', type: 'button', 'aria-label': UI.next, title: UI.next }, icon('next'));
    this.tc = el('div', { class: 'sp-tc', 'aria-live': 'off' });
    this.tcd = [];
    var box = el('span'), i, s;
    for (i = 0; i < 8; i++) { s = el('span', { class: i === 2 || i === 5 ? 'c' : '', text: i === 2 || i === 5 ? ':' : '0' }); this.tcd.push(s); box.appendChild(s); }
    this.tcn = el('small');
    this.tc.appendChild(box); this.tc.appendChild(this.tcn);
    this.ruler = el('div', { class: 'sp-ruler', role: 'slider', tabindex: '0', 'aria-label': UI.frame, 'aria-valuemin': '0' });
    this.canvas = el('canvas'); this.ruler.appendChild(this.canvas);
    this.opts = el('div', { class: 'sp-opts' });
    this.bar = el('div', { class: 'sp-bar' }, this.btnPlay, prev, next, this.tc, this.ruler, this.opts);
    if (o.keys && UI.keys) this.bar.appendChild(el('div', { class: 'sp-keys', text: UI.keys }));
    this.root.appendChild(this.stage); this.root.appendChild(this.bar);
    host.appendChild(this.root);
    this.btnPlay.addEventListener('click', function () { me.toggle(); });
    prev.addEventListener('click', function () { me.step(-1); });
    next.addEventListener('click', function () { me.step(1); });
    // scrubbing
    var scrub = function (e) {
      var r = me.ruler.getBoundingClientRect(), pad = 8, n = me.N();
      me.seekFrame(Math.round(clamp((e.clientX - r.left - pad) / (r.width - 2 * pad), 0, 1) * (n - 1)));
    };
    this.ruler.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      me.ruler.setPointerCapture(e.pointerId); me.dragging = true; me._resume = me.playing; if (me.playing) me.pause(true);
      scrub(e); e.preventDefault();
    });
    this.ruler.addEventListener('pointermove', function (e) { if (me.dragging) scrub(e); });
    var up = function () { if (!me.dragging) return; me.dragging = false; if (me._resume) me.play(); };
    this.ruler.addEventListener('pointerup', up); this.ruler.addEventListener('pointercancel', up);
    this.ruler.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') me.step(e.shiftKey ? -me.fps : -1); else if (e.key === 'ArrowRight') me.step(e.shiftKey ? me.fps : 1);
      else if (e.key === 'Home') me.seekFrame(0); else if (e.key === 'End') me.seekFrame(me.N() - 1); else return;
      e.preventDefault(); e.stopPropagation();
    });
    if ('ResizeObserver' in window) new ResizeObserver(function () { me.paint(true); }).observe(this.ruler);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { me.paint(true); });
    if (o.keys) document.addEventListener('keydown', function (e) {
      var t = e.target, tag = t && t.tagName, r = me.root.getBoundingClientRect();
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (t && t.closest && t.closest('[role=slider],[role=tablist]'))) return;
      if (r.bottom < 80 || r.top > innerHeight - 80 || !$('#lightbox').hidden) return;
      var keyed = /^(BUTTON|A)$/.test(tag) && t.matches(':focus-visible');     // a control reached with Tab keeps Space for itself
      if (e.key === ' ') { if (keyed) return; me.toggle(); }
      else if (e.key === 'ArrowLeft') me.step(e.shiftKey ? -me.fps : -1);
      else if (e.key === 'ArrowRight') me.step(e.shiftKey ? me.fps : 1);
      else if (e.key === '0') me.setMode('grid');
      else if (/^[1-9]$/.test(e.key) && +e.key <= me.lanes.length && me.lanes[+e.key - 1].v) { me.solo = +e.key - 1; me.setMode('solo'); }
      else return;
      e.preventDefault();
    });
    this.divider = makeDivider(this.stage, this.stage);
  };
  SyncPlayer.prototype.setLanes = function (lanes, keep) {
    var me = this, fps = this.fps;
    this.lanes.forEach(function (L) { if (L.v) { L.v.pause(); L.v.removeAttribute('src'); L.v.load(); } });
    this.stage.textContent = '';
    if (!keep) { this.frame = 0; this.playing = false; this._cover = this.o.cover > 0 ? 1 : 0; }
    this.holding = false;
    this.lanes = lanes.map(function (src, i) {
      var L = { i: i, tag: src.tag || '', name: src.label || '', frames: src.frames || 0, cuts: src.cuts || null, audio: !!src.audio, shown: -1, ready: false };
      L.fr = el('span', { class: 'sp-fr' });
      L.soloBtn = el('button', { class: 'sp-solo', type: 'button', title: UI.solo_this, 'aria-label': UI.solo_this }, icon('expand'));
      L.head = el('div', { class: 'sp-head' }, el('b', { text: L.tag }), el('span', { class: 'sp-name', text: L.name }),
        src.cfg ? el('span', { class: 'sp-cfg', text: src.cfg }) : null, L.fr,
        src.hi ? el('a', { class: 'sp-hi', href: src.hi, target: '_blank', rel: 'noopener', title: UI.hi, text: '4K' }) : null, src.src && !src.missing ? L.soloBtn : null);
      L.pic = el('div', { class: 'sp-pic' });
      L.el = el('div', { class: 'sp-lane ' + laneClass(src.group) }, L.head, L.pic);
      if (src.src && !src.missing) {
        var v = L.v = el('video', { playsinline: '', preload: me.o.preload, poster: src.poster ? url(src.poster) : null });
        v.muted = true; v.src = url(src.src);
        v.addEventListener('loadedmetadata', function () {
          L.ready = true; L.dur = v.duration;
          if (!L.frames) L.frames = Math.max(1, Math.round(v.duration * fps));
          if (v.videoWidth && !me._ar) { me._ar = true; me.setAr(v.videoWidth, v.videoHeight); }
          me.kick();
        });
        v.addEventListener('error', function () { L.ready = false; L.v = null; L.pic.textContent = ''; L.pic.appendChild(el('div', { class: 'sp-msg', text: UI.load_fail })); me.applyMode(); });
        ['seeked', 'canplay', 'playing', 'waiting', 'ended'].forEach(function (ev) { v.addEventListener(ev, function () { me.kick(); }); });
        if (v.requestVideoFrameCallback) {
          var cb = function (now, meta) { L.shown = Math.round(meta.mediaTime * fps); if (L.v === v) v.requestVideoFrameCallback(cb); };
          v.requestVideoFrameCallback(cb);
        }
        L.pic.appendChild(v);
        L.pic.addEventListener('click', function () { if (me.mode !== 'wipe') me.toggle(); });
        L.soloBtn.addEventListener('click', function () { if (me.mode === 'solo' && me.solo === i) me.setMode('grid'); else { me.solo = i; me.setMode('solo'); } });
      } else {
        L.pic.appendChild(el('div', { class: 'sp-msg', text: typeof src.missing === 'string' ? src.missing : UI.no_film }));
      }
      me.stage.appendChild(L.el);
      return L;
    });
    this.stage.appendChild(this.divider.el);
    this._ar = false;
    var first = lanes.filter(function (s) { return s.w && s.h; })[0];
    this.setAr(first ? first.w : 16, first ? first.h : 9);
    if (first) this._ar = true;
    var vids = this.vids();
    if (vids.length) { this.solo = vids[0].i; this.wl = vids[0].i; this.wr = vids[vids.length - 1].i; }
    if (this.mode === 'wipe' && vids.length < 2) this.mode = vids.length ? 'solo' : 'grid';
    if (this.audio >= 0 && !(this.lanes[this.audio] && this.lanes[this.audio].audio)) this.audio = -1;
    this.buildOpts(); this.applyMode();
  };
  SyncPlayer.prototype.setAr = function (w, h) {
    this.stage.style.setProperty('--ar', w + ' / ' + h); this.stage.style.setProperty('--arn', String(w / h));
  };
  SyncPlayer.prototype.vids = function () { return this.lanes.filter(function (L) { return L.v; }); };
  SyncPlayer.prototype.visible = function (L) {
    return this.mode === 'grid' || (this.mode === 'solo' && L.i === this.solo) || (this.mode === 'wipe' && (L.i === this.wl || L.i === this.wr));
  };
  SyncPlayer.prototype.active = function () { var me = this; return this.lanes.filter(function (L) { return L.v && L.ready && me.visible(L); }); };
  SyncPlayer.prototype.N = function () { return Math.max.apply(null, [1].concat(this.vids().map(function (L) { return L.frames || 1; }))); };
  SyncPlayer.prototype.buildOpts = function () {
    var me = this, o = this.o, vids = this.vids(), box = this.opts, lanesOpt = vids.map(function (L) { return [L.i, L.tag || String(L.i + 1)]; });
    box.textContent = '';
    if (o.modes.length > 1 && vids.length > 1) {
      this.modeSeg = segs(o.modes.map(function (m) { return [m, UI[m]]; }), this.mode, function (m) { me.setMode(m); });
      box.appendChild(this.modeSeg);
    } else this.modeSeg = null;
    this.pick = el('div', { class: 'sp-opts' }); box.appendChild(this.pick);
    box.appendChild(segs([[1, '1×'], [0.5, '½×'], [0.25, '¼×']], this.rate, function (r) { me.rate = +r; me.kick(); }));
    var loop = el('button', { class: 'sp-btn', type: 'button', title: UI.loop, 'aria-label': UI.loop, 'aria-pressed': String(this.loop) }, icon('loop'));
    loop.addEventListener('click', function () { me.loop = !me.loop; loop.setAttribute('aria-pressed', String(me.loop)); });
    box.appendChild(loop);
    var heard = vids.filter(function (L) { return L.audio; });
    if (heard.length) {
      if (o.audioFollows || heard.length === 1) {
        var m = el('button', { class: 'sp-btn', type: 'button', title: UI.sound, 'aria-label': UI.sound, 'aria-pressed': String(this.audio >= 0) }, icon(this.audio >= 0 ? 'sound' : 'mute'));
        m.addEventListener('click', function () {
          me.setAudio(me.audio >= 0 ? -1 : (o.audioFollows ? me.solo : heard[0].i));
          m.setAttribute('aria-pressed', String(me.audio >= 0)); m.replaceChild(icon(me.audio >= 0 ? 'sound' : 'mute'), m.firstChild);
        });
        box.appendChild(m);
      } else {
        box.appendChild(group(UI.sound, segs([[-1, UI.mute]].concat(heard.map(function (L) { return [L.i, L.tag]; })), this.audio, function (i) { me.setAudio(+i); })));
      }
    }
    if (!o.compact && this.root.requestFullscreen) {
      var fs = el('button', { class: 'sp-btn', type: 'button', title: UI.full, 'aria-label': UI.full }, icon('expand'));
      fs.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else me.root.requestFullscreen(); });
      box.appendChild(fs);
    }
    this._lanesOpt = lanesOpt;
  };
  SyncPlayer.prototype.buildPick = function () {
    var me = this, p = this.pick, opt = this._lanesOpt || [];
    p.textContent = '';
    if (this.mode === 'wipe' && opt.length > 2) {
      p.appendChild(group(UI.left, segs(opt, this.wl, function (i) { me.wl = +i; if (me.wr === me.wl) me.wr = +opt.filter(function (x) { return x[0] !== me.wl; })[0][0]; me.applyMode(); })));
      p.appendChild(group(UI.right, segs(opt, this.wr, function (i) { me.wr = +i; if (me.wr === me.wl) me.wl = +opt.filter(function (x) { return x[0] !== me.wr; })[0][0]; me.applyMode(); })));
    } else if (this.mode === 'solo' && opt.length > 1) {
      p.appendChild(segs(opt.map(function (x) { return [x[0], (me.o.audioFollows ? UI.listen + ' ' : '') + x[1]]; }), this.solo, function (i) { me.solo = +i; if (me.o.audioFollows && me.audio >= 0) me.setAudio(me.solo); me.applyMode(); }));
    }
  };
  SyncPlayer.prototype.applyMode = function () {
    var me = this;
    this.stage.className = 'sp-stage mode-' + this.mode;
    this.stage.style.setProperty('--n', String(this.mode === 'grid' ? Math.max(1, this.lanes.length) : 1));
    this.lanes.forEach(function (L) {
      var vis = me.visible(L);
      L.el.classList.toggle('off', !vis);
      L.el.classList.toggle('wl', me.mode === 'wipe' && L.i === me.wl);
      L.el.classList.toggle('wr', me.mode === 'wipe' && L.i === me.wr);
      if (L.v && !vis && !L.v.paused) { L.v.pause(); L.dirty = true; }
      if (L.soloBtn) L.soloBtn.setAttribute('aria-pressed', String(me.mode === 'solo' && me.solo === L.i));
    });
    if (this.modeSeg) this.modeSeg.set(this.mode);
    this.buildPick();
    this._pf = -1;                                     // the ruler shows the cuts of the visible lanes
    this.kick();
  };
  SyncPlayer.prototype.setMode = function (m) {
    if (this.o.modes.indexOf(m) < 0) return;
    if (m === 'wipe' && this.vids().length < 2) return;
    this.mode = m;
    if (this.o.audioFollows && this.audio >= 0 && m === 'solo') this.setAudio(this.solo);
    this.applyMode();
  };
  SyncPlayer.prototype.setAudio = function (i) {
    this.audio = i;
    this.lanes.forEach(function (L) { if (L.v) L.v.muted = L.i !== i; });
    this.kick();
  };
  SyncPlayer.prototype.over = function (L) { return L.v.ended || L.v.currentTime >= (L.frames - 0.5) / this.fps; };
  SyncPlayer.prototype.leader = function (act) {
    var me = this, live = act.filter(function (L) { return !me.over(L); }), i, best = null;
    for (i = 0; i < live.length; i++) if (live[i].i === this.audio) return live[i];
    for (i = 0; i < live.length; i++) if (!best || live[i].frames > best.frames) best = live[i];
    return best;
  };
  SyncPlayer.prototype.play = function () {
    if (!this.vids().length) return;
    if (this._cover === 2) this.frame = 0;            // still on the opening picture: play from the start
    this._cover = 0;
    if (this.frame >= this.N() - 1) this.seekFrame(0);
    this.playing = true; this._fromFrame = true; this._due = 0; this.kick();
  };
  SyncPlayer.prototype.pause = function (keepFrame) {
    if (!this.playing) return;
    var act = this.active(), lead = this.leader(act) || act[0];
    act.forEach(function (L) { if (!L.v.paused) { L.v.pause(); L.dirty = true; } });
    this.playing = false; this.holding = false;
    if (lead && !keepFrame && this.rate >= 1) this.frame = clamp(lead.shown >= 0 && Math.abs(lead.shown / this.fps - lead.v.currentTime) < 0.2 ? lead.shown : Math.floor(lead.v.currentTime * this.fps + 1e-4), 0, this.N() - 1);
    this.kick();
  };
  SyncPlayer.prototype.toggle = function () { if (this.playing) this.pause(); else this.play(); };
  SyncPlayer.prototype.step = function (d) { if (this.playing) this.pause(); this.seekFrame(this.frame + d); };
  SyncPlayer.prototype.seekFrame = function (n) {
    var me = this, fps = this.fps;
    this.frame = clamp(Math.round(n), 0, this.N() - 1); this._cover = 0;
    if (this.playing) { this._due = 0; this.active().forEach(function (L) { L.v.currentTime = (Math.min(me.frame, L.frames - 1) + 0.5) / fps; }); }
    this.kick();
  };
  SyncPlayer.prototype.kick = function () { var me = this; if (!this._raf) this._raf = requestAnimationFrame(function () { me._raf = 0; me.tick(); }); };
  SyncPlayer.prototype.tick = function () {
    var me = this, fps = this.fps, act = this.active(), busy = false, N = this.N();
    var go = function (L) { L.dirty = true; var p = L.v.play(); if (p && p.catch) p.catch(function () {}); };
    var park = function (L) {                          // stand still in the middle of the clock's frame; true while on the way
      var want = (Math.min(me.frame, L.frames - 1) + 0.5) / fps;
      if (!L.v.paused) { L.v.pause(); L.dirty = true; }
      if (L.v.seeking) return true;
      if (!L.dirty && Math.abs(L.v.currentTime - want) <= 0.002) return false;
      L.dirty = false;                                 // (a seek to exactly the current time would be skipped by the browser)
      L.v.currentTime = Math.abs(L.v.currentTime - want) < 1e-5 ? want + 1e-4 : want;
      return true;
    };
    if (this.playing && act.length && this.rate < 1) {
      // slow motion is frame-locked: every lane is stepped to the clock's frame and the clock waits for all of them,
      // so the lanes show exactly the same frame (free-running videos are each a frame or so off, as the browser pleases)
      busy = true; this._fromFrame = true; this.holding = false;
      var settled = true, now = performance.now(), period = 1000 / (fps * this.rate);
      act.forEach(function (L) { if (park(L)) settled = false; });
      if (settled) {
        if (!this._due) this._due = now + period;
        else if (now >= this._due) {
          if (this.frame < N - 1) this.frame++; else if (this.loop && N > 1) this.frame = 0; else this.playing = false;
          this._due = (now - this._due > period ? now : this._due) + period;
        }
      }
    } else if (this.playing && act.length) {
      busy = true; this._due = 0;
      if (this._fromFrame) {                           // start every lane from the same frame
        this._fromFrame = false;
        act.forEach(function (L) { var t = (Math.min(me.frame, L.frames - 1) + 0.5) / fps; if (Math.abs(L.v.currentTime - t) > 0.002) L.v.currentTime = t; });
      }
      var lead = this.leader(act);
      var lag = act.some(function (L) { return L.v.seeking || (!me.over(L) && L.v.readyState < 3); });
      if (!lead) {                                     // every lane is at its end
        if (this.loop && N > 1) { this.frame = 0; act.forEach(function (L) { L.v.pause(); L.v.currentTime = 0.5 / fps; }); }
        else { this.playing = false; this.frame = N - 1; }
      } else if (lag) {                                // wait for the slow one, all together
        if (!this.holding) { this.holding = true; act.forEach(function (L) { if (!L.v.paused) L.v.pause(); }); }
      } else {
        this.holding = false;
        var t = lead.v.currentTime;
        act.forEach(function (L) {
          if (L === lead) { if (L.v.playbackRate !== me.rate) L.v.playbackRate = me.rate; if (L.v.paused) go(L); return; }
          var last = (L.frames - 0.5) / fps;
          if (t >= last) { if (!L.v.paused) L.v.pause(); if (Math.abs(L.v.currentTime - last) > 0.002 && !L.v.seeking) L.v.currentTime = last; return; }
          var d = t - L.v.currentTime, r = Math.abs(d) < 0.003 ? me.rate : me.rate * (1 + clamp(d * 8, -0.5, 0.5));
          if (Math.abs(d) > 3 / fps) L.v.currentTime = t;
          else if (me.o.nudge !== false && Math.abs(L.v.playbackRate - r) > 0.004) L.v.playbackRate = r;
          if (L.v.paused) go(L);
        });
        this.frame = clamp(Math.floor(t * fps + 1e-4), 0, N - 1);
      }
    } else {
      if (this.playing && !this.vids().length) this.playing = false;
      if (this._cover === 1 && N > 1 && this.vids().every(function (L) { return L.ready; })) {   // films often open on black: wait a little way in
        this.frame = Math.round((N - 1) * this.o.cover); this._cover = 2;
      }
      act.forEach(function (L) { if (park(L)) busy = true; });      // paused: every lane sits in the middle of the same frame
      if (this.playing) busy = true;                   // metadata not there yet
    }
    this.paint();
    if (busy || this.dragging) this.kick();
  };
  SyncPlayer.prototype.paint = function (force) {
    var fps = this.fps, f = this.frame, N = this.N(), me = this;
    var playing = this.playing;
    if (this._pp !== playing) {
      this._pp = playing;
      this.btnPlay.replaceChild(icon(playing ? 'pause' : 'play'), this.btnPlay.firstChild);
      this.btnPlay.setAttribute('aria-label', playing ? UI.pause : UI.play);
    }
    if (force || this._pf !== f || this._pn !== N) {
      this._pf = f; this._pn = N;
      var ff = f % fps, s = Math.floor(f / fps), str = String(100 + Math.floor(s / 60) % 100).slice(1) + ':' + String(100 + s % 60).slice(1) + ':' + String(100 + ff).slice(1), i;
      for (i = 0; i < 8; i++) if (this.tcd[i].textContent !== str[i]) this.tcd[i].textContent = str[i];
      this.tcn.textContent = UI.frame + ' ' + (f + 1) + ' / ' + N;
      this.ruler.setAttribute('aria-valuemax', String(N - 1)); this.ruler.setAttribute('aria-valuenow', String(f));
      this.drawRuler();
    }
    this.lanes.forEach(function (L) {
      if (!L.v) return;
      var n = me.num(L);
      var txt = L.ready ? String(n + 1) + (me.over(L) && L.frames < N ? ' · ' + UI.ended : '') : '';
      if (L._t !== txt) { L._t = txt; L.fr.textContent = txt; }
    });
  };
  SyncPlayer.prototype.num = function (L) {           // the frame a lane is on: its clock when it stands still, the frame last put on screen when it runs
    var fps = this.fps, byClock = Math.floor(L.v.currentTime * fps + 1e-4);
    return Math.min(L.v.paused || L.v.seeking || L.shown < 0 ? byClock : L.shown, (L.frames || 1) - 1);
  };
  SyncPlayer.prototype.drawRuler = function () {
    var c = this.canvas, r = this.ruler.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, W = Math.round(r.width), H = Math.round(r.height);
    if (!W || !H) return;
    if (c.width !== W * dpr || c.height !== H * dpr) { c.width = W * dpr; c.height = H * dpr; }
    var g = c.getContext('2d'), N = this.N(), fps = this.fps, pad = 8, span = W - 2 * pad, x = function (f) { return pad + (N > 1 ? f / (N - 1) : 0) * span; };
    var cs = getComputedStyle(document.documentElement), ink = cs.getPropertyValue('--ink').trim() || '#eee', ink3 = cs.getPropertyValue('--ink3').trim() || '#777', line = cs.getPropertyValue('--line2').trim() || '#444';
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var base = H - 15, top = 14, pf = span / Math.max(1, N - 1), f, k;
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(pad, top, x(this.frame) - pad, base - top);
    g.strokeStyle = line; g.lineWidth = 1; g.beginPath();
    var every = pf >= 4 ? 1 : pf * 6 >= 4 ? 6 : pf * 12 >= 4 ? 12 : fps;
    for (f = 0; f < N; f += every) { if (f % fps === 0) continue; k = Math.round(x(f)) + .5; g.moveTo(k, base - 6); g.lineTo(k, base); }
    g.stroke();
    g.strokeStyle = ink3; g.beginPath();
    for (f = 0; f < N; f += fps) { k = Math.round(x(f)) + .5; g.moveTo(k, top + 4); g.lineTo(k, base); }
    g.moveTo(pad, base + .5); g.lineTo(W - pad, base + .5); g.stroke();
    g.font = '500 11px "HRC Num", sans-serif'; g.fillStyle = ink3; g.textBaseline = 'alphabetic';
    var secs = Math.ceil(N / fps), gap = pf * fps, each = gap >= 30 ? 1 : gap >= 15 ? 2 : gap >= 6 ? 5 : 10;
    for (k = 0; k < secs; k += each) g.fillText(k + 's', x(k * fps) + 3, H - 2);
    var me = this, sets = this.vids().filter(function (L) { return L.cuts && L.cuts.length && me.visible(L); });
    var key = function (L) { return L.cuts.map(function (c) { return c.frame; }).join(','); };
    if (sets.length && sets.every(function (L) { return key(L) === key(sets[0]); })) {   // one set of cuts: full-height marks with the shot names
      g.strokeStyle = ink; g.fillStyle = ink; g.globalAlpha = .75;
      sets[0].cuts.forEach(function (ct) {
        k = Math.round(x(ct.frame)) + .5;
        if (ct.frame > 0) { g.beginPath(); g.moveTo(k, top - 2); g.lineTo(k, base); g.stroke(); }
        if (ct.id) g.fillText(ct.id, k + 3, 10);
      });
      g.globalAlpha = 1;
    } else sets.forEach(function (L, row) {            // every film cuts where it likes: one thin track per lane, in the lane's colour, a mark at each cut
      var y = 2 + row * 5;
      g.fillStyle = getComputedStyle(L.el).getPropertyValue('--lane').trim() || ink;
      g.globalAlpha = .28; g.fillRect(pad, y + 2, x(L.frames - 1) - pad, 1); g.globalAlpha = 1;
      L.cuts.forEach(function (ct) { if (ct.frame > 0) g.fillRect(Math.round(x(ct.frame)) - 1, y, 2, 5); });
    });
    k = x(this.frame);
    g.fillStyle = '#fff'; g.fillRect(Math.round(k) - 1, 0, 2, base + 4);
    g.beginPath(); g.moveTo(k - 5, 0); g.lineTo(k + 5, 0); g.lineTo(k, 7); g.closePath(); g.fill();
  };
  SyncPlayer.prototype.state = function () {
    var me = this;
    return { playing: this.playing, holding: this.holding, frame: this.frame, N: this.N(), mode: this.mode, rate: this.rate, audio: this.audio, solo: this.solo, wl: this.wl, wr: this.wr,
      x: this.divider.get(),
      lanes: this.lanes.map(function (L) { return L.v ? { tag: L.tag, t: L.v.currentTime, shown: L.shown, num: me.num(L), frames: L.frames, paused: L.v.paused, ready: L.v.readyState, muted: L.v.muted, visible: me.visible(L), w: L.v.videoWidth, h: L.v.videoHeight } : { tag: L.tag, missing: true }; }) };
  };
  SyncPlayer.prototype.destroy = function () {
    this.playing = false;
    this.lanes.forEach(function (L) { if (L.v) { L.v.pause(); L.v.removeAttribute('src'); L.v.load(); L.v = null; } });
    if (this.root.parentNode) this.root.parentNode.removeChild(this.root);
  };
  HRC.SyncPlayer = SyncPlayer;

  /* ---------- the films band ---------- */
  function initFilms() {
    var host = $('#filmplayer'), F = DATA.films;
    if (!host || !F) return;
    host.textContent = '';
    var M = F.matrix || {};
    var CG = F.groups.filter(function (g) { return g.compare; }); if (!CG.length) CG = F.groups;          // the groups that are compared with each other
    var OG = F.groups.filter(function (g) { return !g.models; }); if (!OG.length) OG = F.groups;           // the groups with every author
    var CM = F.models.filter(function (m) { return CG.every(function (g) { return !g.models || g.models.indexOf(m.id) >= 0; }); }); if (!CM.length) CM = F.models;
    var byId = function (id) { return F.groups.filter(function (g) { return g.id === id; })[0]; };
    var CP = (F.compares || []).map(function (c) { return { id: c.id, label: c.label, groups: [byId(c.old), byId(c.new)] }; })      // the questions: two groups each, the older one first
      .filter(function (c) { return c.groups[0] && c.groups[1]; });
    var RD = F.rd || {};                               // per question: its readings [{key, name, again, out}], when the results have several
    var st = { brief: null, model: CM[0].id, by: CP.length ? 'c:' + CP[0].id : 'group', group: OG[0].id, pass: 1, rd: null };
    var rdsNow = function () { return st.by.indexOf('c:') === 0 && st.brief.indexOf('x:') !== 0 ? RD[st.by.slice(2)] || [] : []; };
    var cmpNow = function () { var c = CP.filter(function (x) { return 'c:' + x.id === st.by; })[0]; return c ? c.groups : st.by === 'group' ? CG : null; };
    var bkey = function () { return st.pass > 1 && st.brief.indexOf('x:') !== 0 ? st.brief + st.pass : st.brief; };    // a later pass of a brief is <brief><k>
    var count = function (b) { var n = 0, m, g; for (m in M[b] || {}) for (g in M[b][m]) n++; return n; };
    F.briefs.forEach(function (b) { if (!st.brief && count(b.id)) st.brief = b.id; });
    if (!st.brief) st.brief = F.extra.length ? 'x:' + F.extra[0].id : F.briefs[0].id;
    var seen = {}, b0, m0, g0;
    for (b0 in M) for (m0 in M[b0]) for (g0 in M[b0][m0]) seen[g0] = 1;
    if (Object.keys(seen).length === 1 && OG.some(function (g) { return seen[g.id]; })) { st.by = 'model'; st.group = Object.keys(seen)[0]; }   // one group so far: put its two authors side by side
    else if (!CG.some(function (g) { return seen[g.id]; }) && OG.some(function (g) { return seen[g.id]; })) { st.by = 'model'; st.group = OG.filter(function (g) { return seen[g.id]; })[0].id; }   // no film of the compared groups yet
    var sel = el('div', { class: 'fp-sel' }), tests = el('p', { class: 'fp-tests' }), laneInfo = el('div', { class: 'fp-info' });
    host.appendChild(sel); host.appendChild(tests); host.appendChild(laneInfo);
    var player = HRC.players.films = new SyncPlayer(host, { fps: F.fps || 24, keys: true, cover: 0.12 }), shownBrief = null;
    var full = 0; F.groups.forEach(function (g) { full += g.models ? g.models.length : F.models.length; });
    var briefSeg = segs(F.briefs.map(function (b) { var n = count(b.id); return [b.id, b.name, false, '']; })
      .concat(F.extra.map(function (x) { return ['x:' + x.id, x.name]; })), st.brief, function (v) { st.brief = v; update(); });
    var modelSeg = segs(CM.map(function (m) { return [m.id, m.short]; }), st.model, function (v) { st.model = v; update(); });
    var LB = F.labels || {};
    var bySeg = segs((CP.length ? CP.map(function (c) { return ['c:' + c.id, c.label]; }) : [['group', LB.group || UI.by_group]]).concat([['model', LB.model || UI.by_model]]), st.by, function (v) {
      st.by = v; update();
      if (v.indexOf('c:') === 0 && HRC.compare) HRC.compare.open(v.slice(2), true);      // the verdict panel above follows
    });
    var groupSeg = segs(OG.map(function (g) { return [g.id, g.label]; }), st.group, function (v) { st.group = v; update(); });
    var gBrief = group(UI.brief, briefSeg), gBy = group(UI.compare, bySeg), gModel = group(UI.author, modelSeg), gGroup = group(UI.group, groupSeg), gPass = group(UI.pass, el('span')), gRd = group(UI.reading, el('span'));
    gRd.classList.add('grp-rd');
    sel.appendChild(gBrief); sel.appendChild(gPass); sel.appendChild(gRd); sel.appendChild(gBy); sel.appendChild(gModel); sel.appendChild(gGroup);
    var cells = $$('.rcell[data-rd]').filter(function (c) { return c.dataset.rd; });      // the first screen's cells: one per reading of the main question
    var stillsBox = $('#filmstills'), stillsUI = stillsBox && $('.stills-ui', stillsBox), sst = { id: null, l: null, r: null };

    function hi(f) { return F.pack4k ? F.pack4k.replace(/\/?$/, '/') + f.src.replace(/^media\//, '') : null; }
    function lanesNow() {
      var x = st.brief.indexOf('x:') === 0 ? F.extra.filter(function (e) { return 'x:' + e.id === st.brief; })[0] : null;
      if (x) return x.lanes;
      var b = M[bkey()] || {};
      var cg = cmpNow();
      if (cg) {
        var rds = rdsNow(), rd = rds.filter(function (r) { return r.key === st.rd; })[0] || null;
        var nameOf = function (k) { var r = rds.filter(function (x) { return x.key === k; })[0]; return r ? r.name : k; };
        return cg.map(function (g) {
          var R = (F.runs || {})[g.id] || {}, key = bkey() + '.' + st.model;
          var ag = rd && rd.again ? (R.again || {})[key] : null;      // this reading takes the film made anew beside the frozen one
          var f = ag ? ag.film : (b[st.model] || {})[g.id];
          var inn = ag ? ag['in'] : (R['in'] || {})[key], notes = [];
          if (inn && rds.length) notes.push(inn.length ? UI.in_rd + inn.map(nameOf).join('、') : UI.in_none);      // the readings that count this film
          if (!ag && (R.r2 || {})[key]) notes.push(R.r2[key]);        // a frozen pool: how many packages of round two the tree took
          var base = { tag: g.label, label: g.name, group: g.id, cfg: (ag ? ag.cfg : (R.cfg || {})[key]) || '', notes: notes, again: !!ag };
          if (f) return Object.assign({}, f, base, { hi: hi(f) });
          // no film on the page: the result file has one (not copied here yet), or the run ended without one and says why, or there is none yet
          base.missing = (ag || (R.has || {})[key]) ? UI.film_soon : (R.none || {})[key] || true;
          return base;
        });
      }
      return F.models.map(function (m) {
        var f = (b[m.id] || {})[st.group];
        return f ? Object.assign({}, f, { tag: m.short, label: m.name, hi: hi(f) }) : { tag: m.short, label: m.name, missing: true };
      });
    }
    function update() {
      var isX = st.brief.indexOf('x:') === 0;
      gBy.hidden = isX; gModel.hidden = isX || st.by === 'model' || CM.length < 2; gGroup.hidden = isX || st.by !== 'model' || OG.length < 2;
      var info = isX ? F.extra.filter(function (e) { return 'x:' + e.id === st.brief; })[0] : F.briefs.filter(function (b) { return b.id === st.brief; })[0];
      tests.textContent = info ? (info.note || info.tests || '') : '';
      var ps = (!isX && st.by !== 'model' && info && info.passes) || [1];
      if (ps.indexOf(st.pass) < 0) st.pass = ps[0];
      gPass.hidden = ps.length < 2;
      if (!gPass.hidden) gPass.replaceChild(segs(ps.map(function (k) { return [k, UI.pass_n.replace('{n}', k)]; }), st.pass, function (v) { st.pass = +v; update(); }), gPass.lastChild);
      var rds = rdsNow();                                   // the readings of this question: which one the films on screen belong to
      gRd.hidden = rds.length < 2;
      if (!gRd.hidden) {
        if (!rds.some(function (r) { return r.key === st.rd; })) st.rd = rds[0].key;
        gRd.replaceChild(segs(rds.map(function (r) { return [r.key, r.name]; }), st.rd, function (v) { st.rd = v; update(); }), gRd.lastChild);
      }
      var onMain = !gRd.hidden && st.by === 'c:' + F.main;
      cells.forEach(function (c) { c.setAttribute('aria-pressed', String(onMain && c.dataset.rd === st.rd)); });
      var lanes = lanesNow(), rd = rds.filter(function (r) { return r.key === st.rd; })[0];
      laneInfo.textContent = '';
      var said = function (L) { return !!(L.notes && (L.notes.length || L.cfg)); };
      var anyInfo = lanes.some(said);
      laneInfo.className = 'fp-info' + (anyInfo ? ' n' + lanes.length : '');
      lanes.forEach(function (L) {                          // above the films, a column per lane: its settings file, the readings its film belongs to, round two
        if (!anyInfo) return;
        var line = el('p', { class: 'fp-lane ' + laneClass(L.group) + (said(L) ? '' : ' empty'), 'data-group': L.group || '' });
        if (said(L)) {
          line.appendChild(el('b', { text: L.tag }));
          if (L.cfg) line.appendChild(el('i', { class: 'fp-cfg', text: L.cfg }));
          L.notes.forEach(function (n) { line.appendChild(el('span', { text: n })); });
        }
        laneInfo.appendChild(line);
      });
      var why = rd && !gRd.hidden ? rd.out[bkey() + '.' + st.model] : null;       // this reading does not have the pair: the file's reason
      if (why) laneInfo.appendChild(el('p', { class: 'fp-out', text: rd.name + UI.rd_lacks + why }));
      player.setLanes(lanes, shownBrief === bkey());        // the same brief keeps its place on the time line
      shownBrief = bkey();
      stills();
    }
    function stills() {
      if (!stillsBox) return;
      var isX = st.brief.indexOf('x:') === 0;
      var list = (F.stills || []).filter(function (s) {
        if (s.brief !== bkey()) return false;
        if (isX) return true;
        return st.by !== 'model' ? (s.model === st.model && !s.group) : (s.group === st.group && !s.model);
      });
      stillsBox.hidden = !list.length;
      if (!list.length) return;
      var cur = list.filter(function (s) { return s.id === sst.id; })[0] || list.filter(function (s) { return s.title === sst.title; })[0] || list[0];
      sst.id = cur.id; sst.title = cur.title;
      var known = F.groups.concat(F.models), sides = known.filter(function (g) { return cur.sides[g.id]; }).map(function (g) { return g.id; });
      Object.keys(cur.sides).forEach(function (k) { if (sides.indexOf(k) < 0) sides.push(k); });
      var cg = cmpNow();                                // a question: its older group on the left, its newer one on the right
      if (cg && cg.length === 2 && sst.cmp !== st.by && sides.indexOf(cg[0].id) >= 0 && sides.indexOf(cg[1].id) >= 0) { sst.l = cg[0].id; sst.r = cg[1].id; sst.cmp = st.by; }
      if (sides.indexOf(sst.l) < 0) sst.l = sides[0];
      if (sides.indexOf(sst.r) < 0 || sst.r === sst.l) sst.r = sides[sides.length - 1];
      var meta = function (id) {
        var g = F.groups.filter(function (x) { return x.id === id; })[0], m = F.models.filter(function (x) { return x.id === id; })[0];
        return g ? { tag: g.label, label: g.name, group: g.id } : m ? { tag: m.short, label: '' } : { tag: id, label: '' };
      };
      var ref = function (id, side) { var r = Object.assign(meta(id), cur.sides[id]); if (!r.group) r.group = side === 'l' ? 'A0' : 'B'; return r; };
      stillsUI.textContent = '';
      var row = el('div', { class: 'fp-sel' });
      if (list.length > 1) row.appendChild(segs(list.map(function (s) { return [s.id, s.title]; }), sst.id, function (v) { sst.id = v; sst.title = null; stills(); }));
      if (sides.length > 2) {
        row.appendChild(group(UI.left, segs(sides.map(function (s) { return [s, meta(s).tag]; }), sst.l, function (v) { sst.l = v; if (sst.r === v) sst.r = sides.filter(function (s) { return s !== v; })[0]; stills(); })));
        row.appendChild(group(UI.right, segs(sides.map(function (s) { return [s, meta(s).tag]; }), sst.r, function (v) { sst.r = v; if (sst.l === v) sst.l = sides.filter(function (s) { return s !== v; })[0]; stills(); })));
      }
      stillsUI.appendChild(row);
      HRC.wipes.stills = imageWipe(ref(sst.l, 'l'), ref(sst.r, 'r'));
      stillsUI.appendChild(HRC.wipes.stills);
    }
    update();
    HRC.films = {
      state: st,
      setCompare: function (qid) {                    // a tab of the comparison was picked: its two groups side by side, when either has a film
        var c = CP.filter(function (x) { return x.id === qid; })[0];
        if (!c || st.by === 'c:' + qid) return;
        if (st.by === 'model' && !c.groups.some(function (g) { return seen[g.id]; })) return;
        st.by = 'c:' + qid; bySeg.set(st.by); update();
      },
      setReading: function (key) {                    // a cell of the first screen was picked: the main question in that reading
        if (!(RD[F.main] || []).some(function (r) { return r.key === key; })) return;
        if (st.brief.indexOf('x:') === 0) { st.brief = F.briefs[0].id; briefSeg.set(st.brief); }
        st.by = 'c:' + F.main; bySeg.set(st.by); st.rd = key; update();
        if (HRC.compare) HRC.compare.open(F.main, true);
      },
      lanes: lanesNow
    };
    cells.forEach(function (c) { c.addEventListener('click', function () { HRC.films.setReading(c.dataset.rd); }); });
  }

  /* ---------- the film-level comparison: a tab per question ---------- */
  function initCompare() {
    $$('[data-cmp]').forEach(function (box) {
      var tabs = $$('.cmp-tab', box), panels = $$('.cmp-panel', box);
      var open = function (qid, fromFilms, focus) {
        if (!tabs.some(function (t) { return t.dataset.q === qid; })) return;
        tabs.forEach(function (t) { var on = t.dataset.q === qid; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
        panels.forEach(function (p) { p.hidden = p.dataset.q !== qid; });
        if (!fromFilms && HRC.films) HRC.films.setCompare(qid);
      };
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { open(t.dataset.q); });
        t.addEventListener('keydown', function (e) {
          var j = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : -9;
          if (j === -9) return;
          e.preventDefault(); open(tabs[(j + tabs.length) % tabs.length].dataset.q, false, true);
        });
      });
      HRC.compare = { open: open };
    });
    $$('a[data-q]').forEach(function (a) {              // lines elsewhere on the page that stand for one question
      a.addEventListener('click', function () { if (HRC.compare) HRC.compare.open(a.dataset.q); });
    });
  }

  /* ---------- evidence viewers in the cards ---------- */
  function Evidence(host, id, spec) {
    var me = this;
    this.host = host; this.id = id; this.spec = spec; this.player = null;
    this.sel = (spec.variants[0].key || []).slice();
    this.vi = 0;
    host.textContent = '';
    if (spec.dims && spec.dims.length) {
      var bar = el('div', { class: 'ev-dims' });
      this.dimSegs = spec.dims.map(function (d, k) {
        var s = segs(d.options, me.sel[k], function (v) { me.choose(k, v); });
        bar.appendChild(group(d.name, s));
        return s;
      });
      host.appendChild(bar);
    } else if (spec.variants.length > 1) {
      var bar2 = el('div', { class: 'ev-dims' });
      bar2.appendChild(segs(spec.variants.map(function (v, i) { return [i, v.label || String(i + 1)]; }), 0, function (i) { me.vi = +i; me.show(); }));
      host.appendChild(bar2);
    }
    this.view = el('div', { class: 'ev-view' });
    host.appendChild(this.view);
    this.show();
  }
  Evidence.prototype.choose = function (k, v) {
    var vs = this.spec.variants, sel = this.sel.slice(), i, best = -1, score, bs = -1;
    sel[k] = String(v);
    for (i = 0; i < vs.length; i++) {            // the variant that has this option and agrees most with the rest
      if (String((vs[i].key || [])[k]) !== String(v)) continue;
      score = vs[i].key.filter(function (x, j) { return String(x) === String(sel[j]); }).length;
      if (score > bs) { bs = score; best = i; }
    }
    if (best < 0) return;
    this.vi = best; this.sel = vs[best].key.map(String);
    (this.dimSegs || []).forEach(function (s, j) { s.set(sel[j] = vs[best].key[j]); });
    this.show();
  };
  Evidence.prototype.show = function () {
    var v = this.spec.variants[this.vi], kind = v.kind || this.spec.kind, view = this.view, a = v.a, b = v.b, p;
    if (this.player) { this.player.destroy(); this.player = null; delete HRC.players['ev:' + this.id]; }
    view.textContent = '';
    var lane = function (r, side) { return Object.assign({ group: side === 'a' ? 'A0' : 'B' }, r); };
    if ((kind === 'wipe' || kind === 'pair' || kind === 'abaudio') && a && b && a.video && b.video) {
      p = this.player = HRC.players['ev:' + this.id] = new SyncPlayer(view, {
        fps: a.fps || 24, compact: true, preload: 'metadata', cover: v.cover || 0, audioFollows: kind === 'abaudio',
        modes: kind === 'abaudio' ? ['solo'] : ['wipe', 'grid'], mode: kind === 'abaudio' ? 'solo' : kind === 'pair' ? 'grid' : 'wipe'
      });
      p.setLanes([lane(a, 'a'), lane(b, 'b')]);
    } else if (kind === 'wipe' && a && b) {
      HRC.wipes[this.id] = imageWipe(lane(a, 'a'), lane(b, 'b'), { sweep: this.spec.sweep });
      view.appendChild(HRC.wipes[this.id]);
    } else if (kind === 'pair' && a && b) {
      var pair = el('div', { class: 'ev-pair' });
      [[a, 'l'], [b, 'r']].forEach(function (x) {
        pair.appendChild(el('figure', null, el('img', { class: 'zoomable', loading: 'lazy', src: url(x[0].src), alt: x[0].label || '', width: x[0].w, height: x[0].h }), wlabel(lane(x[0], x[1] === 'l' ? 'a' : 'b'), 'l')));
      });
      view.appendChild(pair);
    } else if (v.img && v.img.video) {              // one clip on its own
      p = this.player = HRC.players['ev:' + this.id] = new SyncPlayer(view, { fps: v.img.fps || 24, compact: true, preload: 'metadata', modes: ['grid'], mode: 'grid' });
      p.setLanes([Object.assign({ group: 'B' }, v.img)]);
    } else if (v.img) {
      view.appendChild(el('div', { class: 'ev-img' }, el('img', { class: 'zoomable', loading: 'lazy', src: url(v.img.src), alt: v.label || '', width: v.img.w, height: v.img.h })));
    }
    if (v.caption) view.appendChild(el('div', { class: 'ev-cap', text: v.caption }));
    if (this.spec.nest && this.dimSegs) {          // the later rows only offer what exists under the first row's choice
      var vs = this.spec.variants, s0 = String(v.key[0]);
      this.dimSegs.forEach(function (box, k) {
        if (!k) return;
        var n = 0;
        $$('.seg', box).forEach(function (b) {
          b.hidden = !vs.some(function (x) { return String(x.key[0]) === s0 && String(x.key[k]) === b.dataset.v; });
          if (!b.hidden) n++;
        });
        box.parentNode.hidden = n < 2;
      });
    }
  };
  function initEvidence() {
    var specs = DATA.evidence || {}, made = {};
    var make = function (node) {
      var id = node.dataset.ev;
      if (made[id] || !specs[id]) return;
      made[id] = new Evidence(node, id, specs[id]);
    };
    HRC.evidence = made; HRC.makeEvidence = function (id) { var n = $('.ev[data-ev="' + id + '"]'); if (n) make(n); return made[id]; };
    var nodes = $$('.ev[data-ev]');
    if (!('IntersectionObserver' in window)) { nodes.forEach(make); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); make(e.target); } }); }, { rootMargin: '600px 0px' });
    nodes.forEach(function (n) { if (n.dataset.eager) make(n); else io.observe(n); });
  }

  /* ---------- a direction: pick a card ---------- */
  function initPanels() {
    $$('[data-panel]').forEach(function (panel) {
      var tabs = $$('.pick', panel), cards = $$('.card', panel);
      var open = function (id, focus) {
        tabs.forEach(function (t) { var on = t.dataset.card === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
        cards.forEach(function (c) {
          var on = c.dataset.card === id;
          if (!on) { var p = HRC.players['ev:' + c.dataset.card]; if (p) p.pause(); }
          c.hidden = !on;
        });
        if (HRC.makeEvidence) HRC.makeEvidence(id);
      };
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { open(t.dataset.card); });
        t.addEventListener('keydown', function (e) {
          var j = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? i - 1 : -9;
          if (j === -9) return;
          e.preventDefault(); open(tabs[(j + tabs.length) % tabs.length].dataset.card, true);
        });
      });
      if (tabs.length) {
        var want = location.hash.slice(1), hit = tabs.filter(function (t) { return t.dataset.card === want; })[0];
        open(hit ? hit.dataset.card : tabs[0].dataset.card);
        if (hit) panel.scrollIntoView();
      }
    });
  }

  function initSwitchFilter() {
    $$('[data-swfilter]').forEach(function (box) {
      var rows = $$('tbody tr', box.closest('.hblock'));
      $$('.seg', box).forEach(function (b) {
        b.addEventListener('click', function () {
          $$('.seg', box).forEach(function (x) { x.classList.toggle('on', x === b); });
          rows.forEach(function (r) { r.classList.toggle('hide', b.dataset.f !== '*' && r.dataset.dir !== b.dataset.f); });
        });
      });
    });
  }

  function initLightbox() {
    var lb = $('#lightbox');
    if (!lb) return;
    var img = $('img', lb), close = function () { lb.hidden = true; img.removeAttribute('src'); };
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains('zoomable')) { img.src = t.dataset.full || t.currentSrc || t.src; lb.hidden = false; }
      else if (!lb.hidden && lb.contains(t)) close();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) close(); });
  }

  function initTips() {
    var tip = $('#tip');
    if (!tip) return;
    document.addEventListener('pointermove', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
      if (!t || e.pointerType === 'touch') { tip.hidden = true; return; }
      tip.textContent = t.dataset.tip; tip.hidden = false;
      var w = tip.offsetWidth;
      tip.style.left = clamp(e.clientX + 14, 8, innerWidth - w - 8) + 'px'; tip.style.top = (e.clientY + 18) + 'px';
    });
    document.addEventListener('pointerleave', function () { tip.hidden = true; });
  }

  function initNav() {
    var links = $$('.top nav a[href^="#"]'), map = {};
    if (!links.length || !('IntersectionObserver' in window)) return;
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle('on', a === map[e.target.id]); }); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  initEvidence(); initFilms(); initCompare(); initPanels(); initSwitchFilter(); initLightbox(); initTips(); initNav();
  HRC.ready = true;
})();

/* ---------- lists that switch one pane (the giveaways) and the table of every switch ---------- */
(function () {
  'use strict';
  var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  all('[data-tabs]').forEach(function (box) {
    var tabs = all('[role=tab]', box), panes = all('[role=tabpanel]', box);
    var open = function (i, focus) {
      tabs.forEach(function (t, j) { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; if (i === j && focus) t.focus(); });
      panes.forEach(function (p, j) { p.hidden = i !== j; });
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { open(i); });
      t.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? i - 1 : -9;
        if (j === -9) return;
        e.preventDefault(); open((j + tabs.length) % tabs.length, true);
      });
    });
    if (tabs.length) open(0);
  });

  all('[data-ledger]').forEach(function (box) {
    var segs = all('button[data-fate]', box), rows = all('.lg-row', box), heads = all('.lg-group', box);
    var show = function (f) {
      segs.forEach(function (x) { var on = x.dataset.fate === f; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      rows.forEach(function (r) { r.classList.toggle('hide', f !== '*' && r.dataset.fate !== f); });
      heads.forEach(function (h) {
        var any = false, n = h.nextElementSibling;
        while (n && !n.classList.contains('lg-group')) { if (n.classList.contains('lg-row') && !n.classList.contains('hide')) any = true; n = n.nextElementSibling; }
        h.classList.toggle('hide', !any);
      });
    };
    segs.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.fate); }); });
    var jump = function () {            /* switches.html#sw-12 opens that line */
      var el = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
      if (el && el.classList.contains('lg-row')) { show('*'); el.open = true; el.scrollIntoView({ block: 'center' }); }
    };
    window.addEventListener('hashchange', jump);
    jump();
  });
})();

/* a link to one card (#d2-render) on the page that is already open */
(function () {
  'use strict';
  window.addEventListener('hashchange', function () {
    var want = location.hash.slice(1).replace(/[^\w-]/g, '');
    if (!want) return;
    var t = document.querySelector('[data-panel] .pick[data-card="' + want + '"]');
    if (t) { t.click(); t.closest('[data-panel]').scrollIntoView(); }
  });
})();
