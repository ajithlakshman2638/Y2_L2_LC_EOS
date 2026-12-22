/* ==========================================================
   main.js - screens, navigation, progress and the report.
   Navigation follows the sample EOS: every task must be answered,
   Next locks it, there is no going back, and no right / wrong
   feedback appears before the report.
   ========================================================== */
(function () {
  'use strict';
  var App = window.App, h = App.h, img = App.img, Q = window.CONTENT.questions;
  var $ = function (id) { return document.getElementById(id); };
  var STOPS = [
    { name: 'Team Communication Hub', token: 'Team Talk', pic: 'token1', bg: 'bg_hub', goal: 'Active listening and the right tone for messages' },
    { name: 'Visitor Information Centre', token: 'Guide Map', pic: 'token2', bg: 'bg_info', goal: 'Travel guides and announcements that work' },
    { name: 'Live Broadcast Arena', token: 'Live Mic', pic: 'token3', bg: 'bg_arena', goal: 'Lively commentary and speaking on the spot' }
  ];
  var S = null, host, busy = false, line = 0, locked = false;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function fresh(learnerId) {
    S = { screen: 'cover', currentIndex: 0, milestoneNumber: 1, learnerId: learnerId, attemptId: generateUuid(), startedAt: new Date().toISOString(),
      submittedAt: null, submitted: false, submitting: false, optionOrderMap: {}, answers: {}, lockedQids: {}, resultCache: null };
    S.optionOrderMap = buildOptionOrderMap(S.learnerId, S.attemptId);
  }
  function save() { LMSAdapter.saveState(S); }
  function mission() { return Q[S.currentIndex]; }
  function M() { return App.MISSIONS[mission().qid]; }
  function chapter() {
    if (S.screen === 'mission') return Math.floor(S.currentIndex / 6) + 1;
    if (S.screen === 'chapter' || S.screen === 'milestone') return S.milestoneNumber;
    return 0;
  }

  /* ---------- Maya with a speech bubble: the story screens ---------- */
  function guide(key, extra, photo) {
    var lines = App.NARRATION[key], ids = App.NARRATION_IDS[key];
    var dots = lines.length > 1 ? '<span class="guide__dots">' + lines.map(function (x, i) { return '<i' + (i === line ? ' class="is-on"' : '') + '></i>'; }).join('') + '</span>' : '';
    /* photo screens: Maya is part of the picture, so no cut-out is added */
    var wrap = h(photo ? 'div.guide.guide--photo' : 'div.guide', {}, (photo ? '' : img('Characters/maya_real', 'guide__pic')) + '<div class="guide__side"><div class="guide__talk"><h2>Maya, the festival coordinator</h2><p>' + lines[line] + '</p>' + dots + '</div></div>');
    if (extra) [].concat(extra).forEach(function (x) { wrap.querySelector('.guide__side').appendChild(x); });
    App.Voice.say(lines[line], ids[line]);
    return wrap;
  }
  /* story screens use the photographic version of a location; task scenes stay illustrated */
  function real(bg) { return bg.replace('bg_', 'bg_real_'); }
  function backdrop(name) { host.appendChild(h('div.scene__bg', { style: 'background-image:url(Assets/Images/Backgrounds/' + name + '.webp)' })); }
  /* a full-width story photograph in place of the location backdrop */
  function photo(name, alt) { host.appendChild(h('div.scene__bg.scene__bg--photo', { role: 'img', 'aria-label': alt, style: 'background-image:url(Assets/Images/Scenes/' + name + '.webp)' })); }
  /* three stops: done, open now, or still locked */
  function stopMap(now) {
    return h('ol.stops', { 'aria-label': 'The three stops' }, STOPS.map(function (c, i) {
      var st = i + 1 < now ? 'done' : i + 1 === now ? 'now' : 'locked';
      return '<li class="stop stop--' + (i + 1) + ' is-' + st + '"><span class="stop__pic" style="background-image:url(Assets/Images/Backgrounds/' + real(c.bg) + '.webp)"></span><b>' + (i + 1) + '. ' + c.name + '</b><small>' + (st === 'done' ? 'Complete' : st === 'now' ? 'Open now · 6 tasks' : 'Locked') + '</small>' +
        (st === 'locked' ? '<svg class="stop__lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" class="fill"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>' : '') +
        (st === 'done' ? img('Badges/' + c.pic, 'stop__token') : '') + '</li>';
    }).join(''));
  }
  function bar(name, x) {
    return '<li><div><span>' + esc(name) + '<small>' + x.correct + ' of ' + x.total + ' correct</small></span><b>' + x.rankPoints + ' / ' + x.maxRankPoints + '</b></div><i><u style="width:' + (x.maxRankPoints ? x.rankPoints / x.maxRankPoints * 100 : 0) + '%"></u></i></li>';
  }

  var SCREENS = {
    cover: {
      title: 'Level 2 · Language & Communication EOS', task: 'Press Start to join the festival crew.', next: 'Start',
      draw: function () {
        backdrop('bg_real_festival');
        host.appendChild(h('div.cover', {}, '<div class="cover__badges" aria-hidden="true">' + STOPS.map(function (c) { return img('Badges/' + c.pic); }).join('') + '</div><h2>The Community Festival Live</h2><p>End of Skill Assessment · Communication crew mission</p><ul><li><b>3</b>stops</li><li><b>18</b>tasks</li><li><b>20</b>minutes</li><li><b>120</b>Rank Points</li></ul>'));
        host.appendChild(h('div.cover__guide', {}, img('Characters/maya_real')));
      },
      go: function () { S.startedAt = new Date().toISOString(); to('story'); }
    },
    story: {
      title: 'A Mission for You', task: 'Meet Maya, the coordinator of the Community Festival.',
      next: function () { return line < 2 ? 'Next' : 'Let’s go'; },
      draw: function () {
        if (line === 1) { photo('scene_crew', 'Maya holds out a festival crew pass'); host.appendChild(guide('story', null, true)); return; }
        backdrop('bg_real_festival'); host.appendChild(guide('story', line === 2 ? stopMap(1) : null));
      },
      go: function () { if (line < 2) { line++; render(); } else { S.milestoneNumber = 1; to('chapter'); } }
    },
    chapter: {
      title: function () { return 'Stop ' + S.milestoneNumber + ' · ' + STOPS[S.milestoneNumber - 1].name; },
      task: function () { return STOPS[S.milestoneNumber - 1].goal + ': here are your six tasks.'; }, next: 'Begin',
      draw: function () {
        var n = S.milestoneNumber; backdrop(real(STOPS[n - 1].bg));
        host.appendChild(guide('chapter' + n, [stopMap(n), h('ol.tickets', {}, Q.slice(n * 6 - 6, n * 6).map(function (q) { return '<li><b>' + q.number + '</b>' + App.MISSIONS[q.qid].title + '</li>'; }).join(''))]));
      },
      go: function () { S.currentIndex = S.milestoneNumber * 6 - 6; to('mission'); }
    },
    mission: {
      title: function () { return 'Task ' + (S.currentIndex + 1) + ' · ' + M().title; },
      task: function () { return mission().stem; }, next: 'Next',
      draw: function () {
        var q = mission(), root = h('div.scene'); host.appendChild(root);
        root.setAttribute('role', 'group'); root.setAttribute('aria-label', M().title);
        M().mount(root, {
          order: S.optionOrderMap[q.qid], options: q.options,
          /* v: one original option index, an array (sequence), or null to clear */
          set: function (v) {
            if (S.lockedQids[q.qid]) return;
            if (v === null) delete S.answers[q.qid]; else S.answers[q.qid] = Array.isArray(v) ? v : [v];
            save(); buttons();
          }
        });
        root.insertBefore(h('p.how', {}, '<b>Your task</b>' + M().how), root.children[1] || null);
      },
      ready: function () { var a = S.answers[mission().qid]; return !!a && (mission().type !== 'sequence' || a.length === mission().options.length); },
      go: function () {
        var n = S.currentIndex + 1;
        S.lockedQids[mission().qid] = true; LMSAdapter.setProgress(Math.round(n / 18 * 100)); save();
        stamped(n, function () {
          if (n % 6 === 0) { S.milestoneNumber = n / 6; to('milestone'); } else { S.currentIndex = n; to('mission'); }
        });
      }
    },
    milestone: {
      title: function () { return 'Stop ' + S.milestoneNumber + ' Complete'; },
      task: function () { return 'You finished all six tasks at the ' + STOPS[S.milestoneNumber - 1].name + '.'; },
      next: function () { return S.milestoneNumber < 3 ? 'Next stop' : 'Go live'; },
      draw: function () {
        var n = S.milestoneNumber; App.sound('badge');
        photo('scene_stop' + n, n < 3 ? 'Maya holds up your ' + STOPS[n - 1].token + ' token' : 'Maya holds up all three crew tokens');
        host.appendChild(guide('milestone' + n, null, true));
      },
      go: function () { if (S.milestoneNumber < 3) { S.milestoneNumber++; to('chapter'); } else to('finale'); }
    },
    finale: {
      title: 'Showcase Day', task: 'All 18 tasks are locked in. Submit to open your report.',
      next: function () { return S.submitting ? 'Submitting' : 'Submit'; }, ready: function () { return !S.submitting; },
      draw: function () {
        backdrop('bg_real_launch');
        host.appendChild(guide('finale', h('div.champion', {}, STOPS.map(function (c, i) { return img('Badges/' + c.pic, 'champion__part champion__part--' + i); }).join('') + img('Objects/trophy_cup', 'champion__mag', 'The festival trophy') + img('Badges/champion', 'champion__big', 'Festival champion emblem'))));
      },
      go: function () {
        if (S.submitted || S.submitting) return;
        S.submitting = true; S.submittedAt = new Date().toISOString(); buttons();
        var res = evaluateAssessment(S);
        LMSAdapter.submit(res.payload).then(function () { S.submitted = true; S.submitting = false; S.resultCache = res; to('report'); App.sound('badge'); });
      }
    },
    report: {
      title: 'Your EOS Report', task: 'Your submission is recorded. The festival is live. Well done, crew member!', next: null,
      draw: function () {
        var r = S.resultCache || evaluateAssessment(S), b = r.bandObj;
        host.appendChild(h('div.report', {},
          '<section class="report__score">' + img('Badges/champion', '', 'Festival champion emblem') + '<span class="band band--' + b.band.toLowerCase() + '">' + b.band + ' band</span><h2>' + b.title + '</h2><p class="report__big">' + r.totalRankPoints + '<span> / ' + r.maxRankPoints + ' Rank Points</span></p><p>' + r.percent.toFixed(1) + '%, ' + r.totalCorrect + ' of ' + r.totalQuestions + ' correct</p></section>' +
          '<section><h3>Results by topic</h3><ul class="bars bars--tight">' + r.byIlm.map(function (x) { return bar(x.name, x); }).join('') + '</ul></section>' +
          '<section><h3>Results by thinking level</h3><ul class="bars">' + Object.keys(r.byThinking).map(function (k) { return bar(r.byThinking[k].label, r.byThinking[k]); }).join('') + '</ul><h3>Tokens for completing stops</h3><div class="report__badges">' + STOPS.map(function (c) { return '<span>' + img('Badges/' + c.pic) + c.token + '</span>'; }).join('') + '</div></section>'));
        if (/[?&]qa=1/.test(location.search)) {   // reviewers only: ?qa=1 shows the LMS payload
          var btn = h('button.btn.btn--secondary.btn--qa', {}, 'LMS payload');
          btn.onclick = function () { $('payloadView').textContent = JSON.stringify(r.payload, null, 2); openModal('payloadModal'); };
          host.appendChild(btn);
        }
      }
    }
  };

  function val(x) { return typeof x === 'function' ? x() : x; }
  function to(screen) { S.screen = screen; line = 0; save(); render(); }

  function buttons() {
    var sc = SCREENS[S.screen], label = val(sc.next), ok = !sc.ready || sc.ready();
    $('footbar').hidden = label === null;   // the report has nowhere further to go
    $('btnNextLabel').textContent = label || '';
    $('btnNext').disabled = !ok || busy || locked; $('btnNext').classList.toggle('is-ready', ok && !busy && !locked);
  }
  function trail() {
    var at = S.screen === 'mission' ? S.currentIndex : -1, n = Object.keys(S.lockedQids).length, ch = chapter();
    $('trail').hidden = S.screen === 'cover';
    $('trail').innerHTML = STOPS.map(function (c, i) {
      var dots = ''; for (var k = i * 6; k < i * 6 + 6; k++) dots += '<i class="' + (k < n ? 'is-done' : '') + (k === at ? ' is-now' : '') + '"></i>';
      return '<li class="leg leg--' + (i + 1) + (ch === i + 1 ? ' is-current' : '') + '"><span class="sr-only">' + esc(c.name) + ': ' + Math.max(0, Math.min(6, n - i * 6)) + ' of 6 tasks complete</span><span class="leg__dots" aria-hidden="true">' + dots + '<b class="' + (n >= i * 6 + 6 ? 'is-got' : '') + '">' + img('Badges/' + c.pic) + '</b></span></li>';
    }).join('');
  }
  function render() {
    var sc = SCREENS[S.screen];
    App.Voice.stop();
    $('app').dataset.chapter = chapter();
    host.innerHTML = ''; host.className = 'stage-host is-' + S.screen;
    $('stageTitle').textContent = val(sc.title); $('taskText').textContent = val(sc.task);
    locked = false; $('btnListen').hidden = $('gate').hidden = S.screen !== 'mission';
    sc.draw(); trail(); buttons();
    void host.offsetWidth; host.classList.add('enter');
    if (S.screen === 'mission') listenFirst();
  }

  /* The question is read out first: the stem, then the one-line task.
     The options are NOT read out. Everything stays on screen, but nothing
     in the task responds until the clip ends; the footer bar follows the
     clip's real length (vo/<qid>.mp3), or an estimate for the browser voice. */
  function question() { return mission().stem + ' ' + M().how; }
  function listenFirst() {
    var g = $('gate'), root = host.querySelector('.scene');
    locked = true; root.inert = true; host.classList.add('is-locked'); g.classList.remove('is-open'); buttons();
    $('gateText').textContent = 'Listen to the task. You can act when the bar is full.'; $('btnListen').disabled = true;
    App.Voice.say(question(), mission().qid, {
      tick: function (part, left) {
        var s = Math.ceil(left); $('gateFill').style.width = part * 100 + '%'; $('gateBar').setAttribute('aria-valuenow', Math.round(part * 100));
        $('gateTime').textContent = s ? Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2) : '';
      },
      done: function () {
        locked = false; root.inert = false; host.classList.remove('is-locked'); g.classList.add('is-open');
        $('gateText').textContent = 'Your turn! Go ahead.'; $('btnListen').disabled = false; App.sound('place'); buttons();
      }
    });
  }

  /* "Task complete" stamp: the same for every response */
  function stamped(n, then) {
    var m = $('stamped'); busy = true; buttons(); trail(); App.Voice.stop(); App.sound('stamp');
    m.innerHTML = '<div><small>Task ' + n + '</small>Done!</div>'; m.classList.add('is-show'); m.setAttribute('aria-hidden', 'false');
    setTimeout(function () { m.classList.remove('is-show'); m.setAttribute('aria-hidden', 'true'); busy = false; then(); $('workspace').focus({ preventScroll: true }); }, 1150);
  }

  var opener = null;
  function openModal(id) { opener = document.activeElement; $(id).hidden = false; $(id).querySelector('.btn').focus(); }
  function closeModals() { $('helpModal').hidden = $('payloadModal').hidden = true; if (opener) opener.focus(); opener = null; }

  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight, sc = App.scale = Math.min(vw / 1280, vh / 720);
    $('app').style.transform = 'translate(' + (-640 * sc) + 'px,' + (-360 * sc) + 'px) scale(' + sc + ')';
    $('rotateMsg').classList.toggle('is-show', vh > vw && vw < 700);
  }

  function boot() {
    host = $('stageHost');
    var init = LMSAdapter.init(), old = init.savedState;
    if (init.mode !== 'standalone' && old && old.submitted) { S = old; S.screen = 'report'; } else fresh(init.learnerId);
    fit(); window.addEventListener('resize', fit);
    document.addEventListener('dragstart', function (e) { e.preventDefault(); });
    $('btnNext').onclick = function () { var sc = SCREENS[S.screen]; if (busy || locked || (sc.ready && !sc.ready())) return; App.sound('tap'); sc.go(); };
    $('btnListen').onclick = function () { App.Voice.say(question(), mission().qid); };
    ['pointerdown', 'click', 'keydown'].forEach(function (n) {
      host.addEventListener(n, function (e) {
        if (!locked) return;
        e.stopPropagation(); if (e.key !== 'Tab') e.preventDefault();
        if (n === 'pointerdown') { var g = $('gate'); g.classList.remove('is-nudged'); void g.offsetWidth; g.classList.add('is-nudged'); }
      }, true);
    });
    $('btnSound').onclick = function () {
      var m = App.mute(!App.mute()), b = $('btnSound'); b.classList.toggle('is-muted', m); b.setAttribute('aria-pressed', m);
      b.setAttribute('aria-label', m ? 'Turn sound on' : 'Mute sound'); b.dataset.tip = m ? 'Sound off' : 'Sound on'; if (!m) App.sound('tap');
    };
    $('btnHelp').onclick = function () { openModal('helpModal'); };
    $('btnHelpClose').onclick = $('btnPayloadClose').onclick = closeModals;
    $('btnFull').hidden = !document.fullscreenEnabled;
    $('btnFull').onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); };
    document.addEventListener('keydown', function (e) {
      var open = document.querySelector('.modal:not([hidden])'); if (!open) return;
      if (e.key === 'Escape') closeModals();
      if (e.key === 'Tab') { e.preventDefault(); open.querySelector('.btn').focus(); }
    });
    var tip = $('tooltip');
    document.querySelectorAll('[data-tip]').forEach(function (b) {
      function show() { var r = b.getBoundingClientRect(); tip.textContent = b.dataset.tip; tip.style.left = r.left + r.width / 2 + 'px'; tip.style.top = r.bottom + 8 + 'px'; tip.classList.add('is-show'); }
      function hide() { tip.classList.remove('is-show'); }
      b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(); });
      b.addEventListener('focus', function () { if (b.matches(':focus-visible')) show(); });
      ['pointerleave', 'blur', 'click'].forEach(function (n) { b.addEventListener(n, hide); });
    });
    /* reviewers: ?task=N jumps straight to task N (1-18) */
    var jump = /[?&]task=(\d+)/.exec(location.search);
    if (jump) { S.currentIndex = Math.max(0, Math.min(17, +jump[1] - 1)); for (var k = 0; k < S.currentIndex; k++) S.lockedQids[Q[k].qid] = true; S.screen = 'mission'; }
    App.BGM.start();
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
