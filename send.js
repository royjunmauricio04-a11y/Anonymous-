/* send.html: the personal-link page. Visitors do not need an account:
   the page quietly gives them an anonymous session so the database can accept the message. */
(function () {
  var I_PLAY = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13L18 12z" fill="currentColor"/></svg>';
  var I_PAUSE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>';
  var I_OPEN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M17 7H9M17 7v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var I_X = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var I_SPIN = '<svg class="ico spin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

  'use strict';
  var C = window.APP_CONFIG || {};
  var REMOTE = !!(C.SUPABASE_URL && C.SUPABASE_KEY);
  var $ = function (i) { return document.getElementById(i); };
  var AUTH = 'anon-auth', SENT = 'anon-sent';
  var pick = null, last = [], tmr, au = new Audio(), playing = null;
  /* v16.2: open style + photo */
  var openStyle = 'classic', picData = null, picUrl = null;
  var OS = [
    ['classic', 'Classic', 'One tap and it unfolds by itself', '\u2709\uFE0F'],
    ['unfold', 'Unfold', 'They open the paper with a finger', '\uD83D\uDCC3'],
    ['envelope', 'Envelope', 'They pull the letter out of the envelope', '\uD83D\uDC8C'],
    ['tear', 'Tear', 'They tear the strip off the envelope', '\uD83C\uDF80'],
    ['postcard', 'Postcard', 'They flip the card with a finger', '\uD83D\uDCD1'],
    ['scroll', 'Scroll', 'They unroll the paper downwards', '\uD83D\uDCDC']
  ];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lget(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* v17.4: anonymous device key para sa server-side view dedupe */
  function deviceKey() { var k = 'anon-device-key', v = ''; try { v = localStorage.getItem(k) || ''; } catch (e) {} if (!v) { v = Math.random().toString(36).slice(2) + String(Date.now()); try { localStorage.setItem(k, v); } catch (e) {} } return v; }
  /* Premium analytics stays coarse: explicit ref tags, brand family only, and a
     locale/timezone hint. Never send a raw user-agent, model, IP, or GPS value. */
  function analyticsSource() {
    var s = ''; try { s = new URLSearchParams(location.search).get('ref') || ''; } catch (e) {}
    s = String(s).toLowerCase().trim();
    if (/^(tiktok|instagram|facebook|messenger|youtube|direct)$/.test(s)) return s;
    try {
      var ref = String(document.referrer || '').toLowerCase();
      if (/tiktok\.com/.test(ref)) return 'tiktok';
      if (/instagram\.com/.test(ref)) return 'instagram';
      if (/facebook\.com|fb\.com/.test(ref)) return 'facebook';
      if (/messenger\.com/.test(ref)) return 'messenger';
      if (/youtube\.com|youtu\.be/.test(ref)) return 'youtube';
    } catch (e2) {}
    return 'direct';
  }
  function phoneBrand() {
    var u = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(u)) return 'apple';
    if (/SM-|Samsung|SAMSUNG/i.test(u)) return 'samsung';
    if (/Xiaomi|Redmi|POCO/i.test(u)) return 'xiaomi';
    if (/OPPO/i.test(u)) return 'oppo';
    if (/vivo/i.test(u)) return 'vivo';
    if (/Huawei|HUAWEI/i.test(u)) return 'huawei';
    if (/Pixel/i.test(u)) return 'google';
    return 'unknown';
  }
  function regionHint() {
    var lang = '', tz = '';
    try { lang = navigator.language || ''; } catch (e) {}
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    return [lang, tz].filter(Boolean).join(' · ').slice(0, 80);
  }
  var curId = 'sLoad', pageStyle = null;
  /* the owner's background goes on whichever screen is showing (form, sent, ...) and off the others */
  function paint() {
    if (!window.CardStyle) return;
    ['sForm', 'sDone', 'sMiss', 'sMaint'].forEach(function (x) { CardStyle.hero($(x), x === curId ? pageStyle : null); });
  }
  function show(id) {
    ['sLoad', 'sForm', 'sDone', 'sMiss', 'sMaint'].forEach(function (x) { $(x).hidden = x !== id; });
    curId = id; paint();
    document.body.className = 'lp';   /* every state (form, sent, not found, maintenance) lives on the brand colour */
    window.scrollTo(0, 0);
  }
  function miss(t) { $('sMissTxt').textContent = t; show('sMiss'); }

  /* who is the link for? works with send.html?to=name (and the older #to=name) */
  var to = new URLSearchParams(location.search).get('to') || (location.hash.match(/to=([^&]+)/) || [])[1] || '';
  try { to = decodeURIComponent(to); } catch (e) {}
  to = to.trim();
  /* short links like https://site/dreamy (same idea as ngl.link/name) */
  var PAGES = { admin: 'admin.html', install: 'install.html', index: 'index.html', home: 'index.html', send: 'send.html' };   /* /admin, /install ... are pages, not usernames */
  if (!to) {
    var seg = location.pathname.replace(/^\/+|\/+$/g, ''); try { seg = decodeURIComponent(seg); } catch (e) {}
    if (seg && PAGES[seg.toLowerCase()] && seg.toLowerCase() !== 'send') { location.replace('/' + PAGES[seg.toLowerCase()] + location.search + location.hash); return; }   /* works even if the Render rule is missing */
    if (seg && seg.indexOf('/') < 0 && !/\.(html?|js|css|json|png|svg|ico|txt|xml)$/i.test(seg)) to = seg;
  }

  /* ---- session (shared with the main app) ---- */
  function sget() { return lget(AUTH, null); }
  function store(d) {
    var o = sget() || {};
    lset(AUTH, { access_token: d.access_token, refresh_token: d.refresh_token, user: d.user || o.user, exp: Math.floor(Date.now() / 1000) + (d.expires_in || 3600) });
  }
  var freshP = null;
  function fresh() {
    var s = sget();
    if (!s || !s.refresh_token || (s.exp && s.exp - 60 > Date.now() / 1000)) return Promise.resolve();
    if (freshP) return freshP;
    freshP = fetch(C.SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) })
      .then(function (r) { return r.ok ? r.json() : Promise.reject({ status: r.status }); }).then(store)
      .catch(function (e) { if (e && (e.status === 400 || e.status === 401 || e.status === 403)) { try { localStorage.removeItem(AUTH); } catch (x) {} } })   /* a weak signal never signs you out */
      .then(function () { freshP = null; });
    return freshP;
  }
  function api(path, opt) {
    opt = opt || {};
    return fresh().then(function () {
      var hd = { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' }, s = sget();
      if (s && s.access_token) hd.Authorization = 'Bearer ' + s.access_token;
      else if (/^eyJ/.test(C.SUPABASE_KEY)) hd.Authorization = 'Bearer ' + C.SUPABASE_KEY;
      opt.headers = Object.assign(hd, opt.headers);
      return fetch(C.SUPABASE_URL + '/rest/v1/' + path, opt).then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw { status: r.status, text: t }; });
        return r.json().catch(function () { return null; });
      });
    });
  }
  function rpc(n, a) { return api('rpc/' + n, { method: 'POST', body: JSON.stringify(a) }); }
  function ensureSession() {
    var s = sget(); if (s && s.access_token) return Promise.resolve();
    return fetch(C.SUPABASE_URL + '/auth/v1/signup', { method: 'POST', headers: { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ data: {} }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || !d.access_token) throw { off: true, status: r.status }; store(d); }); });
  }
  function why(e) {
    var m = ''; var code = '';
    try { var body = typeof e.text === 'string' ? JSON.parse(e.text) : (e.text || {}); m = body.message || ''; code = body.code || ''; } catch (x) {}
    if (e && e.off) return e.status === 429 ? 'Too many tries from this network. Please wait a few minutes.' : 'Sending is not switched on yet. The site owner must turn on Anonymous sign-ins in Supabase.';
    if (m === 'rate_limited') return 'You are sending too fast. Please try again in a while.';
    if (m === 'recipient_not_found') return 'That link is not connected to anyone.';
    if (m === 'blocked_sender') return 'This person is not accepting messages from you.';
    if (m === 'blocked_content') return 'That message has a word that is not allowed here. Please change it and try again.';
    if (m === 'invalid_message') return 'Your message must contain 1 to 5,000 characters.';
    if (m === 'invalid_recipient') return 'The recipient link is invalid. Please open the link again.';
    if (m === 'invalid_song') return 'Choose a song before sending.';
    if (m === 'invalid_artist') return 'The selected song is missing its artist. Please choose it again.';
    if (m === 'invalid_delivery_type') return 'This link is not configured for anonymous messages.';
    if (m === 'invalid_open_style') return 'The selected open style is unavailable. Please choose Classic and try again.';
    if (m === 'invalid_image') return 'The photo could not be attached. Remove it and try again.';
    if (m === 'invalid_voice') return 'The voice message could not be attached. Remove it and try again.';
    if (m === 'parent_public_only' || m === 'parent_not_found') return 'This message link is out of date. Refresh the page and try again.';
    if (m === 'login_required' || code === '42501') return 'Your anonymous session expired. Refresh the page and try again.';
    if (e && (e.status === 300)) return 'Sending is being fixed on our side. Please try again later.';
    if (!e || !e.status) return 'Could not reach the database. Check your connection.';
    return m ? 'Could not send: ' + m.replace(/_/g, ' ') + '.' : 'Could not send right now (error ' + e.status + ').';
  }

  /* ---- iTunes song search ---- */
  function itunes(term, limit, country) {
    var url = 'https://itunes.apple.com/search?media=music&entity=song&country=' + (country || 'PH') + '&limit=' + limit + '&term=' + encodeURIComponent(term);
    return fetch(url).then(function (r) { return r.json(); }).catch(function () {
      return new Promise(function (res, rej) {
        var cb = 'it' + Date.now() + Math.floor(Math.random() * 1e4), el = document.createElement('script');
        function clean() { delete window[cb]; el.remove(); }
        var t = setTimeout(function () { clean(); rej(); }, 6000);
        window[cb] = function (d) { clearTimeout(t); clean(); res(d); };
        el.onerror = function () { clearTimeout(t); clean(); rej(); };
        el.src = url + '&callback=' + cb; document.head.appendChild(el);
      });
    });
  }
  function art(c) {
    return /^https:\/\//.test(c || '')
      ? '<img class="art" alt="" loading="lazy" decoding="async" src="' + esc(c) + '">'
      : '<span class="art art-ph" aria-hidden="true"></span>';
  }
  var REC = [
    ["Tingin", "Cup of Joe, Janine"], ["Sana", "I Belong to the Zoo"], ["Multo", "Cup of Joe"],
    ["Babylon", "Taylor Swift"], ["Die With A Smile", "Lady Gaga, Bruno Mars"], ["Pagsamo", "Arthur Nery"],
    ["Heather", "Conan Gray"], ["Perfect", "Ed Sheeran"], ["Iris", "Goo Goo Dolls"]
  ];
  var recMeta = {}; /* "title|artist" -> { c, p } cached from iTunes */
  function recKey(t, a) { return (t + '|' + a).toLowerCase(); }
  function enrichRecs() {
    /* quietly fill cover + preview for visible recommendations */
    REC.forEach(function (s, i) {
      var k = recKey(s[0], s[1]);
      if (recMeta[k]) {
        if (last[i]) { last[i].c = recMeta[k].c; last[i].p = recMeta[k].p; }
        return;
      }
      itunes(s[0] + ' ' + s[1], 1).then(function (d) {
        var r = d.results && d.results[0];
        if (!r) return;
        recMeta[k] = { c: r.artworkUrl100 || '', p: r.previewUrl || '' };
        if (last[i] && last[i].t === s[0]) {
          last[i].c = recMeta[k].c;
          last[i].p = recMeta[k].p;
        }
        /* refresh list art if still open */
        if (!$('sres').hidden && last[i]) {
          var btn = $('sres').querySelector('button[data-i="' + i + '"]');
          if (btn && recMeta[k].c) {
            var img = btn.querySelector('.art');
            if (img && img.tagName !== 'IMG') {
              var n = document.createElement('img');
              n.className = 'art'; n.alt = ''; n.src = recMeta[k].c;
              img.replaceWith(n);
            }
          }
        }
      }).catch(function () {});
    });
  }
  function showRecs() {
    last = REC.map(function (s) {
      var m = recMeta[recKey(s[0], s[1])] || {};
      return { t: s[0], a: s[1], c: m.c || '', p: m.p || '' };
    });
    $('sres').innerHTML = '<div class="res-head">Recommended for you</div>' +
      last.map(function (s, i) {
        return '<button type="button" data-i="' + i + '">' + art(s.c) +
          '<span><b>' + esc(s.t) + '</b><span>' + esc(s.a) + '</span></span></button>';
      }).join('');
    $('sres').hidden = false;
    enrichRecs();
  }
  $('sq').onfocus = function () { if (!$('sq').value.trim() && !pick) showRecs(); };
  $('sq').oninput = function () {
    var raw = $('sq').value.trim(); clearTimeout(tmr);
    if (!raw) { showRecs(); return; }
    $('sres').innerHTML = '<button type="button" data-free="1">' + art('') +
      '<span><b>Use "' + esc(raw) + '"</b><span>Add as typed (Title - Artist)</span></span></button>';
    $('sres').hidden = false;
    tmr = setTimeout(function () {
      itunes(raw, 10).then(function (d) {
        if ($('sq').value.trim() !== raw) return;
        last = (d.results || []).map(function (x) {
          return { t: x.trackName, a: x.artistName, c: x.artworkUrl100, p: x.previewUrl || '' };
        });
        $('sres').innerHTML = last.map(function (s, i) {
          return '<button type="button" data-i="' + i + '">' + art(s.c) +
            '<span><b>' + esc(s.t) + '</b><span>' + esc(s.a) + '</span></span></button>';
        }).join('') +
          '<button type="button" data-free="1">' + art('') +
          '<span><b>Use "' + esc(raw) + '"</b><span>Add as typed (Title - Artist)</span></span></button>';
      }).catch(function () {});
    }, 350);
  };
  function stopAudio() {
    au.pause(); playing = null;
    var b = document.getElementById('spl');
    if (b) b.innerHTML = I_PLAY;
  }
  au.onended = stopAudio;
  /* iOS Safari: the first play() must happen inside a real tap or it is blocked. One silent blip on the first touch unlocks it. */
  var SILENT_WAV = 'UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';
  document.addEventListener('touchend', function () {
    try {
      au.src = 'data:audio/wav;base64,' + SILENT_WAV;
      au.play().then(function () { if (String(au.src).indexOf('data:audio') === 0) { au.pause(); au.currentTime = 0; } }).catch(function () {});
    } catch (e) {}
  }, { once: true, passive: true });
  function fillPickMeta(done) {
    if (pick[2] && pick[3]) { if (done) done(); return; }
    var k = recKey(pick[0], pick[1]);
    if (recMeta[k]) {
      if (!pick[2]) pick[2] = recMeta[k].c;
      if (!pick[3]) pick[3] = recMeta[k].p;
      if (done) done();
      return;
    }
    itunes(pick[0] + ' ' + pick[1], 1).then(function (d) {
      var r = d.results && d.results[0];
      if (r) {
        if (!pick[2]) pick[2] = r.artworkUrl100 || '';
        if (!pick[3]) pick[3] = r.previewUrl || '';
        recMeta[k] = { c: pick[2], p: pick[3] };
      }
    }).catch(function () {}).then(function () { if (done) done(); });
  }
  function renderPick() {
    if ($('ssurprise')) $('ssurprise').hidden = !!pick;
    if (!pick) { $('spicked').innerHTML = ''; $('sq').hidden = false; return; }
    /* always show circular play — fetch preview if missing */
    $('spicked').innerHTML =
      '<div class="lp-pick">' +
        art(pick[2]) +
        '<div class="pt"><b>' + esc(pick[0]) + '</b><span>' + esc(pick[1]) + '</span></div>' +
        '<button type="button" id="spl" class="lp-play" aria-label="Play 30 second preview">' + I_PLAY + '</button>' +
        '<button type="button" class="x" id="sx" aria-label="Remove song">' + I_X + '</button>' +
      '</div>';
    $('sx').onclick = function () { stopAudio(); pick = null; renderPick(); };
    $('spl').onclick = function () {
      if (playing) { stopAudio(); return; }
      function go(u) {
        if (!u) { var bb = $('spl'); if (bb) bb.innerHTML = I_PLAY; return; }
        au.src = u; playing = true;
        var b = $('spl'); if (b) b.innerHTML = I_PAUSE;
        au.play().catch(function () { stopAudio(); });
      }
      if (pick[3] && /^https:\/\//.test(pick[3])) { go(pick[3]); return; }
      var btn = $('spl'); if (btn) { btn.disabled = true; btn.innerHTML = I_SPIN; }
      fillPickMeta(function () {
        if (btn) btn.disabled = false;
        /* update cover in place without resetting play state */
        if (pick && pick[2] && /^https:\/\//.test(pick[2])) {
          var ph = $('spicked').querySelector('.art');
          if (ph && ph.tagName !== 'IMG') {
            var n = document.createElement('img');
            n.className = 'art'; n.alt = ''; n.src = pick[2];
            ph.replaceWith(n);
          }
        }
        go(pick[3] || '');
      });
    };
    /* if cover missing, fetch and swap art in place */
    if (!pick[2] || !/^https:\/\//.test(pick[2])) {
      fillPickMeta(function () {
        if (!pick || !pick[2]) return;
        var ph = $('spicked').querySelector('.art');
        if (ph && ph.tagName !== 'IMG') {
          var n = document.createElement('img');
          n.className = 'art'; n.alt = ''; n.src = pick[2];
          ph.replaceWith(n);
        }
      });
    }
  }
  $('sres').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.free) {
      var t = $('sq').value.trim().split(' - ');
      pick = [t[0], t[1] || 'Unknown artist', '', ''];
    } else {
      var o = last[+b.dataset.i];
      pick = [o.t, o.a, o.c || '', o.p || ''];
    }
    $('sres').hidden = true; $('sq').value = ''; $('sq').hidden = true;
    renderPick();
  };

  /* v19: song picker parity with main composer: outside tap / Escape closes, Surprise me */
  function closeRes() { $('sres').hidden = true; }
  document.addEventListener('pointerdown', function (e) {
    if ($('sres').hidden) return;
    if (e.target.closest('#sres') || e.target === $('sq')) return;
    closeRes();
  });
  $('sq').addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeRes(); $('sq').blur(); } });
  if ($('ssurprise')) $('ssurprise').onclick = function () {
    var pool = REC.filter(function (x) { return !pick || x[0] !== pick[0]; }), x = pool[Math.floor(Math.random() * pool.length)];
    var m = recMeta[recKey(x[0], x[1])] || {};
    pick = [x[0], x[1], m.c || '', m.p || ''];
    closeRes(); $('sq').value = ''; $('sq').hidden = true; renderPick();
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (er) {}
  };

  var ownerCard = null;
  /* always open the page from the very top (some in-app browsers, like Facebook's, restore a scrolled position) */
  function top0() { window.scrollTo(0, 0); requestAnimationFrame(function () { window.scrollTo(0, 0); }); setTimeout(function () { window.scrollTo(0, 0); }, 250); }
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  window.addEventListener('pageshow', top0);

  /* ---- message box: ideas + counter ---- */
  function grow() { var t = $('sText'); t.style.height = 'auto'; t.style.height = Math.min(300, Math.max(150, t.scrollHeight)) + 'px'; }
  function count() { $('sCount').textContent = $('sText').value.length + ' / 1000'; grow(); }
  $('sText').oninput = count;
  $('sPrompts').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var v = $('sText').value.trim(); $('sText').value = (v ? v + ' ' : '') + b.textContent + '. '; count(); $('sText').focus();
  };

  /* ---- open style picker + photo (v16.2) ---- */
  function styleName(id) { for (var i = 0; i < OS.length; i++) if (OS[i][0] === id) return OS[i][1]; return 'Classic'; }
  function renderStyle() {
    $('styleName').textContent = styleName(openStyle);
    $('osGrid').innerHTML = OS.map(function (s) {
      return '<button type="button" class="os-card' + (openStyle === s[0] ? ' on' : '') + '" data-os="' + s[0] + '">' +
        '<span class="ring" aria-hidden="true"></span><span class="ic">' + s[3] + '</span><b>' + s[1] + '</b><span class="d">' + s[2] + '</span></button>';
    }).join('');
  }
  $('styleBtn').onclick = function () {
    var p = $('stylePanel');
    p.hidden = !p.hidden;
    if (!p.hidden) { renderStyle(); p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  };
  $('osGrid').onclick = function (e) {
    var b = e.target.closest('.os-card'); if (!b) return;
    openStyle = b.dataset.os; renderStyle();
  };
  $('picBtn').onclick = function () { $('picFile').click(); };
  function shrinkPic(file) {
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var r = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = function () { URL.revokeObjectURL(url); no(); };
      img.src = url;
    });
  }
  $('picFile').onchange = function () {
    var f = this.files && this.files[0]; this.value = '';
    if (!f || !/^image\//.test(f.type)) return;
    shrinkPic(f).then(function (d) {
      picData = d; picUrl = null;
      $('picImg').src = d; $('picPrev').hidden = false;
      $('picBtn').textContent = '\uD83D\uDCF7 Change photo';
    }).catch(function () {});
  };
  $('picX').onclick = function () {
    picData = null; picUrl = null; $('picPrev').hidden = true; $('picImg').src = '';
    $('picBtn').textContent = '\uD83D\uDCF7 Add a photo (optional)';
  };
  /* v17.0: voice message (hanggang 15 segundo) */
  var voiceBlob = null, voiceUrl = null, rec = null, recTmr = null, recSecs = 0;
  function voiceNo() { var m = $('sMsg'); m.className = 'msg err'; m.textContent = 'Voice recording is not supported on this browser.'; }
  $('voiceBtn').onclick = function () {
    if (rec) { rec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { voiceNo(); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
      try { rec = new MediaRecorder(st); } catch (e) { voiceNo(); return; }
      var chunks = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        st.getTracks().forEach(function (tr) { tr.stop(); });
        clearInterval(recTmr); rec = null;
        $('voiceBtn').textContent = '\uD83C\uDF99\uFE0F Add a voice message (optional)';
        var type = (chunks[0] && chunks[0].type) || 'audio/webm';
        voiceBlob = new Blob(chunks, { type: type }); chunks = [];
        if (voiceBlob.size < 500) { voiceBlob = null; return; }
        voiceUrl = null;
        $('voiceStat').textContent = 'Recorded ' + recSecs + 's \u00B7 ' + Math.round(voiceBlob.size / 1024) + ' KB';
        $('voicePrev').hidden = false;
      };
      rec.start(); recSecs = 0;
      $('voiceBtn').textContent = '\u23F9 Stop recording';
      $('voiceStat').textContent = 'Recording... 0s (max 15s)';
      $('voicePrev').hidden = false;
      recTmr = setInterval(function () {
        recSecs++;
        if (rec) $('voiceStat').textContent = 'Recording... ' + recSecs + 's (max 15s)';
        if (recSecs >= 15 && rec) rec.stop();
      }, 1000);
    }).catch(function () { voiceNo(); });
  };
  $('voicePlay').onclick = function () {
    if (!voiceBlob) return;
    var a = new Audio(URL.createObjectURL(voiceBlob));
    a.play().catch(function () {});
  };
  $('voiceX').onclick = function () {
    voiceBlob = null; voiceUrl = null; $('voicePrev').hidden = true; $('voiceStat').textContent = '';
  };
  function uploadVoice() {
    if (!voiceBlob || voiceUrl) return Promise.resolve(voiceUrl);
    var s = sget();
    var ext = /mp4/.test(voiceBlob.type) ? 'm4a' : /mpeg|mp3/.test(voiceBlob.type) ? 'mp3' : /ogg/.test(voiceBlob.type) ? 'ogg' : 'webm';
    /* v17.2: i-normalize ang MIME type (ang storage policy ay hindi tumatanggap ng codecs na suffix) */
    var ctype = (voiceBlob.type || 'audio/webm').split(';')[0].trim().toLowerCase();
    if (['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/aac', 'audio/ogg', 'audio/wav'].indexOf(ctype) < 0) {
      ctype = /mp4/.test(voiceBlob.type) ? 'audio/mp4' : /ogg/.test(voiceBlob.type) ? 'audio/ogg' : 'audio/webm';
    }
    var name = 'voice/' + Date.now() + '-' + Math.floor(Math.random() * 1e8) + '.' + ext;
    return fetch(C.SUPABASE_URL + '/storage/v1/object/msg-voice/' + name, {
      method: 'POST',
      headers: { apikey: C.SUPABASE_KEY, Authorization: 'Bearer ' + ((s && s.access_token) || C.SUPABASE_KEY), 'Content-Type': ctype },
      body: voiceBlob
    }).then(function (r) {
      if (!r.ok) throw { status: r.status };
      voiceUrl = name;   /* v17.1: storage path na lang — private bucket + signed URL sa recipient side */
      return voiceUrl;
    }).catch(function () { return null; });   /* kapag fail ang voice upload, padalin pa rin ang message */
  }
  function dataURLtoBlob(d) {
    var p = d.split(','), m = /:(.*?);/.exec(p[0])[1], b = atob(p[1]), n = b.length, u = new Uint8Array(n);
    while (n--) u[n] = b.charCodeAt(n);
    return new Blob([u], { type: m });
  }
  function uploadPic() {
    if (!picData || picUrl) return Promise.resolve(picUrl);
    var s = sget();
    var name = 'msg/' + Date.now() + '-' + Math.floor(Math.random() * 1e8) + '.jpg';
    return fetch(C.SUPABASE_URL + '/storage/v1/object/msg-pics/' + name, {
      method: 'POST',
      headers: { apikey: C.SUPABASE_KEY, Authorization: 'Bearer ' + ((s && s.access_token) || C.SUPABASE_KEY), 'Content-Type': 'image/jpeg' },
      body: dataURLtoBlob(picData)
    }).then(function (r) {
      if (!r.ok) throw { status: r.status };
      picUrl = name;   /* v17.3: storage path na lang — private bucket + signed URL sa recipient side */
      return picUrl;
    }).catch(function () { return null; });   /* kapag fail ang photo upload, padalin pa rin ang message na walang photo */
  }

  /* ---- send ---- */
  $('sSend').onclick = function () {
    var tx = $('sText').value.trim(), m = $('sMsg');
    if (!pick && $('sq').value.trim()) { var t = $('sq').value.trim().split(' - '); pick = [t[0], t[1] || 'Unknown artist', '', '']; renderPick(); }
    var bad = !tx ? 'Write a message first.' : tx.length > 5000 ? 'Your message is too long.' : !to || to.length > 40 ? 'This recipient link is invalid.' : !pick ? 'Pick a song to send with it.' : !String(pick[0] || '').trim() ? 'Pick a song to send with it.' : !String(pick[1] || '').trim() ? 'The selected song needs an artist.' : '';
    if (bad) { m.className = 'msg err'; m.textContent = bad; return; }
    stopAudio(); $('sSend').disabled = true; m.className = 'msg'; m.textContent = 'Sending...';
    ensureSession().then(function () { return Promise.all([uploadPic(), uploadVoice()]); }).then(function () {
      /* v17.2: sabihin sa sender kapag hindi na-upload ang photo o voice (hindi na tahimik na ia-drop) */
      var dropped = [];
      if (picData && !picUrl) dropped.push('photo');
      if (voiceBlob && !voiceUrl) dropped.push('voice message');
      if (dropped.length) { m.className = 'msg'; m.textContent = 'Heads up: the ' + dropped.join(' and ') + ' did not upload, so the message will be sent without it.'; }
      var call = function (withExtra) {
        /* Keep optional keys out of the JSON when they are empty. This avoids older PostgREST/RPC schemas treating explicit nulls as invalid input. */
        var a = { p_type: 'direct', p_to_name: to, p_to_key: to.toLowerCase(), p_body: tx, p_song: pick[0], p_artist: pick[1] };
        if (pick[2]) a.p_art = pick[2];
        if (pick[3]) a.p_preview = pick[3];
        if (withExtra) { a.p_open_style = openStyle; if (picUrl) a.p_image = picUrl; if (voiceUrl) a.p_voice_url = voiceUrl; }
        return rpc('send_message', a).catch(function (e) {
          /* lumang database (hindi pa na-run ang open-style-upgrade.sql): padalin ang simple na way */
          if (withExtra && e && (e.status === 404 || e.status === 300 || /PGRST202|function/i.test(String((e.text || '') + (e.msg || ''))))) return call(false);
          throw e;
        });
      };
      return call(true);
    }).then(function () {
      try { if (window.AnonPush && window.AnonPush.notifyDirect) window.AnonPush.notifyDirect(to, tx, pick[0], pick[1]); } catch (pe) {}
      var sent = lget(SENT, []); sent.unshift({ id: 'l' + Date.now(), to: to, key: to.toLowerCase(), type: 'direct', text: tx, song: pick[0], artist: pick[1], color: pick[2], prev: pick[3], t: Date.now() }); lset(SENT, sent.slice(0, 100));
      $('sDoneArt').innerHTML = /^https:\/\//.test(pick[2] || '') ? '<img alt="" src="' + esc(pick[2].replace('100x100', 300 + 'x' + 300)) + '">' : '';
      $('sDoneArt').hidden = !$('sDoneArt').innerHTML;
      $('sDoneTxt').textContent = pick[0] + ' is on its way to @' + to + '. They will never know it was you.';
      show('sDone');
    }).catch(function (e) { m.className = 'msg err'; m.textContent = why(e); })
      .then(function () { $('sSend').disabled = false; });
  };
  $('sAgain').onclick = function () {
    $('sText').value = ''; count(); $('sText').style.height = ''; pick = null; renderPick(); $('sMsg').textContent = ''; show('sForm');
  };

  /* ---- start ---- */
  if (!/^[A-Za-z0-9._]{3,20}$/.test(to)) { miss('This link is missing a name. Ask your friend to send it again.'); return; }
  if (!REMOTE) { miss('This page needs the online database. Add your Supabase keys in config.js.'); return; }
  /* count link view once per username per day on this device */
  try {
    var vk = 'anon-viewed-' + to.toLowerCase();
    var day = new Date().toISOString().slice(0, 10);
    if (lget(vk, '') !== day) {
      lset(vk, day);
      rpc('record_link_view', {
        p_username: to,
        p_viewer_key: deviceKey(),
        p_source: analyticsSource(),
        p_phone_brand: phoneBrand(),
        p_region_hint: regionHint()
      }).catch(function () {});
    }
  } catch (e) {}

  api('settings?select=key,value').catch(function () { return []; }).then(function (rows) {
    var st = {}; rows.forEach(function (x) { st[x.key] = x.value; });
    if (st.maintenance === 'true') { $('sMaintTxt').textContent = st.maintenance_note || 'We will be right back.'; show('sMaint'); return; }
    return rpc('username_exists', { p_username: to }).then(function (ok) {
      if (ok !== true) { miss('This link is not connected to anyone yet. Check the spelling, or ask your friend to open Anonymous first.'); return; }
      document.title = 'Send @' + to + ' an anonymous song';
      $('sAv').textContent = to.charAt(0).toUpperCase(); $('sName').textContent = '@' + to;
      $('sNote').textContent = 'Anonymous. @' + to + ' will never see who sent this. Abusive messages can be blocked and reported.';
      show('sForm'); top0();
      /* owner's photo + card design (public, optional: the page still works without it) */
      return rpc('public_profile', { p_username: to }).then(function (p) {
        if (!p || !p.username) return;
        ownerCard = p.card || null;
        if (p.avatar && /^data:image\/(jpeg|png|webp);base64,/.test(p.avatar)) {
          $('sAv').textContent = ''; $('sAv').style.background = 'url(' + p.avatar + ') center/cover';
        }
        if (p.page) { pageStyle = p.page; paint(); }   /* the design paints the WHOLE page, on every screen */
        top0();
      }).catch(function () {});
    });
  }).catch(function (e) { miss(why(e)); });
})();
