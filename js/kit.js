/* ==========================================================
   kit.js - shared tools (same as the sample): element builder, sounds, voice-over,
   and drag-and-drop with a tap / keyboard alternative.
   ========================================================== */
(function () {
  'use strict';
  var App = window.App = window.App || {};
  App.scale = 1;
  App.reduced = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  /* h('div.cls.other', {attrs}, children|html) */
  App.h = function (sel, attrs, kids) {
    var p = sel.split('.'), n = document.createElement(p[0] || 'div');
    if (p.length > 1) n.className = p.slice(1).join(' ');
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'on') Object.keys(attrs.on).forEach(function (e) { n.addEventListener(e, attrs.on[e]); });
      else if (attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
    });
    if (n.tagName === 'BUTTON' && !n.hasAttribute('type')) n.type = 'button';
    if (typeof kids === 'string') n.innerHTML = kids;
    else (kids || []).forEach(function (k) { if (k) n.appendChild(k); });
    return n;
  };
  App.img = function (path, cls, alt) { return '<img class="' + (cls || '') + '" src="Assets/Images/' + path + '.webp" alt="' + (alt || '') + '" draggable="false">'; };

  /* ---------- sounds: short neutral tones, never "right" or "wrong" ---------- */
  var ctx = null, muted = false;
  function tone(f, at, len, type, vol, to) {
    var t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + len + .02);
  }
  App.sound = function (name) {
    if (muted) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      if (name === 'tap') tone(540, 0, .06, 'sine', .08, 360);
      if (name === 'place') { tone(300, 0, .09, 'triangle', .12, 420); tone(520, .06, .08, 'sine', .06); }
      if (name === 'stamp') { tone(140, 0, .16, 'triangle', .3, 60); tone(700, .03, .04, 'square', .02); }
      if (name === 'badge') [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * .1, .3, 'triangle', .09); });
    } catch (e) { /* audio is optional */ }
  };

  /* ---------- voice-over: recorded clip if present, else browser voice ----------
     say(text, id)                 plays a line; muting stops it.
     say(text, id, {tick, done})   a question: tick(part, secondsLeft) follows the clip and
                                   done() fires when it ends. Muting only silences it, so the
                                   wait is the same for everyone. If the clip is missing,
                                   blocked or stuck, a clock of the same length takes over,
                                   so done() always fires.
     One <audio> element is reused: iPads only allow later clips on an element the
     learner has already started with a tap.                                        */
  var clip = new Audio(), job = null, missing = {}, voice = null, STUCK = 8000;
  clip.preload = 'auto';
  if (/[?&]fast=1/.test(location.search)) clip.defaultPlaybackRate = clip.playbackRate = 8;   // reviewers only: ?fast=1 plays question clips 8x faster
  function pickVoice() {
    var vs = (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(function (v) { return /^en/i.test(v.lang); });
    var pref = [/en.IN/i, /Google UK English Female/i, /(Libby|Sonia|Aria|Jenny|Zira)/i, /Samantha|Karen/i, /en.GB/i];
    for (var i = 0; i < pref.length; i++) for (var j = 0; j < vs.length; j++) if (pref[i].test(vs[j].name) || pref[i].test(vs[j].lang)) return vs[j];
    return vs[0] || null;
  }
  function finish(j) {
    if (job !== j) return;
    clearInterval(j.timer); job = null; bgmLevel(false);
    if (j.on) { j.on.tick(1, 0); j.on.done(); }
  }
  function clock(j, since) {   // count down what is left without relying on the audio
    if (j.from) return;
    var d = clip.duration, known = j.clip && isFinite(d) && d > 0;
    j.len = known ? d : j.text.split(/\s+/).length / 2.3 + 1;
    j.from = (since || Date.now()) - (known ? clip.currentTime * 1000 : 0);
  }
  function watch(j) {
    if (!j.from) {
      var d = clip.duration, t = clip.currentTime;
      if (t !== j.last) { j.last = t; j.moved = Date.now(); }
      if (Date.now() - j.moved > STUCK) clock(j, j.moved);   // the stall counts towards the wait
      else if (isFinite(d) && d > 0) j.on.tick(Math.min(1, t / d), d - t);
    }
    if (j.from) {
      var gone = (Date.now() - j.from) / 1000;
      if (gone >= j.len) finish(j); else j.on.tick(gone / j.len, j.len - gone);
    }
  }
  function speak(j) {
    j.clip = false; if (j.on) clock(j);
    if (!window.speechSynthesis) { if (!j.on) finish(j); return; }
    if (muted) return;
    var u = new SpeechSynthesisUtterance(j.text);
    voice = voice || pickVoice(); if (voice) { u.voice = voice; u.lang = voice.lang; }
    u.rate = .96; u.pitch = 1.08;
    u.onend = function () { if (!j.hushed) finish(j); };
    u.onerror = function () { if (!j.on) finish(j); };   // a question still has its clock
    bgmLevel(true);
    speechSynthesis.speak(u);
  }
  clip.onended = function () { if (job && job.clip && clip.ended) finish(job); };
  clip.onerror = function () { if (job && job.clip) { missing[job.id] = true; speak(job); } };
  App.Voice = {
    say: function (text, id, on) {
      this.stop();
      if (muted && !on) return;
      var j = job = { text: text, id: id, on: on, clip: !!id && !missing[id], last: -1, moved: Date.now() };
      if (j.clip) {
        clip.src = 'vo/' + id + '.mp3'; clip.muted = muted; if (/[?&]fast=1/.test(location.search)) clip.playbackRate = 8;
        bgmLevel(!muted);
        var p = clip.play();
        if (p && p.catch) p.catch(function (e) { if (job === j && e.name === 'NotAllowedError') { bgmLevel(false); if (on) clock(j); else finish(j); } });
      } else speak(j);
      if (on && job === j) { on.tick(0, 0); j.timer = setInterval(function () { watch(j); }, 100); }
    },
    stop: function () {
      if (job) clearInterval(job.timer);
      job = null; clip.pause(); bgmLevel(false);
      if (window.speechSynthesis) speechSynthesis.cancel();
     
    },
    hush: function (on) {
      if (job && !job.on) { if (on) this.stop(); return; }
      clip.muted = on;
      if (on) bgmLevel(false);
      if (on && job && !job.clip && window.speechSynthesis) { job.hushed = true; speechSynthesis.cancel(); }
    }
  };

  /* ---------- background music: loops BGM.mp3, ducks gently under voice-over ---------- */
  var bgm = new Audio(), bgmStarted = false, BGM_IDLE = 0.9, BGM_DUCK = 0.55;
  bgm.src = 'BGM.mp3';
  bgm.loop = true;
  bgm.preload = 'auto';
  bgm.volume = BGM_IDLE;
  function bgmLevel(duck) { bgm.volume = duck ? BGM_DUCK : BGM_IDLE; }
  function unlockBgm() {
    if (!bgmStarted || muted || !bgm.paused) return;
    var p = bgm.play();
    if (p && p.catch) p.catch(function () { /* wait for next user gesture */ });
  }
  ['pointerdown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, unlockBgm, true);
  });
  App.BGM = {
    start: function () {
      bgmStarted = true;
      bgm.muted = muted;
      if (muted || !bgm.paused) return;
      var p = bgm.play();
      if (p && p.catch) p.catch(function () { /* autoplay blocked until user gesture */ });
    },
    stop: function () { bgmStarted = false; bgm.pause(); bgm.currentTime = 0; },
    hush: function (on) {
      bgm.muted = on;
      if (!on && bgmStarted && bgm.paused) unlockBgm();
    }
  };

  App.mute = function (on) {
    if (on !== undefined) {
      muted = on;
      App.Voice.hush(on);
      App.BGM.hush(on);
    }
    return muted;
  };

  /* ---------- drag(el, {onDrop(target), onTap()}) ----------
     Targets are elements with [data-drop]. A short press without moving, or
     Enter / Space on the keyboard, calls onTap instead.                    */
  App.drag = function (el, opt) {
    el.classList.add('draggable');
    el.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      var sx = e.clientX, sy = e.clientY, r = el.getBoundingClientRect(), ghost = null, over = null;
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      function move(ev) {
        if (!ghost) {
          if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return;
          ghost = el.cloneNode(true); ghost.classList.add('drag-ghost');
          ghost.style.width = el.offsetWidth + 'px'; ghost.style.height = el.offsetHeight + 'px';
          document.getElementById('app').appendChild(ghost);
          el.classList.add('is-dragging');
        }
        var a = document.getElementById('app').getBoundingClientRect();
        ghost.style.left = (r.left + ev.clientX - sx - a.left) / App.scale + 'px';
        ghost.style.top = (r.top + ev.clientY - sy - a.top) / App.scale + 'px';
        var t = document.elementFromPoint(ev.clientX, ev.clientY);
        t = t && t.closest('[data-drop]');
        if (t !== over) { if (over) over.classList.remove('is-over'); over = t; if (over) over.classList.add('is-over'); }
      }
      function done(ev) {
        el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', done); el.removeEventListener('pointercancel', done);
        if (over) over.classList.remove('is-over');
        if (!ghost) return;
        ghost.remove(); el.classList.remove('is-dragging');
        el._dragged = true; setTimeout(function () { el._dragged = false; }, 0);
        if (ev.type === 'pointerup' && over) opt.onDrop(over);
      }
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', done); el.addEventListener('pointercancel', done);
    });
    el.addEventListener('click', function () { if (!el._dragged) opt.onTap(); });
    return el;
  };
})();
