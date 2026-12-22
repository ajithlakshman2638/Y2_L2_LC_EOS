/* ==========================================================
   missions.js - the 18 Community Festival tasks.
   Each task is a game layer over ONE sheet item (content.js).
   Option text is always the sheet's own wording, read from
   api.options. `o` is the ORIGINAL option index (0 = Option 1),
   and api.set(o) records it; sequence tasks record the full order.
   Nothing here knows or shows which option is correct.

   api.order    options in the learner's shuffled order
   api.options  the sheet's option texts
   api.set(v)   record a response (index, array for a sequence, or null)
   ========================================================== */
(function () {
  'use strict';
  var App = window.App, h = App.h, img = App.img;

  function scene(root, bg, cls) {
    root.className = 'scene ' + cls;
    root.innerHTML = '<div class="scene__bg" style="background-image:url(Assets/Images/Backgrounds/' + bg + '.webp)"></div>';
  }
  function add(root, sel, attrs, html) { var n = h(sel, attrs || {}, html || ''); root.appendChild(n); return n; }
  function again(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  /* position of an element inside the scene, in unscaled stage pixels */
  function posIn(root, el) {
    var r = el.getBoundingClientRect(), a = root.getBoundingClientRect(), s = App.scale || 1;
    return { x: (r.left - a.left) / s, y: (r.top - a.top) / s, w: r.width / s, h: r.height / s };
  }
  /* Pieces that go into ONE place (drag onto the target, or just tap a piece). */
  function intoOne(api, pieces, target, place) {
    function put(p) {
      pieces.forEach(function (x) { x.classList.toggle('is-used', x === p); x.setAttribute('aria-pressed', x === p); });
      place(+p.dataset.o, p); target.classList.add('is-full'); again(target, 'is-hit');
      api.set(+p.dataset.o);
    }
    target.setAttribute('data-drop', 'slot');
    pieces.forEach(function (p) {
      p.setAttribute('aria-pressed', 'false');
      App.drag(p, { onDrop: function (t) { if (t === target || target.contains(t)) put(p); }, onTap: function () { put(p); } });
    });
  }
  /* One tool dragged onto one of several options (or tap an option). */
  function toolOnto(api, tool, spots, place) {
    function pick(s) {
      spots.forEach(function (x) { x.classList.toggle('is-picked', x === s); x.setAttribute('aria-pressed', x === s); });
      place(+s.dataset.o, s); api.set(+s.dataset.o);
    }
    spots.forEach(function (s) { s.setAttribute('data-drop', 'spot'); s.setAttribute('aria-pressed', 'false'); s.addEventListener('click', function () { pick(s); }); });
    App.drag(tool, { onDrop: function (t) { var s = spots.indexOf(t); if (s >= 0) pick(spots[s]); }, onTap: function () { spots.forEach(function (s) { again(s, 'is-hinting'); }); } });
  }
  /* Cards put in order in numbered slots. Tap = next free slot; tap a placed card = take it out. */
  function sorter(api, slots, cards, tray) {
    var held = slots.map(function () { return null; });
    function paint() {
      cards.forEach(function (c) { var i = held.indexOf(c); (i < 0 ? tray : slots[i].querySelector('.slot__in')).appendChild(c); c.classList.toggle('is-placed', i >= 0); });
      slots.forEach(function (s, i) { s.classList.toggle('is-full', !!held[i]); });
      var v = held.map(function (c) { return c ? +c.dataset.o : null; });
      api.set(v.indexOf(null) < 0 ? v : (v.some(function (x) { return x !== null; }) ? v.filter(function (x) { return x !== null; }) : null));
    }
    function put(c, i) {
      var from = held.indexOf(c), other = held[i];
      if (from >= 0) held[from] = other && other !== c ? other : null;
      held[i] = c; App.sound('place'); paint();
    }
    slots.forEach(function (s) { s.setAttribute('data-drop', 'slot'); });
    cards.forEach(function (c) {
      App.drag(c, {
        onDrop: function (t) {
          var i = slots.indexOf(t);
          if (i >= 0) put(c, i); else if (held.indexOf(c) >= 0) { held[held.indexOf(c)] = null; paint(); }
        },
        onTap: function () {
          var at = held.indexOf(c), free = held.indexOf(null);
          if (at >= 0) { held[at] = null; App.sound('tap'); paint(); } else if (free >= 0) put(c, free);
          c.focus({ preventScroll: true });
        }
      });
    });
    paint();
  }
  /* option pieces in shuffled order */
  function pieces(api, tray, sel, html) {
    return api.order.map(function (o, i) {
      var p = h('button.' + sel, { 'data-o': o }, html(api.options[o], o, i)); tray.appendChild(p); return p;
    });
  }

  var M = App.MISSIONS = {};

  /* a small cartoon face, so volunteers and visitors are people, not initials */
  function face(skin, hair, shirt, cls) {
    return '<svg class="face ' + (cls || '') + '" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="40" fill="' + shirt + '" opacity=".22"/>' +
      '<path d="M12 80c2-20 14-26 28-26s26 6 28 26z" fill="' + shirt + '"/><rect x="34" y="46" width="12" height="12" rx="5" fill="' + skin + '"/>' +
      '<circle cx="40" cy="32" r="17" fill="' + skin + '"/><path d="M22 30c0-14 9-19 19-19s17 6 17 18c-4-6-9-9-17-9s-14 3-19 10z" fill="' + hair + '"/>' +
      '<circle cx="34" cy="33" r="2.2" fill="#2b1d16"/><circle cx="46" cy="33" r="2.2" fill="#2b1d16"/><path d="M34 40q6 5 12 0" stroke="#2b1d16" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  }
  var FACES = {
    sam: face('#e8b98f', '#3a2a1e', '#2f7d6d'), mia: face('#c98a62', '#22140f', '#d2563f'), leo: face('#f1c9a4', '#7a4a1e', '#3b6fb5'),
    aman: face('#b9774e', '#1c120d', '#8a4fc0'), sara: face('#e2a97c', '#2a1810', '#e08a00'), vol: face('#d89d72', '#4a2a16', '#0b7a7f'),
    vis: face('#f0c8a0', '#6b6b6b', '#c8453a'), judge: face('#c68a5e', '#8e8e8e', '#33415f'), kid: face('#e0a878', '#1c120d', '#3c7a2c')
  };
  function bars(n, cls) { var s = ''; for (var i = 0; i < n; i++) s += '<i style="height:' + (20 + ((i * 37) % 70)) + '%"></i>'; return '<span class="wave ' + (cls || '') + '" aria-hidden="true">' + s + '</span>'; }

  /* ================= Stop 1 · Team Communication Hub ================= */

  /* 1 - queue a negotiation behaviour for a volunteer avatar */
  M['L2LC-EOS-01'] = {
    title: 'The Listening Console', how: 'Drag one behaviour card into the <em>Next action</em> slot of the console.',
    mount: function (root, api) {
      scene(root, 'bg_hub', 't1');
      var con = add(root, 'div.console', {}, '<div class="console__top">' + FACES.vol + '<div><b>Volunteer avatar · Ravi</b><small>Negotiation practice · Live</small></div>' + bars(18) + '</div>' +
        '<div class="console__lane"><span class="lane lane--done"><small>Done</small>Greet</span><span class="lane lane--now"><small>Now playing</small>Other speaks</span><span class="lane lane--next" ><small>Next action</small><span class="console__slot"><i>Drop a card here</i></span></span></div>' +
        '<div class="console__knobs" aria-hidden="true"><u></u><u></u><u></u><u></u></div>');
      var tray = add(root, 'div.tray.tray--tracks', {}, '<h3 class="rack__title">Behaviour cards</h3>');
      var list = pieces(api, tray, 'piece.track', function (t) { return '<svg class="track__ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#0b7a7f"/><path d="M10 7.5l6 4.5-6 4.5z" fill="#fff"/></svg><span>' + esc(t) + '</span>'; });
      intoOne(api, list, con, function (o) { con.querySelector('.console__slot').innerHTML = '<b class="track track--in">' + esc(api.options[o]) + '</b>'; App.sound('place'); });
    }
  };

  /* 2 - tag Sam's summary with its purpose */
  M['L2LC-EOS-02'] = {
    title: 'The Discussion Replay', how: 'Drag one tag onto Sam’s summary in the replay.',
    mount: function (root, api) {
      scene(root, 'bg_hub', 't2');
      var rp = add(root, 'div.replay', {}, '<div class="replay__bar"><b></b><span>Group discussion · Replay</span><u>● REC</u></div>' +
        '<div class="replay__row"><span class="who">' + FACES.mia + '<small>Mia</small></span><span class="who">' + FACES.leo + '<small>Leo</small></span><span class="who who--sam">' + FACES.sam + '<small>Sam</small></span></div>' +
        '<div class="replay__say"><b>Sam’s summary</b><p>“So far I’ve heard each of your points, and here is how I would put them together…”</p>' +
        '<div class="replay__tag"><i>Drop a tag here</i></div></div><div class="replay__time"><u></u></div>');
      var tray = add(root, 'div.tray.tray--labels', {}, '<h3 class="rack__title">Purpose tags</h3>');
      var list = pieces(api, tray, 'piece.label', function (t) { return '<b class="label__hole"></b><span>' + esc(t) + '</span>'; });
      intoOne(api, list, rp, function (o) { rp.querySelector('.replay__tag').innerHTML = '<b class="label label--tied"><b class="label__hole"></b>' + esc(api.options[o]) + '</b>'; App.sound('place'); });
    }
  };

  /* 3 - send Mia a coaching action */
  M['L2LC-EOS-03'] = {
    title: 'The Debate Repair', how: 'Drag one coaching card to Mia’s coach radio.',
    mount: function (root, api) {
      scene(root, 'bg_hub', 't3');
      var st = add(root, 'div.debate', {}, '<div class="debate__duo"><span class="who who--lg">' + FACES.mia + '<small>Mia</small><em class="oops">“But I think—”</em></span><span class="debate__vs">DEBATE</span><span class="who who--lg">' + FACES.leo + '<small>Leo</small></span></div>' +
        '<div class="radio"><div class="radio__ant"></div><div class="radio__body"><small>Coach radio → Mia</small><span class="radio__slot"><i>Drop a coaching card</i></span></div></div>');
      var tray = add(root, 'div.tray.tray--cues', {}, '<h3 class="rack__title">Coaching cards</h3>');
      var list = pieces(api, tray, 'piece.cue', function (t) { return '<svg class="cue__ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a7 7 0 0 0-7 7v4a3 3 0 0 0 3 3h1v-7H6.1A6 6 0 0 1 12 4a6 6 0 0 1 5.9 6H15v7h3a3 3 0 0 1-3 3h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + esc(t) + '</span>'; });
      intoOne(api, list, st.querySelector('.radio'), function (o) { st.querySelector('.radio__slot').innerHTML = '<b class="cue cue--in">' + esc(api.options[o]) + '</b>'; st.classList.add('is-sent'); App.sound('place'); });
    }
  };

  /* 4 - send an informal message in the team chat */
  M['L2LC-EOS-04'] = {
    title: 'The Friend Chat', how: 'Drag one message into the chat box to send it to your teammate.',
    mount: function (root, api) {
      scene(root, 'bg_hub', 't4');
      var ph = add(root, 'div.phone', {}, '<div class="phone__top"><span class="phone__face">' + FACES.kid + '</span><div><b>Teammate · Dev</b><small>Online · Informal chat</small></div></div>' +
        '<div class="phone__thread"><p class="msg msg--in">Do you have the link for our meeting?</p><div class="phone__sent"></div></div>' +
        '<div class="phone__input"><span class="phone__drop"><i>Drag your message here</i></span><b class="phone__send" aria-hidden="true">➤</b></div>');
      var tray = add(root, 'div.tray.tray--bubbles', {}, '<h3 class="rack__title">Drafts</h3>');
      var list = pieces(api, tray, 'piece.bubble', function (t) { return '<span>' + esc(t) + '</span>'; });
      intoOne(api, list, ph, function (o) {
        ph.querySelector('.phone__sent').innerHTML = '<p class="msg msg--out">' + esc(api.options[o]) + '</p>'; ph.querySelector('.phone__drop').innerHTML = '<i>Message sent</i>'; App.sound('place');
      });
    }
  };

  /* 5 - pick the closing for a professional email */
  M['L2LC-EOS-05'] = {
    title: 'The Email Sign-off', how: 'Drag one closing onto the sign-off line of the email draft.',
    mount: function (root, api) {
      scene(root, 'bg_hub', 't5');
      var mail = add(root, 'div.mail', {}, '<div class="mail__bar"><i></i><i></i><i></i><span>New message · Draft</span></div>' +
        '<div class="mail__hd"><p><small>To</small> Ms. Rao, Festival Director</p><p><small>Subject</small> Request for the stage schedule</p></div>' +
        '<div class="mail__body"><p>Dear Ms. Rao,</p><span class="skel"></span><span class="skel skel--2"></span><span class="skel skel--3"></span>' +
        '<div class="mail__sign"><small>Sign-off</small><span class="mail__slot"><i>Drop a closing here</i></span><p>Maya Thomas</p></div></div>');
      var tray = add(root, 'div.tray.tray--seals', {}, '<h3 class="rack__title">Closings</h3>');
      var list = pieces(api, tray, 'piece.close', function (t) { return '<span>' + esc(t) + '</span>'; });
      intoOne(api, list, mail, function (o) { mail.querySelector('.mail__slot').innerHTML = '<b class="mail__in">' + esc(api.options[o]) + ',</b>'; App.sound('place'); });
    }
  };

  /* 6 - run the tone scanner on two messages */
  M['L2LC-EOS-06'] = {
    title: 'The Tone Diagnostic', how: 'Drag one finding card onto the tone scanner.',
    mount: function (root, api) {
      scene(root, 'bg_hub', 't6');
      var sc = add(root, 'div.scan', {}, '<div class="mini mini--a"><div class="mini__hd">' + FACES.aman + '<b>Aman → Teacher</b></div><p class="msg msg--out">“Yo sir, send me the notes, thanks!”</p></div>' +
        '<div class="mini mini--b"><div class="mini__hd">' + FACES.sara + '<b>Sara → Friend</b></div><p class="msg msg--out">“Dear Meera, kindly share your notes at your convenience.”</p></div>' +
        '<div class="scanner"><div class="scanner__lens"><i>Drop a finding here</i></div><small>Tone scanner</small></div>');
      var tray = add(root, 'div.tray.tray--finds', {}, '<h3 class="rack__title">Findings</h3>');
      var list = pieces(api, tray, 'piece.find', function (t) { return '<svg class="find__ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span>' + esc(t) + '</span>'; });
      intoOne(api, list, sc.querySelector('.scanner'), function (o) { sc.querySelector('.scanner__lens').innerHTML = '<b class="find find--in">' + esc(api.options[o]) + '</b>'; sc.classList.add('is-scanned'); App.sound('place'); });
    }
  };

  /* ================= Stop 2 · Visitor Information Centre ================= */

  /* 7 - choose the mission plate for the visitor guide */
  M['L2LC-EOS-07'] = {
    title: 'The Guide Launch', how: 'Drag one mission plate onto the cover of the visitor guide.',
    mount: function (root, api) {
      scene(root, 'bg_info', 't7');
      var bk = add(root, 'div.book', {}, img('Objects/travel_guide', 'book__pic') + '<div class="book__plate"><i>Drop a plate here</i></div>');
      var tray = add(root, 'div.tray.tray--plates', {}, '<h3 class="rack__title">Mission plates</h3>');
      var list = pieces(api, tray, 'piece.plate', function (t) { return '<b class="plate__screw"></b><span>' + esc(t) + '</span><b class="plate__screw"></b>'; });
      intoOne(api, list, bk, function (o) { bk.querySelector('.book__plate').innerHTML = '<b class="plate plate--in">' + esc(api.options[o]) + '</b>'; App.sound('stamp'); });
    }
  };

  /* 8 - fill the food guide panel with a content pack */
  M['L2LC-EOS-08'] = {
    title: 'The Food Trail', how: 'Drag one content crate into the open bay of the food guide panel.',
    mount: function (root, api) {
      scene(root, 'bg_info', 't8');
      var pn = add(root, 'div.foodpanel', {}, '<div class="foodpanel__hd"><b>Local food guide</b><small>Information panel</small></div>' +
        '<div class="foodpanel__grid"><span class="tile">' + img('Objects/food_basket', 'tile__pic') + '</span><span class="tile tile--dim"></span><span class="tile tile--dim"></span><div class="foodpanel__bay"><i>Drop a crate here</i></div></div>');
      var tray = add(root, 'div.tray.tray--crates', {}, '<h3 class="rack__title">Content packs</h3>');
      var list = pieces(api, tray, 'piece.crate', function (t) { return '<span class="crate__lid"></span><span>' + esc(t) + '</span>'; });
      intoOne(api, list, pn, function (o) { pn.querySelector('.foodpanel__bay').innerHTML = '<b class="crate crate--in">' + esc(api.options[o]) + '</b>'; App.sound('place'); });
    }
  };

  /* 9 - the reader's reaction to unexplained local phrases */
  M['L2LC-EOS-09'] = {
    title: 'The Phrase Helper', how: 'Drag one reaction card into the visitor’s thought bubble.',
    mount: function (root, api) {
      scene(root, 'bg_info', 't9');
      var vz = add(root, 'div.reader', {}, '<div class="reader__page"><b>Welcome to the Old Quarter</b><p><mark>“Namaste, yaar!”</mark> Try the <mark>“chai-pani”</mark> stall, then say <mark>“shukriya”</mark> to the vendor.</p></div>' +
        '<div class="reader__who">' + FACES.vis + '<small>Visitor</small></div><div class="tbub"><i>Drop a reaction here</i></div>');
      var tray = add(root, 'div.tray.tray--reacts', {}, '<h3 class="rack__title">Reactions</h3>');
      var list = pieces(api, tray, 'piece.react', function (t) { return '<svg class="react__ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="#c8453a"/></svg><span>' + esc(t) + '</span>'; });
      intoOne(api, list, vz, function (o) { vz.querySelector('.tbub').innerHTML = '<b class="react react--in">' + esc(api.options[o]) + '</b>'; vz.classList.add('is-thinking'); App.sound('place'); });
    }
  };

  /* 10 - connect the call-to-action plug to its result socket */
  M['L2LC-EOS-10'] = {
    title: 'The Action Button', how: 'Drag the cable plug onto one result socket, or tap a socket.',
    mount: function (root, api) {
      scene(root, 'bg_info', 't10');
      var post = add(root, 'div.cta', {}, '<div class="cta__poster"><span class="cta__chip">Festival announcement</span>' + img('Objects/megaphone', 'cta__pic') + '<b class="cta__btn">JOIN IN</b><span class="cta__lbl">Call to action</span></div>');
      var wire = add(root, 'div.wire', { 'aria-hidden': 'true' }, '<svg viewBox="0 0 1248 508"><path class="wire__bed" d=""/><path class="wire__core" d=""/></svg>');
      var tray = add(root, 'div.tray.tray--sockets', {}, '<h3 class="rack__title">Intended result</h3>');
      var spots = pieces(api, tray, 'piece.socket', function (t) { return '<span class="socket__hole"></span><span>' + esc(t) + '</span><span class="socket__led"></span>'; });
      var plug = add(root, 'button.plug', { 'aria-label': 'Cable plug from the call to action. Choose a result socket.' }, '<span class="plug__head"></span><span class="plug__pin"></span>');
      var paths = wire.querySelectorAll('path'), SX = 356, SY = 297, cur = { x: 520, y: 265 }, raf = 0;
      function draw(x, y) {
        var ex = x + 4, ey = y + 32, dx = Math.max(60, (ex - SX) / 2.2),
            d = 'M' + SX + ' ' + SY + ' C' + (SX + dx) + ' ' + SY + ' ' + (ex - dx) + ' ' + ey + ' ' + ex + ' ' + ey;
        paths[0].setAttribute('d', d); paths[1].setAttribute('d', d); cur = { x: x, y: y };
      }
      function glide(x, y) {
        cancelAnimationFrame(raf);
        var f = { x: cur.x, y: cur.y }, n = 0;
        (function step() {
          n++; var k = 1 - Math.pow(1 - n / 16, 3);
          var px = f.x + (x - f.x) * k, py = f.y + (y - f.y) * k;
          plug.style.left = px + 'px'; plug.style.top = py + 'px'; draw(px, py);
          if (n < 16) raf = requestAnimationFrame(step);
        })();
      }
      draw(520, 265); plug.style.top = '265px';
      toolOnto(api, plug, spots, function (o, s) {
        var p = posIn(root, s.querySelector('.socket__hole'));
        glide(p.x + p.w / 2 - 92, p.y + p.h / 2 - 32);
        post.classList.add('is-linked'); wire.classList.add('is-live'); plug.classList.add('is-seated'); App.sound('place');
      });
    }
  };

  /* 11 - the first block of a school announcement */
  M['L2LC-EOS-11'] = {
    title: 'The Lost Book Alert', how: 'Drag one block into the <em>First</em> space of the announcement.',
    mount: function (root, api) {
      scene(root, 'bg_info', 't11');
      var an = add(root, 'div.alert', {}, '<div class="alert__hd">' + img('Objects/loudspeaker', 'alert__pic') + '<b>School announcement</b><small>Missing library book</small></div>' +
        '<div class="alert__slots"><div class="aslot aslot--first"><span class="aslot__n">First</span><span class="aslot__in"><i>Drop a block here</i></span></div><div class="aslot aslot--lock"><span class="aslot__n">Next</span><span class="aslot__in"></span></div><div class="aslot aslot--lock"><span class="aslot__n">Last</span><span class="aslot__in"></span></div></div>');
      var tray = add(root, 'div.tray.tray--blocks', {}, '<h3 class="rack__title">Message blocks</h3>');
      var list = pieces(api, tray, 'piece.block', function (t) { return '<span>' + esc(t) + '</span>'; });
      intoOne(api, list, an.querySelector('.aslot--first'), function (o) { an.querySelector('.aslot--first .aslot__in').innerHTML = '<b class="block block--in">' + esc(api.options[o]) + '</b>'; App.sound('place'); });
    }
  };

  /* 12 - the missing piece of the clean festival PSA */
  M['L2LC-EOS-12'] = {
    title: 'The Clean Festival PSA', how: 'Drag one puzzle piece into the gap on the poster.',
    mount: function (root, api) {
      scene(root, 'bg_info', 't12');
      var po = add(root, 'div.poster', {}, '<div class="poster__top"><span class="poster__broom"></span><b>Keep our festival clean</b></div><div class="poster__body"><p class="poster__line">“Littering is bad.”</p><div class="poster__gap"><i>Drop a piece here</i></div></div><small class="poster__foot">Public service announcement</small>');
      var tray = add(root, 'div.tray.tray--puzzle', {}, '<h3 class="rack__title">Missing pieces</h3>');
      var list = pieces(api, tray, 'piece.puz', function (t) { return '<span>' + esc(t) + '</span>'; });
      intoOne(api, list, po, function (o) { po.querySelector('.poster__gap').innerHTML = '<b class="puz puz--in">' + esc(api.options[o]) + '</b>'; App.sound('place'); });
    }
  };

  /* ================= Stop 3 · Live Broadcast Arena ================= */

  /* 13 - load a preset cartridge into the commentary console */
  M['L2LC-EOS-13'] = {
    title: 'The Commentary Mixer', how: 'Drag one preset cartridge into the deck slot.',
    mount: function (root, api) {
      scene(root, 'bg_arena', 't13');
      var dk = add(root, 'div.deck', {}, '<div class="deck__top">' + img('Objects/microphone', 'deck__mic') + '<div><b>Sports commentary console</b><small>Load a preset</small></div></div>' +
        '<div class="deck__slot"><i>Drop a cartridge here</i></div><div class="deck__dials" aria-hidden="true"><u></u><u></u><u></u></div><div class="deck__led"><span></span><small>Preset loaded</small></div>');
      var tray = add(root, 'div.tray.tray--carts', {}, '<h3 class="rack__title">Presets</h3>');
      var list = pieces(api, tray, 'piece.cart', function (t) { return '<span class="cart__reels"><u></u><u></u></span><span>' + esc(t) + '</span>'; });
      intoOne(api, list, dk, function (o) { dk.querySelector('.deck__slot').innerHTML = '<b class="cart cart--in">' + esc(api.options[o]) + '</b>'; dk.classList.add('is-loaded'); App.sound('stamp'); });
    }
  };

  /* 14 - flag the weakness in the goal clip */
  var CROWD = (function () { var s = '', c = ['#e0267f', '#ffd23f', '#2bb3c0', '#fff', '#ff7a56', '#7a35bd']; for (var i = 0; i < 90; i++) s += '<circle cx="' + (6 + (i % 30) * 17) + '" cy="' + (64 + Math.floor(i / 30) * 15) + '" r="5" fill="' + c[(i * 7) % c.length] + '"/>'; return s; })();
  M['L2LC-EOS-14'] = {
    title: 'The Goal Replay', how: 'Drag the red review flag onto one issue, or tap an issue.',
    mount: function (root, api) {
      scene(root, 'bg_arena', 't14');
      var mon = add(root, 'div.monitor', {}, '<div class="monitor__screen">' +
        '<svg viewBox="0 0 516 306" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ec3f0"/><stop offset="1" stop-color="#d4f0fb"/></linearGradient><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f9a4c"/><stop offset="1" stop-color="#2c7d3a"/></linearGradient>' +
        '<pattern id="nt" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 0h9v9H0z" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/></pattern></defs>' +
        '<rect width="516" height="306" fill="url(#sk)"/><rect y="44" width="516" height="70" fill="#4a3a6a"/>' + CROWD + '<rect y="44" width="516" height="70" fill="#1d1038" opacity=".28"/>' +
        '<rect y="112" width="516" height="194" fill="url(#gr)"/>' +
        '<path d="M0 150h516M0 196h516M0 250h516" stroke="#fff" stroke-opacity=".08" stroke-width="30"/>' +
        '<path d="M300 112L170 306M360 112L420 306" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none"/><path d="M212 232h230" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>' +
        '<rect x="380" y="96" width="112" height="82" fill="url(#nt)"/><path d="M380 178V96h112v82" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>' +
        '<path d="M230 232Q300 150 386 150" stroke="#fff" stroke-opacity=".85" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round" fill="none"/>' +
        '<ellipse cx="170" cy="262" rx="30" ry="7" fill="#000" opacity=".25"/><rect x="156" y="196" width="28" height="48" rx="12" fill="#e0267f"/><circle cx="170" cy="182" r="14" fill="#7a4a2a"/><path d="M160 242l-12 22M180 242l30 14" stroke="#1d242c" stroke-width="9" stroke-linecap="round"/>' +
        '<circle cx="226" cy="238" r="12" fill="#fff" stroke="#9aa5b1" stroke-width="2"/><path d="M226 230l6 5-2 8h-8l-2-8z" fill="#33414d"/></svg>' +
        '<div class="live"><b>LIVE</b><small>Cup Final · Replay</small></div><div class="score"><span>HOME</span><b>1 – 0</b><span>AWAY</span></div>' +
        '<p class="cap"><small>COMMENTARY</small>“the ball went in”</p></div>' +
        '<div class="monitor__bar"><b>▶</b><u></u><small>Goal replay · Clip 2</small></div>');
      var tray = add(root, 'div.tray.tray--issues', {}, '<h3 class="rack__title">Review issues</h3>');
      var spots = pieces(api, tray, 'piece.issue', function (t) { return '<span class="issue__pin"></span><span>' + esc(t) + '</span>'; });
      var flag = add(root, 'button.flag', { 'aria-label': 'Red review flag. Choose an issue.' }, '<svg viewBox="0 0 70 130" aria-hidden="true"><rect x="10" y="4" width="8" height="122" rx="3" fill="#7a4e2a" stroke="#fff" stroke-width="2"/><path d="M17 8h46l-12 18 12 18H17z" fill="#d2392b"/><circle cx="13" cy="6" r="6" fill="#ffd23f"/></svg><span>Review flag</span>');
      toolOnto(api, flag, spots, function (o, s) {
        var p = posIn(root, s);
        flag.style.left = (p.x - 54) + 'px'; flag.style.top = (p.y + p.h / 2 - 118) + 'px';
        flag.classList.add('is-planted'); mon.classList.add('is-flagged'); App.sound('place');
      });
    }
  };

  /* 15 - an audience reaction for a calm final minute */
  M['L2LC-EOS-15'] = {
    title: 'The Final Minute', how: 'Drag one reaction card onto the audience meter.',
    mount: function (root, api) {
      scene(root, 'bg_arena', 't15');
      var cl = add(root, 'div.clock', {}, '<div class="clock__hd"><b>Final minute</b><span class="clock__time">0:59</span></div><div class="clock__line"><svg viewBox="0 0 300 60" aria-hidden="true"><path d="M0 30h300" stroke="#0b7a7f" stroke-width="4" fill="none" stroke-linecap="round"/></svg><small>Commentator’s voice · same calm tone</small></div>' +
        '<div class="clock__meter"><b>Audience reaction</b><span class="clock__slot"><i>Drop a reaction here</i></span></div>');
      var tray = add(root, 'div.tray.tray--cheers', {}, '<h3 class="rack__title">Reaction cards</h3>');
      var list = pieces(api, tray, 'piece.cheer', function (t) { return '<svg class="cheer__ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a5 5 0 0 0-5 5v3a5 5 0 0 0 10 0V7a5 5 0 0 0-5-5zM5 11a7 7 0 0 0 14 0M12 18v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + esc(t) + '</span>'; });
      intoOne(api, list, cl.querySelector('.clock__meter'), function (o) { cl.querySelector('.clock__slot').innerHTML = '<b class="cheer cheer--in">' + esc(api.options[o]) + '</b>'; App.sound('place'); });
    }
  };

  /* 16 - connect varied tone and pace to the audience effect */
  M['L2LC-EOS-16'] = {
    title: 'The Speech Mixer', how: 'Drag one effect card onto the audience speaker.',
    mount: function (root, api) {
      scene(root, 'bg_arena', 't16');
      var mx = add(root, 'div.mixer', {}, '<div class="mixer__desk"><div class="fader"><u></u><small>Tone</small></div><div class="fader fader--2"><u></u><small>Pace</small></div>' + bars(22, 'wave--wide') + '</div>' +
        '<div class="mixer__aud"><div class="crowd" aria-hidden="true">' + FACES.vis + FACES.kid + FACES.sara + FACES.vol + '</div><div class="mixer__slot"><b>Audience effect</b><span><i>Drop a card here</i></span></div></div>');
      var tray = add(root, 'div.tray.tray--fx', {}, '<h3 class="rack__title">Effect cards</h3>');
      var list = pieces(api, tray, 'piece.fx', function (t) { return '<svg class="fx__ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h3l2-6 4 12 3-9 2 3h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>' + esc(t) + '</span>'; });
      intoOne(api, list, mx.querySelector('.mixer__aud'), function (o) { mx.querySelector('.mixer__slot span').innerHTML = '<b class="fx fx--in">' + esc(api.options[o]) + '</b>'; App.sound('place'); });
    }
  };

  /* 17 - the first action for an unexpected question */
  M['L2LC-EOS-17'] = {
    title: 'The Science Fair Response', how: 'Drag one action card into <em>Step 1</em> of your answer plan.',
    mount: function (root, api) {
      scene(root, 'bg_arena', 't17');
      var sf = add(root, 'div.fair', {}, '<div class="fair__ask"><span class="who">' + FACES.judge + '<small>Judge</small></span><p class="fair__q">“Wait, why does that happen?”<small>An unexpected question!</small></p></div>' +
        '<div class="fair__plan"><div class="step step--1"><span class="step__n">Step 1</span><span class="step__in"><i>Drop an action here</i></span></div><div class="step step--lock"><span class="step__n">Step 2</span><span class="step__in"></span></div><div class="step step--lock"><span class="step__n">Step 3</span><span class="step__in"></span></div></div>');
      var tray = add(root, 'div.tray.tray--acts', {}, '<h3 class="rack__title">Action cards</h3>');
      var list = pieces(api, tray, 'piece.act', function (t, o, i) { return '<b class="act__n">' + 'ABC'[i] + '</b><span>' + esc(t) + '</span>'; });
      intoOne(api, list, sf.querySelector('.step--1'), function (o) { sf.querySelector('.step--1 .step__in').innerHTML = '<b class="act act--in">' + esc(api.options[o]) + '</b>'; App.sound('place'); });
    }
  };

  /* 18 - what the audience thinks when the speaker keeps reading notes */
  M['L2LC-EOS-18'] = {
    title: 'The Presenter Review', how: 'Drag one thought card into the audience’s thought cloud.',
    mount: function (root, api) {
      scene(root, 'bg_arena', 't18');
      var pr = add(root, 'div.presenter', {}, '<div class="lectern"><span class="lectern__who">' + FACES.sara + '</span><span class="lectern__notes"></span><small>Presenter · keeps looking at notes</small></div>' +
        '<div class="aud"><div class="aud__heads" aria-hidden="true">' + FACES.vis + FACES.kid + FACES.vol + FACES.aman + '</div><div class="cloud"><i>Drop a thought here</i></div></div>');
      var tray = add(root, 'div.tray.tray--thoughts', {}, '<h3 class="rack__title">Audience thoughts</h3>');
      var list = pieces(api, tray, 'piece.thought', function (t) { return '<span>' + esc(t) + '</span>'; });
      intoOne(api, list, pr.querySelector('.aud'), function (o) { pr.querySelector('.cloud').innerHTML = '<b class="thought thought--in">' + esc(api.options[o]) + '</b>'; App.sound('place'); });
    }
  };
})();
