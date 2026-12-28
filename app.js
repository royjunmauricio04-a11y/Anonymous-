(function () {
  /* play / pause icons are drawn (not text characters) so they sit in the exact centre on every phone */
  var I_PLAY = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13L18 12z" fill="currentColor"/></svg>';
  var I_PAUSE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>';
  var I_OPEN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M17 7H9M17 7v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var I_X = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var I_SPIN = '<svg class="ico spin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

  'use strict';
  var C = window.APP_CONFIG || {};
  var REMOTE = !!(C.SUPABASE_URL && C.SUPABASE_KEY);
  var $ = function (i) { return document.getElementById(i); };
  var LS = 'anon-msgs', US = 'anon-user', SENT = 'anon-sent';
  var SECS = ['gate', 'maint', 'home', 'submit', 'browse', 'mybox', 'profile', 'history', 'settings', 'detail'];
  var cache = {}, cur = 'submit', pick = null, last = [], tmr, seen = {}, feedReady = false, recSeq = 0, trendCache = {}, recCategory = 'trending';
  var SEGMENTMODE = 'on';
  var SEGMENT_MAX = 300;
  var CAT = [
    ["Tingin", "Cup of Joe, Janine", "#3F6B55"],
    ["Sana", "I Belong to the Zoo", "#2C3E75"],
    ["Lucky", "Jason Mraz, Colbie Caillat", "#9C8F7A"],
    ["stranger", "Olivia Rodrigo", "#5B3A8C"],
    ["Binibini", "Zack Tabudlo", "#D4547A"],
    ["Perfect", "Ed Sheeran", "#D9A441"],
    ["Babylon", "Taylor Swift", "#1A1A2E"],
    ["Heather", "Conan Gray", "#6B4E71"],
    ["Die With A Smile", "Lady Gaga, Bruno Mars", "#C44569"],
    ["Multo", "Cup of Joe", "#2E5A4C"],
    ["Pagsamo", "Arthur Nery", "#4A6FA5"],
    ["Iris", "Goo Goo Dolls", "#3D5A80"],
    ["Kathang Isip", "Ben&Ben", "#C9822B"],
    ["Mundo", "IV Of Spades", "#B5452F"],
    ["Tadhana", "Up Dharma Down", "#3B5A6B"],
    ["Ere", "Juan Karlos", "#7A3E5C"],
    ["Raining in Manila", "Lola Amour", "#35506E"],
    ["Sining", "Dionela, Jay R", "#8A4B8C"],
    ["Pantropiko", "BINI", "#E5734B"],
    ["Mahika", "Adie, Janine Berdin", "#4C7A6A"],
    ["Someone You Loved", "Lewis Capaldi", "#4A4E69"],
    ["Dilaw", "Maki", "#D9A441"],
    ["Yellow", "Coldplay", "#D9B441"],
    ["Photograph", "Ed Sheeran", "#5E6B73"],
    ["All Too Well", "Taylor Swift", "#8C5A52"],
    ["cardigan", "Taylor Swift", "#52647A"],
    ["august", "Taylor Swift", "#C9826E"],
    ["Until I Found You", "Stephen Sanchez", "#806B57"],
    ["Golden Hour", "JVKE", "#E0A33A"],
    ["Until I Find You", "Stephen Sanchez", "#6B5B4D"],
    ["Dandelions", "Ruth B.", "#A47D9A"],
    ["The Night We Met", "Lord Huron", "#46566B"],
    ["Those Eyes", "New West", "#718A8C"],
    ["Daylight", "David Kushner", "#6C5367"],
    ["Here With Me", "d4vd", "#5C6678"],
    ["Atlantis", "Seafret", "#3E6475"],
    ["Snooze", "SZA", "#806E74"],
    ["Love Story", "Taylor Swift", "#B26B72"],
    ["A Thousand Years", "Christina Perri", "#7B657A"],
    ["Turning Page", "Sleeping At Last", "#75848C"],
    ["I Like Me Better", "Lauv", "#D28E83"],
    ["Dusk Till Dawn", "ZAYN, Sia", "#4D5368"],
    ["The Scientist", "Coldplay", "#6D7781"],
    ["Fix You", "Coldplay", "#778A91"],
    ["Sparks", "Coldplay", "#A18C79"],
    ["Ocean Eyes", "Billie Eilish", "#527B8C"],
    ["Lovely", "Billie Eilish, Khalid", "#667C86"],
    ["idontwannabeyouanymore", "Billie Eilish", "#606878"],
    ["traitor", "Olivia Rodrigo", "#735B67"],
    ["drivers license", "Olivia Rodrigo", "#8B7180"],
    ["vampire", "Olivia Rodrigo", "#7D4B5F"],
    ["Glimpse of Us", "Joji", "#6B6675"],
    ["Die For You", "The Weeknd", "#7C4F57"],
    ["Save Your Tears", "The Weeknd", "#A66A62"],
    ["I Wanna Be Yours", "Arctic Monkeys", "#5D5A51"],
    ["505", "Arctic Monkeys", "#514D5E"],
    ["Sweater Weather", "The Neighbourhood", "#536A70"],
    ["Best Part", "Daniel Caesar, H.E.R.", "#8B6A5C"],
    ["Japanese Denim", "Daniel Caesar", "#526978"],
    ["Get You", "Daniel Caesar, Kali Uchis", "#866C77"],
    ["Location Unknown", "HONNE", "#667B81"],
    ["La Vie En Rose", "Emily Watts", "#B47A88"],
    ["Ikaw At Ako", "Johnoy Danao", "#7D6658"],
    ["Dito Ka Lang", "Moira Dela Torre", "#735D75"],
    ["Tagpuan", "Moira Dela Torre", "#8A6873"],
    ["Paubaya", "Moira Dela Torre", "#8E6871"],
    ["Bulong", "December Avenue", "#53667B"],
    ["Kahit Maputi Na Ang Buhok Ko", "Rey Valera", "#A08466"],
    ["Kailangan Kita", "Regine Velasquez", "#80616D"],
    ["Araw-Araw", "Ben&Ben", "#72815F"],
    ["Leaves", "Ben&Ben", "#5F7663"],
    ["Maybe The Night", "Ben&Ben", "#4E6475"],
    ["Lunod", "Ben&Ben", "#536C78"],
    ["Ikot", "Over October", "#6D7D6B"],
    ["Sandali", "Over October", "#8B7568"],
    ["Pasilyo", "Sunkissed Lola", "#A97862"],
    ["Kagome", "Lo Ki", "#6D6477"],
    ["Saan?", "Maki", "#5C6A7D"],
    ["Babaero", "Maki", "#84606A"],
    ["Lihim", "Arthur Nery", "#625A76"],
    ["Higa", "Arthur Nery", "#68758A"],
    ["Pelikula", "Janine Teñoso, Arthur Nery", "#8B6B73"],
    ["Dahan", "December Avenue", "#596A71"],
    ["Kabilang Buhay", "Bandang Lapis", "#6F6B5C"],
    ["Muli", "Ace Banzuelo", "#69647C"],
    ["Raining in Manila", "Lola Amour", "#35506E"]
  ];
  var DISCOVERY = {
    trending: { label: 'Trending', term: '' },
    love: { label: 'Love songs', term: 'love songs' },
    opm: { label: 'OPM / Filipino', term: 'Filipino OPM' },
    chill: { label: 'Chill', term: 'chill music' },
    heartbreak: { label: 'Heartbreak', term: 'sad heartbreak songs' },
    throwback: { label: 'Throwback', term: '2000s hits' }
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s).trim().toLowerCase(); }
  function lget(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* v17.4: anonymous device key para sa server-side dedupe ng views/tickets (hindi linked sa account) */
  function deviceKey() { var k = 'anon-device-key', v = ''; try { v = localStorage.getItem(k) || ''; } catch (e) {} if (!v) { v = Math.random().toString(36).slice(2) + String(Date.now()); try { localStorage.setItem(k, v); } catch (e) {} } return v; }

  /* ---------- auth + data layer ---------- */
  var AUTH = 'anon-auth', currentUser = null, profile = null;
  var myLink = '';   /* the share link, kept in memory now that the link box is gone from Profile */

  function errInfo(e) { var c = ''; try { c = JSON.parse(e.text).code || ''; } catch (x) {} return e && e.status ? 'Error ' + e.status + (c ? ' ' + c : '') : 'No connection'; }
  function dbHint(e) {
    if (!e || !e.status) return 'Could not reach the server. Check your connection and try again.';
    var code = '', msg = ''; try { var j = JSON.parse(e.text); code = j.code || ''; msg = j.msg || j.message || ''; } catch (x) {}
    try { console.warn('[anonymous] request failed', e.status, code, msg); } catch (x2) {}
    if (e.status === 300 || code === 'PGRST203') return 'Posting has a problem on our side. Please try again later.';
    if (msg === 'blocked_content') return 'That message has a word that is not allowed here. Please change it and try again.';
    if (msg === 'blocked_sender') return 'This person is not accepting messages from you.';
    if (msg === 'rate_limited') return 'You are sending too fast. Please try again in a while.';
    if (code === 'PGRST202') return 'This feature is not ready yet. Please try again later.';
    if (code === '42501' || e.status === 401 || e.status === 403) return 'Please log in again to do that.';
    if (code === '23505') return 'That username or account is already in use.';
    if (msg && /username/i.test(msg)) return msg;
    if (msg && /recipient/i.test(msg)) return 'That personal link is not connected to an account.';
    if (code === 'PGRST205' || code === '42P01' || e.status === 404) return 'Something is not set up on our side yet. Please try again later.';
    if (e.status >= 500) return 'The server is busy right now. Please try again in a moment.';
    return 'Something went wrong (' + e.status + '). Please try again.';
  }

  function sessionGet() { try { return JSON.parse(localStorage.getItem(AUTH)) || JSON.parse(sessionStorage.getItem(AUTH)) || null; } catch (e) { return null; } }
  function sessionSet(v) { try { if (v) localStorage.setItem(AUTH, JSON.stringify(v)); else { localStorage.removeItem(AUTH); sessionStorage.removeItem(AUTH); } } catch (e) {} }
  function storeSess(d) {
    var old = sessionGet() || {};
    sessionSet({ access_token: d.access_token, refresh_token: d.refresh_token, user: d.user || old.user, exp: Math.floor(Date.now() / 1000) + (d.expires_in || 3600) });
  }
  /* keep the login alive: refresh the access token shortly before it expires (or when the server refuses it) */
  var freshP = null, lostBusy = false;
  function sessionLost() {            /* the saved login can never work again: say so once and go to the login screen */
    if (lostBusy) return; lostBusy = true;
    setTimeout(function () { try { profile = null; currentUser = null; syncLoveBetaVisibility(); toast('Your session ended. Public browsing still works. Open your Inbox to sign in again.', true); tab(cur); } catch (e) {} lostBusy = false; }, 60);
  }
  function refreshSession(force) {
    var s = sessionGet();
    if (!s || !s.refresh_token) return Promise.resolve(false);
    if (!force && s.exp && s.exp - 60 > Date.now() / 1000) return Promise.resolve(true);
    if (freshP) return freshP;
    freshP = fetch(C.SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) })
      .then(function (r) { return r.ok ? r.json() : Promise.reject({ status: r.status }); }).then(function (d) { storeSess(d); return true; })
      .catch(function (e) { if (e && (e.status === 400 || e.status === 401 || e.status === 403)) { sessionSet(null); sessionLost(); } return false; })   /* a weak signal must never sign you out */
      .then(function (ok) { freshP = null; return ok; });
    return freshP;
  }
  function fresh() { return refreshSession(false).then(function () {}); }
  /* transient network trouble (weak signal, server busy): a short, polite auto-retry for safe GET requests */
  function withRetry(make, tries) {
    return make().catch(function (e) {
      tries = tries || 0;
      var net = !e || !e.status;
      var busy = e && (e.status === 429 || e.status >= 500);
      if (tries < 2 && (net || busy)) {
        return new Promise(function (res) { setTimeout(res, 700 * (tries + 1) * (tries + 1)); }).then(function () { return withRetry(make, tries + 1); });
      }
      throw e;
    });
  }
  function api(path, opt) {
    var m = String((opt && opt.method) || 'GET').toUpperCase();
    var go = function () { return fresh().then(function () { return api0(path, opt); }); };
    return m === 'GET' ? withRetry(go) : go();
  }
  function rpc(name, args) { return api('rpc/' + name, { method: 'POST', body: JSON.stringify(args) }); }
  /* v17.1: private media (voice sa msg-voice) — hinihingi ang short-lived signed URL.
     Ang storage RLS ay nagbibigay lang nito sa recipient at sender ng message. */
  function getMediaUrl(bucket, path) {
    if (/^https:\/\//.test(path)) return Promise.resolve(path);
    var s = sessionGet(), hd = { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' };
    if (s && s.access_token) hd.Authorization = 'Bearer ' + s.access_token;
    else if (/^eyJ/.test(C.SUPABASE_KEY)) hd.Authorization = 'Bearer ' + C.SUPABASE_KEY;
    return fetch(C.SUPABASE_URL + '/storage/v1/object/sign/' + encodeURIComponent(bucket) + '/' + String(path).split('/').map(function (x) { return encodeURIComponent(x); }).join('/'), { method: 'POST', headers: hd, body: JSON.stringify({ expiresIn: 3600 }) })
      .then(function (r) { if (!r.ok) throw { status: r.status }; return r.json(); })
      .then(function (d) { if (!d || !d.signedURL) throw 0; return C.SUPABASE_URL + '/storage/v1' + d.signedURL; });
  }
  function dataURLtoBlob(data) {
    var p = data.split(','), mime = (/^data:([^;]+)/.exec(p[0]) || [])[1] || 'image/jpeg', raw = atob(p[1]), n = raw.length, bytes = new Uint8Array(n);
    while (n--) bytes[n] = raw.charCodeAt(n);
    return new Blob([bytes], { type: mime });
  }
  function uploadPublicCardPhoto(data) {
    var s = sessionGet();
    if (!REMOTE || !s || !s.user || !s.user.id) return Promise.reject({ msg: 'Please log in again before attaching a photo.' });
    return fresh().then(function () {
      s = sessionGet();
      if (!s || !s.user || !s.user.id || !s.access_token) throw { msg: 'Please log in again before attaching a photo.' };
      var name = 'posts/' + s.user.id + '/' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10) + '.jpg';
      return fetch(C.SUPABASE_URL + '/storage/v1/object/public-card-pics/' + name.split('/').map(encodeURIComponent).join('/'), {
        method: 'POST',
        headers: { apikey: C.SUPABASE_KEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' },
        body: dataURLtoBlob(data)
      }).then(function (r) { if (!r.ok) throw { status: r.status, msg: 'The photo could not be uploaded. Please try another photo or retry.' }; return name; });
    });
  }
  function hydrateMedia(root) {
    if (!root || !root.querySelectorAll) return;
    [].forEach.call(root.querySelectorAll('img[data-mediapath][data-mediabucket]'), function (im) {
      if (im.dataset.loading === '1' || im.hasAttribute('src')) return;
      im.dataset.loading = '1';
      getMediaUrl(im.dataset.mediabucket, im.dataset.mediapath).then(function (url) {
        im.src = url; im.style.display = ''; delete im.dataset.loading;
      }).catch(function () { im.style.display = 'none'; delete im.dataset.loading; });
    });
  }
  /* Public things (Browse, search, link page, counts) must load even when the saved login is refused or stale.
     Private things (Inbox) never fall back, so you can never be shown "no messages" by mistake. */
  var GUEST_RPC = { reaction_counts: 1, get_cards: 1, public_cards: 1, username_exists: 1, donation_links: 1, list_public_post_comments: 1 };
  function api0(path, opt, retried) {
    opt = opt || {};
    var hd = { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' };
    var sess = sessionGet(), usedToken = false;
    if (sess && sess.access_token && !opt.__guest) { hd.Authorization = 'Bearer ' + sess.access_token; usedToken = true; }
    else if (/^eyJ/.test(C.SUPABASE_KEY)) hd.Authorization = 'Bearer ' + C.SUPABASE_KEY;
    var o = Object.assign({}, opt, { headers: Object.assign(hd, opt.headers) }); delete o.__guest;
    return fetch(C.SUPABASE_URL + '/rest/v1/' + path, o).then(function (r) {
      if (r.ok) return r.json().catch(function () { return null; });
      return r.text().then(function (t) {
        var err = { status: r.status, text: t }, code = ''; try { code = JSON.parse(t).code || ''; } catch (x) {}
        var m = String(opt.method || 'GET').toUpperCase(), rn = (path.match(/^rpc\/([a-z_]+)/) || [])[1];
        var guestOk = (m === 'GET' && (/delivery_type=eq\.public/.test(path) || /^settings\?/.test(path))) || (rn && GUEST_RPC[rn]);
        var asGuest = function () { return api0(path, Object.assign({}, opt, { __guest: true }), true); };
        if (usedToken && !retried && r.status === 401) {          /* login refused: refresh it, then try again */
          return refreshSession(true).then(function (ok) { if (ok) return api0(path, opt, true); if (guestOk) return asGuest(); throw err; });
        }
        if (usedToken && !retried && guestOk && (r.status === 403 || code === '42501')) return asGuest();   /* this account is not allowed, the public is */
        throw err;
      });
    });
  }

  function authApi(path, opt) {
    opt = opt || {};
    var hd = { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' };
    var sess = sessionGet();
    if (sess && sess.access_token) hd.Authorization = 'Bearer ' + sess.access_token;
    opt.headers = Object.assign(hd, opt.headers);
    return fetch(C.SUPABASE_URL + '/auth/v1/' + path, opt).then(function (r) {
      return r.text().then(function (t) {
        var data = {}; try { data = t ? JSON.parse(t) : {}; } catch (e) {}
        if (!r.ok) throw { status: r.status, text: t, data: data };
        return data;
      });
    });
  }

  /* CARDMODE: 'id' = posts point to a shared design (messages.card_id), 'inline' = old database that stored the whole design on each post, 'none' = no design columns at all */
  var CARDMODE = 'id', NOUSECARD = false, NOCARDPRESET = false, cardStore = {}, cardBusy = {};
  var STYLEMODE = 'on';
  var VOICEMODE = 'on';
  var FROMNAMEMODE = 'on';
  function fromRow(r) {
    return { id: r.id, to: r.to_name, key: r.to_key, type: r.delivery_type || 'direct', text: r.body, song: r.song, artist: r.artist, fromName: r.from_name || '', color: r.art || '', prev: r.preview || '', songStart: Number.isFinite(Number(r.song_start)) ? Number(r.song_start) : null, songEnd: Number.isFinite(Number(r.song_end)) ? Number(r.song_end) : null, bot: !!r.is_bot, card: r.card || null, cardId: r.card_id || null, parent: r.parent_id || null, open_style: r.open_style || '', image: r.image_url || '', voice: r.voice_url || '', opened: r.opened_at || '', t: Date.parse(r.created_at) || 0, ts: r.created_at || '' };
  }
  function matchQ(m, q, field) {
    q = String(q || '').toLowerCase(); if (!q) return true;
    if (field === 'id') return String(m.id || '').toLowerCase() === q;
    if (field === 'name') return String(m.to).toLowerCase().indexOf(q) > -1;
    return (String(m.to) + ' ' + m.text + ' ' + m.song + ' ' + m.artist).toLowerCase().indexOf(q) > -1;
  }
  function fetchMsgs(key, before, search, searchField) {
    key = key ? String(key).trim().toLowerCase() : '';
    if (!REMOTE) {
      return Promise.resolve(lget(LS, []).filter(function (m) { return key ? (m.type !== 'public' && String(m.key).toLowerCase() === key) : m.type === 'public'; }).filter(function (m) { return matchQ(m, search, searchField); }));
    }
    var q = 'messages?select=id,to_name,to_key,delivery_type,body,song,artist,art,preview' + (SEGMENTMODE === 'on' ? ',song_start,song_end' : '') + ',is_bot,parent_id,created_at' + (FROMNAMEMODE === 'on' ? ',from_name' : '') + (CARDMODE === 'id' ? ',card_id' : CARDMODE === 'inline' ? ',card' : '') + (STYLEMODE === 'on' ? ',open_style,image_url' : '') + (VOICEMODE === 'on' ? ',voice_url,opened_at' : '') + '&order=created_at.desc&limit=' + (key ? 100 : 50);
    /* Inbox: the database only ever returns direct messages addressed to the signed-in account */
    q += key ? '&delivery_type=eq.direct' : '&delivery_type=eq.public';
    if (before) q += '&created_at=lt.' + encodeURIComponent(before);
    var sq = search ? String(search).replace(/[(),*%\\"]/g, ' ').replace(/\s+/g, ' ').trim() : '';
    if (sq) {
      var pat = '*' + sq + '*';
      if (searchField === 'id') q += '&id=eq.' + encodeURIComponent(String(search).trim());
      else q += searchField === 'name' ? '&to_name=ilike.' + encodeURIComponent(pat) : '&or=' + encodeURIComponent('(to_name.ilike.' + pat + ',body.ilike.' + pat + ',song.ilike.' + pat + ',artist.ilike.' + pat + ')');
    }
    return api(q).then(function (rows) { return rows.map(fromRow); }).catch(function (e) {
      var t = String((e && e.text) || '');
      if (CARDMODE === 'id' && /card_id/.test(t)) { CARDMODE = 'inline'; try { console.warn('[anonymous] messages.card_id is missing: run card-share-upgrade.sql'); } catch (x) {} return fetchMsgs(key, before, search, searchField); }
      if (CARDMODE === 'inline' && /card/.test(t) && /column|42703|PGRST204/.test(t)) { CARDMODE = 'none'; try { console.warn('[anonymous] messages.card is missing: run profile-upgrade.sql'); } catch (x) {} return fetchMsgs(key, before, search, searchField); }
      if (STYLEMODE === 'on' && /open_style|image_url/.test(t)) { STYLEMODE = 'off'; try { console.warn('[anonymous] messages.open_style is missing: run open-style-upgrade.sql'); } catch (x) {} return fetchMsgs(key, before, search, searchField); }
      if (VOICEMODE === 'on' && /voice_url|opened_at/.test(t)) { VOICEMODE = 'off'; try { console.warn('[anonymous] messages.voice_url is missing: run deep-features.sql'); } catch (x) {} return fetchMsgs(key, before, search, searchField); }
      if (SEGMENTMODE === 'on' && /song_start|song_end/.test(t)) { SEGMENTMODE = 'off'; try { console.warn('[anonymous] messages song segment columns are missing: run sql/song-segment-upgrade.sql'); } catch (x) {} return fetchMsgs(key, before, search, searchField); }
      if (FROMNAMEMODE === 'on' && /from_name/.test(t)) { FROMNAMEMODE = 'off'; try { console.warn('[anonymous] messages.from_name is missing: run from-name-upgrade.sql'); } catch (x) {} return fetchMsgs(key, before, search, searchField); }
      throw e;
    });
  }
  function saveMsg(m) {
    if (!REMOTE) { var a = lget(LS, []); a.unshift(m); lset(LS, a); return Promise.resolve(m); }
    var payload = {
      p_type: m.type,
      p_to_name: m.to,
      p_to_key: m.key,
      p_body: m.text,
      p_song: m.song,
      p_artist: m.artist,
      p_art: m.color,
      p_preview: m.prev
    };
    if (m.songStart != null && m.songEnd != null) { payload.p_song_start = m.songStart; payload.p_song_end = m.songEnd; }
    if (m.image) payload.p_image = m.image;
    if (FROMNAMEMODE === 'on') payload.p_from_name = m.type === 'public' ? (m.fromName || null) : null;
    if (m.cardPreset && !NOCARDPRESET) payload.p_card_preset = m.cardPreset;
    /* always send p_parent_id: only the 9-argument send_message can match, so PostgREST never answers HTTP 300 */
    payload.p_parent_id = m.parent || null;
    var requestedPreset = m.cardPreset || null;
    var requestedSegment = m.songStart != null && m.songEnd != null;
    var NOSEGMENTRPC = false;
    var useCard = typeof m.useCard === 'boolean' ? m.useCard : lget('anon-card-send', true) !== false;
    var call = function () {
      var p = Object.assign({}, payload);
      if (!NOUSECARD) p.p_use_card = useCard;
      if (!NOCARDPRESET && m.cardPreset) p.p_card_preset = m.cardPreset;
      if (NOSEGMENTRPC) { delete p.p_song_start; delete p.p_song_end; }
      return rpc('send_message', p).catch(function (e) {
        if (requestedSegment && !NOSEGMENTRPC && e && (e.status === 300 || e.status === 404 || /PGRST20[23]|function|song_start|song_end/i.test(String((e.text || '') + (e.msg || '') + (e.message || ''))))) { NOSEGMENTRPC = true; delete payload.p_song_start; delete payload.p_song_end; return call(); }
        if (m.fromName && FROMNAMEMODE === 'on' && e && (e.status === 404 || e.status === 300 || /PGRST20|function|from_name/i.test(String((e.text || '') + (e.msg || '') + (e.message || ''))))) { FROMNAMEMODE = 'off'; delete payload.p_from_name; return call(); }
        if (!NOCARDPRESET && m.cardPreset && e && (e.status === 404 || e.status === 300 || /PGRST202|function/i.test(String((e.text || '') + (e.msg || ''))))) {
          NOCARDPRESET = true; m.cardPreset = null; delete payload.p_card_preset; return call();
        }
        /* old database (no p_use_card yet): send the old way once */
        if (!NOUSECARD && e && (e.status === 404 || e.status === 300 || /PGRST20|function/i.test(String(e.msg || e.message || e.code || '')))) { NOUSECARD = true; return call(); }
        throw e;
      });
    };
    return call().then(function (id) {
      if (NOUSECARD && useCard && profile && profile.card) setTimeout(function () { toast('Posted, but your card design could not be attached. Ask the site owner to run profile-upgrade.sql.', true); }, 1400);
      /* server returns the real UUID — keep it so reactions work later */
      if (id && (typeof id === 'string' || typeof id === 'number')) m.id = String(id).replace(/^"|"$/g, '');
      if (NOSEGMENTRPC && requestedSegment) setTimeout(function () { toast('Sent, but this database does not support song segments yet.', true); }, 1400);
      if (NOCARDPRESET && requestedPreset) setTimeout(function () { toast('The selected post style needs the latest database update. Your post was still sent.', true); }, 1400);
      return m;
    });
  }

  function authSignUp(email, password) {
    return authApi('signup', { method: 'POST', body: JSON.stringify({ email: email, password: password }) });
  }
  function authSignIn(email, password) {
    return authApi('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: email, password: password }) });
  }
  function authSignUpAnon() {
    return authApi('signup', { method: 'POST', body: JSON.stringify({ data: {} }) }).then(function (d) {
      if (!d.access_token) throw { msg: 'Guest sessions are not available right now. Please try again later.' };
      return d;
    });
  }
  var guestSessionP = null;
  function ensureGuestSession() {
    if (!REMOTE) return Promise.resolve(null);
    var saved = sessionGet();
    if (saved && saved.access_token) return Promise.resolve(saved);
    if (guestSessionP) return guestSessionP;
    guestSessionP = authSignUpAnon().then(function (d) {
      storeSess(d); currentUser = d.user || null; return d;
    }).then(function (d) {
      guestSessionP = null; return d;
    }, function (e) {
      guestSessionP = null; throw e;
    });
    return guestSessionP;
  }
  function isAnonymousAuthUser(u) {
    return !!(u && (u.is_anonymous === true || (u.app_metadata && u.app_metadata.provider === 'anonymous')));
  }
  function authUser() { return authApi('user', { method: 'GET' }); }
  function authSignOut() {
    var p = sessionGet();
    sessionSet(null); currentUser = null; profile = null;
    syncLoveBetaVisibility();
    if (p && p.access_token) return authApi('logout', { method: 'POST' }).catch(function () {});
    return Promise.resolve();
  }

  function loadProfile() {
    if (!REMOTE || !sessionGet()) return Promise.resolve(null);
    return rpc('my_profile', {}).then(function (p) {
      profile = p && p.username ? p : null;
      if (profile && profile.username) lset(US, profile.username);
      return profile;
    });
  }

  /* ---------- Animated Messages System ---------- */
  var userAnimations = null, animBusy = false, activeAnimation = null;

  // Animation templates
  var ANIMATION_TEMPLATES = [
    { id: 'fade', name: 'Fade In', description: 'Gently fades in', type: 'fade', color: '#9C8F7A', isPremium: false, icon: '🌫️' },
    { id: 'slide', name: 'Slide Up', description: 'Slides up from bottom', type: 'slide', color: '#228B22', isPremium: false, icon: '⬆️' },
    { id: 'bounce', name: 'Bounce', description: 'Bounces into view', type: 'bounce', color: '#4169E1', isPremium: false, icon: '🎯' },
    { id: 'heart', name: 'Floating Hearts', description: 'Hearts float up', type: 'heart', color: '#FF6B6B', isPremium: false, icon: '❤️' },
    { id: 'confetti', name: 'Confetti', description: 'Colorful confetti', type: 'confetti', color: '#FFD700', isPremium: false, icon: '🎉' },
    { id: 'sparkle', name: 'Sparkle', description: 'Sparkles shimmer', type: 'sparkle', color: '#FF69B4', isPremium: false, icon: '✨' },
    { id: 'typewriter', name: 'Typewriter', description: 'Types out message', type: 'typewriter', color: '#E5334B', isPremium: false, icon: '⌨️' },
    { id: 'love_letter', name: 'Love Letter', description: 'Beautiful love letter', type: 'love_letter', color: '#8B0000', isPremium: false, icon: '💌' },
    { id: 'petals', name: 'Rose Petals', description: 'Petals fall around', type: 'petals', color: '#FF1493', isPremium: true, icon: '🌹' },
    { id: 'fireworks', name: 'Fireworks', description: 'Fireworks display', type: 'fireworks', color: '#FF4500', isPremium: true, icon: '🎆' },
    { id: 'golden', name: 'Golden Letter', description: 'Gold foil effect', type: 'golden', color: '#FFD700', isPremium: true, icon: '🏆' },
    { id: 'scroll', name: 'Vintage Scroll', description: 'Unfurls like scroll', type: 'scroll', color: '#8B4513', isPremium: true, icon: '📜' }
  ];

  // Load user's animations
  function loadAnimations() {
    if (!REMOTE || !sessionGet() || !profile || animBusy) return Promise.resolve(null);

    animBusy = true;
    var s = sessionGet();
    if (!s || !s.user || !s.user.id) { animBusy = false; return Promise.resolve(null); }

    return rpc('get_user_animations', { p_user_id: s.user.id })
      .then(function (data) {
        userAnimations = data;
        updateAnimationsDisplay();
        return userAnimations;
      })
      .catch(function (e) {
        try { console.warn('[anonymous] animations not initialized:', e); } catch (x) {}
        return null;
      })
      .then(function () { animBusy = false; });
  }

  // Initialize animations for user
  function initAnimations() {
    if (!REMOTE || !sessionGet() || !profile) return Promise.resolve();

    var s = sessionGet();
    if (!s || !s.user || !s.user.id) return Promise.resolve();

    // For demo mode, just load animations without RPC
    if (!REMOTE) {
      userAnimations = {
        templates: ANIMATION_TEMPLATES.map(function (t) {
          return {
            id: t.id,
            name: t.name,
            description: t.description,
            animation_type: t.type,
            color_scheme: t.color,
            is_premium: t.isPremium,
            is_unlocked: !t.isPremium, // All non-premium unlocked in demo
            is_active: false
          };
        }),
        active_template: null
      };
      updateAnimationsDisplay();
      return Promise.resolve();
    }

    return rpc('init_animated_templates', {})
      .then(function () { return loadAnimations(); })
      .catch(function () { return loadAnimations(); });
  }

  // Activate an animation template
  function activateAnimation(templateId, isActive) {
    if (!REMOTE || !sessionGet() || !profile || animBusy) {
      // Demo mode - just update locally
      if (!REMOTE) {
        if (userAnimations && userAnimations.templates) {
          userAnimations.templates.forEach(function (t) {
            if (t.id === templateId) {
              t.is_active = isActive;
            } else if (isActive) {
              t.is_active = false;
            }
          });
        }
        activeAnimation = isActive ? templateId : null;
        updateAnimationsDisplay();
      }
      return Promise.resolve();
    }

    animBusy = true;
    var s = sessionGet();
    if (!s || !s.user || !s.user.id) { animBusy = false; return Promise.resolve(); }

    return rpc('activate_animation_template', {
      p_user_id: s.user.id,
      p_template_id: templateId,
      p_is_active: isActive
    })
      .then(function () {
        if (userAnimations && userAnimations.templates) {
          userAnimations.templates.forEach(function (t) {
            if (t.id === templateId) {
              t.is_active = isActive;
            } else if (isActive) {
              t.is_active = false;
            }
          });
        }
        activeAnimation = isActive ? templateId : null;
        updateAnimationsDisplay();
        return true;
      })
      .catch(function () { return false; })
      .then(function () { animBusy = false; });
  }

  // Update animations display
  function updateAnimationsDisplay() {
    var gridEl = $('animTemplatesGrid');
    var countEl = $('animUnlockedCount');

    if (!gridEl) return;

    if (!userAnimations) {
      userAnimations = { templates: [], active_template: null };
    }

    var templates = userAnimations.templates || [];
    var html = '';
    var unlockedCount = 0;

    ANIMATION_TEMPLATES.forEach(function (template) {
      var userTemplate = templates.find(function (t) { return t.id === template.id; });
      var isUnlocked = userTemplate ? userTemplate.is_unlocked : !template.isPremium;
      var isActive = userTemplate && userTemplate.is_active;
      var isPremium = template.isPremium;

      if (isUnlocked) unlockedCount++;

      var lockedClass = isUnlocked ? '' : 'locked';
      var selectedClass = isActive ? 'selected' : '';
      var premiumBadge = isPremium ? '<span class="anim-premium-badge">★</span>' : '';
      var lockIcon = isUnlocked ? '' : '<span class="anim-lock-icon">🔒</span>';

      html += '<div class="anim-template ' + lockedClass + ' ' + selectedClass + ' ' + template.id + '-template" ';
      html += 'data-template="' + template.id + '" data-unlocked="' + isUnlocked + '" data-premium="' + isPremium + '" title="' + esc(template.description) + '">';
      html += '<div class="anim-icon">' + template.icon + '</div>';
      html += '<div class="anim-name">' + esc(template.name) + '</div>';
      html += premiumBadge + lockIcon + '</div>';
    });

    gridEl.innerHTML = html;

    if (countEl) {
      countEl.textContent = unlockedCount;
    }

    // Add click handlers
    gridEl.querySelectorAll('.anim-template').forEach(function (el) {
      el.addEventListener('click', function () {
        var templateId = this.dataset.template;
        var isUnlocked = this.dataset.unlocked === 'true';
        var isPremium = this.dataset.premium === 'true';

        if (!isUnlocked) {
          if (isPremium) {
            toast('Premium animation! Unlock with premium subscription.', true);
          } else {
            toast('Complete achievements to unlock this animation!', true);
          }
          return;
        }

        // Toggle activation
        var isActive = this.classList.contains('selected');
        activateAnimation(templateId, !isActive);
      });
    });
  }

  // Get active animation for current user
  function getActiveAnimation() {
    if (!userAnimations || !userAnimations.active_template) return null;
    return userAnimations.active_template.animation_type || activeAnimation;
  }

  /* Love Letter templates are managed inside love-create.html. */
  function getActiveLoveLetter() { return null; }

  function claim(u, pin) {
    u = u.trim();
    if (!/^[A-Za-z0-9._]{3,15}$/.test(u)) return Promise.reject({ msg: 'Use 3 to 15 letters, numbers, dot or underscore. We add the number for you.' });
    if (!REMOTE) { lset(US, u); profile = { username: u }; return Promise.resolve(); }
    return rpc('claim_username', { p_username: u, p_pin: pin || null }).then(function (p) {
      profile = { username: (p && p.username) || u, has_pin: !!pin };
      lset(US, u);
    }).catch(function (e) {
      var msg = '';
      try { msg = JSON.parse(e.text).message || ''; } catch (x) {}
      if (msg === 'username_taken') msg = 'That username is taken. Pick another one, or use the Log in tab if it is yours.';
      else if (msg === 'pin_required') msg = 'Create a PIN with 4 to 20 characters.';
      else if (msg === 'already_has_username') msg = 'This device already has a username. Sign out first.';
      else if (msg === 'invalid_username') msg = 'Use 3 to 15 letters, numbers, dot or underscore. We add the number for you.';
      else if (msg === 'name_busy') msg = 'That name is very popular right now. Try a slightly different one.';
      throw { msg: msg || dbHint(e), taken: true };
    });
  }

  /* ---------- small helpers: time ago, loading skeletons ---------- */
  function ago(t) {
    var s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    if (s < 604800) return Math.floor(s / 86400) + 'd ago';
    try { return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); } catch (e) { return ''; }
  }
  function postTimeMarkup(m) {
    if (!m || !m.t || m.ex) return '';
    try {
      var d = new Date(m.t);
      if (isNaN(d.getTime())) return '';
      var stamp = d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
      return '<time class="when" datetime="' + esc(m.ts || d.toISOString()) + '">' + esc(stamp) + '</time>';
    } catch (e) { return ''; }
  }
  function skel(n) { var h = ''; for (var i = 0; i < n; i++) h += '<div class="skel-card" aria-hidden="true"></div>'; return '<div role="status" aria-label="Loading">' + h + '</div>'; }

  /* a thin bar under the top bar: used for the announcement and for "you are offline" */
  function topBar(id, cls) {
    var el = $(id);
    if (!el) {
      el = document.createElement('div'); el.id = id; el.className = cls; el.setAttribute('role', 'status'); el.hidden = true;
      var tb = document.querySelector('.topbar');
      if (tb && tb.parentNode) tb.parentNode.insertBefore(el, tb.nextSibling); else document.body.insertBefore(el, document.body.firstChild);
    }
    return el;
  }
  function netBar() {
    var off = navigator.onLine === false, el = topBar('netbar', 'netbar');
    el.textContent = 'You are offline. Showing what was loaded earlier.'; el.hidden = !off;
  }
  window.addEventListener('offline', netBar);
  window.addEventListener('online', function () { netBar(); try { if (cur === 'browse') loadFeed(); checkInbox(false); } catch (e) {} });
  netBar();

  /* hide the floating help button while typing, so it never covers the keyboard or the Send button */
  function isField(el) { return !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName); }
  document.addEventListener('focusin', function (e) { if (isField(e.target)) document.body.classList.add('kb-open'); });
  document.addEventListener('focusout', function () {
    setTimeout(function () { if (!isField(document.activeElement)) document.body.classList.remove('kb-open'); }, 80);
  });

  /* ---------- interface language: UI only; never touch user-created content ---------- */
  var UI_LANG = 'anon-ui-language';
  var UI_TEXT = { en: { all:'All', unread:'Unread', replied:'Replied', archive:'Archive selected view', searchGuide:'Search a nickname to find public posts. Posts stay hidden until you search.', language:'Interface language' }, fil: { all:'Lahat', unread:'Hindi pa nababasa', replied:'May reply', archive:'I-archive ang view', searchGuide:'Maghanap ng nickname para makita ang public posts. Nakatago ang posts hanggang mag-search ka.', language:'Wika ng interface' } };
  function applyLanguage(lang) {
    lang = lang === 'fil' ? 'fil' : 'en'; lset(UI_LANG, lang); document.documentElement.lang = lang === 'fil' ? 'fil' : 'en';
    var t = UI_TEXT[lang];
    var fs = $('inboxFilters'); if (fs) [].forEach.call(fs.querySelectorAll('button[data-filter]'), function (b) { b.textContent = t[b.dataset.filter]; });
    if ($('archiveInbox')) $('archiveInbox').textContent = t.archive;
    if ($('browseGuide')) $('browseGuide').textContent = t.searchGuide;
  }
  function detectedLanguage() { var n = (navigator.language || '').toLowerCase(); return n.indexOf('fil') === 0 || n.indexOf('tl') === 0 ? 'fil' : 'en'; }
  applyLanguage(lget(UI_LANG, detectedLanguage()));

  /* ---------- writing helpers: draft, counter, starters, surprise, daily prompt ---------- */
  var TEXT_PH = 'Write it here. Your name stays hidden.', DRAFT = 'anon-draft', draftT, lastSent = null;
  function clearDraft() { clearTimeout(draftT); try { localStorage.removeItem(DRAFT); } catch (e) {} }
  function saveDraft() {
    clearTimeout(draftT);
    draftT = setTimeout(function () {
      if (/(?:^#|&)to=/.test(location.hash)) return;
      var d = { to: $('to').value, text: $('text').value, t: Date.now() };
      if (!d.to.trim() && !d.text.trim()) { clearDraft(); return; }
      lset(DRAFT, d);
    }, 400);
  }
  function restoreDraft() {
    if (/(?:^#|&)to=/.test(location.hash)) return;
    var d = lget(DRAFT, null);
    if (!d || !d.t || Date.now() - d.t > 3 * 86400000) return;
    if (!$('to').value && !$('text').value) { $('to').value = d.to || ''; $('text').value = d.text || ''; var n = $('privacyNote'); if (n) { n.hidden = false; n.textContent = 'Recovered your unfinished draft from this device. Nothing was sent.'; } }
  }
  function updCount() {
    var c = $('count'); if (!c) return;
    var n = $('text').value.length;
    c.textContent = n > 200 ? n + ' / 5000' : ''; c.className = 'count' + (n > 4500 ? ' warn' : '');
  }
  $('text').addEventListener('input', function () { updCount(); saveDraft(); $('sentActions').hidden = true; });
  $('to').addEventListener('input', function () { saveDraft(); $('sentActions').hidden = true; });

  var STARTERS = [['Sorry', 'Sorry for '], ['Thank you', 'Thank you for '], ['I miss you', 'I miss '], ['Pasensya na', 'Pasensya na sa '], ['Salamat', 'Salamat sa '], ['Crush kita', 'Crush kita kasi '], ['I forgive you', 'I forgive you for ']];
  $('promptChips').innerHTML = STARTERS.map(function (x, i) { return '<button type="button" data-i="' + i + '">' + esc(x[0]) + '</button>'; }).join('');
  $('promptChips').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var st = STARTERS[+b.dataset.i][1], t = $('text'), v = t.value;
    t.value = v.trim() ? v.replace(/\s*$/, ' ') + st : st;
    t.focus(); try { t.setSelectionRange(t.value.length, t.value.length); } catch (x) {}
    updCount(); saveDraft();
  };
  $('surprise').onclick = function () {
    var pool = CAT.filter(function (x) { return !pick || x[0] !== pick[0]; }), x = pool[Math.floor(Math.random() * pool.length)];
    pick = initPick(x[0], x[1], x[2], ''); $('res').hidden = true; $('q').value = ''; $('q').hidden = true; renderPicked();
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
  };

  var PROMPTS = [
    'Who deserves a “sorry” you never said?', 'Sino ang hindi mo nasabihan ng salamat?', 'What song reminds you of someone you lost touch with?',
    'Sino ang namimiss mo ngayon?', 'Write to the version of you from five years ago.', 'What do you wish you said at the last goodbye?',
    'Who made your hard days lighter?', 'Sino ang crush mong hindi mo kayang aminin?', 'What would you tell your first love today?',
    'Who do you forgive, even if they never asked?', 'Anong kantang hindi mo na kayang pakinggan ngayon, at bakit?', 'Who believed in you before you believed in yourself?',
    'What do you want a friend to know but cannot say out loud?', 'Sino ang gusto mong batiin kahit hindi na kayo okay?', 'Tell someone why you are proud of them.',
    'What do you miss most about home?', 'Sino ang nagparamdam sa’yo na sapat ka?', 'Write to someone who is having a hard time right now.',
    'What would you say to someone you ghosted?', 'Who in your family never heard you say “I love you”?', 'What song would you dedicate to a stranger?',
    'Sino ang gusto mong balikan, kahit sandali lang?', 'Thank someone who stayed.', 'What would you apologize for, if you were braver?',
    'Who taught you something you never thanked them for?', 'What do you hope for someone you love?', 'Sino ang iniisip mo kapag tumutugtog ang paborito mong kanta?',
    'Who needs to hear “it is not your fault”?', 'Sino ang naging bahay mo noong wala kang matakbuhan?', 'What is the kindest thing someone did that they never knew about?'
  ], promptShift = 0;
  function paintPrompt() {
    var d = new Date(), day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    $('dailyQ').textContent = PROMPTS[(day + promptShift) % PROMPTS.length];
  }
  $('dailyShuffle').onclick = function () { promptShift++; paintPrompt(); };
  $('dailyGo').onclick = function () {
    var q = $('dailyQ').textContent;
    tab('submit'); $('text').placeholder = q;
    setTimeout(function () { if (!$('submit').hidden) $('to').focus(); }, 60);
  };
  paintPrompt();

  /* ---------- share a note as a picture (for stories and chats) ---------- */
  function hashColor(str) {
    var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return ['#E5334B', '#5B3A8C', '#2C3E75', '#3F6B55', '#C44569', '#1F6FEB', '#9C6B30', '#7A3E5C'][Math.abs(h) % 8];
  }
  function shade(hex, a) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, t = a < 0 ? 0 : 255, p = Math.abs(a);
    return 'rgb(' + Math.round((t - r) * p + r) + ',' + Math.round((t - g) * p + g) + ',' + Math.round((t - b) * p + b) + ')';
  }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function wrapLines(g, text, maxW) {
    var words = String(text).replace(/\s+/g, ' ').trim().split(' '), lines = [], line = '';
    words.forEach(function (w) {
      var t = line ? line + ' ' + w : w;
      if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    return lines;
  }
  /* the song's cover picture (m.color holds the https art link). Resolves null when it cannot be loaded: the card then shows the music note */
  function loadArt(m) {
    var u = String(m.color || m.art || '');
    if (!/^https:\/\//.test(u)) return Promise.resolve(null);
    u = u.replace(/\/\d+x\d+(bb)?\.(jpg|png|webp)/, '/600x600bb.$2');
    return new Promise(function (res) {
      var im = new Image(), done = function (v) { clearTimeout(t); res(v); }, t = setTimeout(function () { res(null); }, 7000);
      im.crossOrigin = 'anonymous';
      im.onload = function () { done(im.naturalWidth ? im : null); };
      im.onerror = function () { done(null); };
      im.src = u;
    });
  }
  /* shared dark-plum backdrop (message card + link card) */
  function plumBg(g, W, H) {
    var bg = g.createLinearGradient(0, 0, W * .5, H); bg.addColorStop(0, '#2B1236'); bg.addColorStop(.55, '#150B24'); bg.addColorStop(1, '#0B0613');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    [[.12, .22, 420, 'rgba(229,51,75,.30)'], [.92, .62, 460, 'rgba(255,138,76,.20)'], [.2, .9, 380, 'rgba(120,80,220,.22)']].forEach(function (o) {
      var r = g.createRadialGradient(W * o[0], H * o[1], 0, W * o[0], H * o[1], o[2]); r.addColorStop(0, o[3]); r.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = r; g.fillRect(0, 0, W, H);
    });
    g.fillStyle = 'rgba(255,255,255,.10)'; g.textAlign = 'center';
    [[130, 330, 90, -14], [930, 420, 70, 12], [980, 1500, 110, 10], [90, 1560, 80, -10], [860, 250, 60, 8], [200, 1700, 64, 14]].forEach(function (n) {
      g.save(); g.translate(n[0], n[1]); g.rotate(n[3] * Math.PI / 180); g.font = '700 ' + n[2] + 'px system-ui, sans-serif'; g.fillText('♪', 0, 0); g.restore();
    });
  }
  /* a received (or sent) note as a picture: message in the middle, the song with its cover under it.
     Everything sits inside the middle 1080x1080 (y 420-1500) so story, square and 4:5 crops all keep the whole card. */
  function cardBlob(m, art) {
    var W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'), SANS = '"Plus Jakarta Sans", system-ui, sans-serif', HAND = 'Caveat, "Segoe Script", cursive';
    var base = /^#[0-9a-f]{6}$/i.test(m.color || '') ? m.color : hashColor(String(m.song) + String(m.artist));
    plumBg(g, W, H);
    var x0 = 90, cw = 900, y0 = 450, ch = 950, hh = 290;
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 80; g.shadowOffsetY = 30; g.fillStyle = '#FFF9F4'; rrect(g, x0, y0, cw, ch, 64); g.fill(); g.restore();
    /* header */
    g.save(); rrect(g, x0, y0, cw, ch, 64); g.clip();
    var hg = g.createLinearGradient(x0, y0, x0 + cw, y0 + hh); hg.addColorStop(0, '#E5334B'); hg.addColorStop(.55, '#FF6A4C'); hg.addColorStop(1, '#FFB34D');
    g.fillStyle = hg; g.fillRect(x0, y0, cw, hh);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x0 + cw - 40, y0 + 20, 180, 0, 7); g.fill(); g.beginPath(); g.arc(x0 + 30, y0 + hh, 110, 0, 7); g.fill();
    g.restore();
    drawMask(g, x0 + 44, y0 + 40, 70, '#fff', '#E5334B');
    var fromLabel = m.type === 'public' && m.fromName ? 'From: ' + String(m.fromName) : 'From: ???';
    g.fillStyle = 'rgba(0,0,0,.22)'; rrect(g, x0 + cw - 44 - 230, y0 + 40, 230, 58, 29); g.fill();
    g.fillStyle = '#fff'; g.font = '700 30px ' + SANS; g.textAlign = 'center';
    while (g.measureText(fromLabel).width > 190 && fromLabel.length > 8) fromLabel = fromLabel.slice(0, -2) + '\u2026';
    g.fillText(fromLabel, x0 + cw - 44 - 115, y0 + 79);
    g.save(); g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.fillStyle = '#fff';
    g.font = '700 84px ' + HAND; g.fillText('a song for', W / 2, y0 + 175);
    var to = String(m.to || 'you'), ts = 112; g.font = '700 ' + ts + 'px ' + HAND;
    while (g.measureText(to).width > 780 && ts > 52) { ts -= 6; g.font = '700 ' + ts + 'px ' + HAND; }
    while (g.measureText(to).width > 780 && to.length > 4) to = to.slice(0, -2) + '…';
    g.fillText(to, W / 2, y0 + 262); g.restore();
    /* message (shrinks to fit, centred) */
    var my = y0 + hh + 40, mh = 380, size = 96, lines;
    for (; size >= 44; size -= 4) {
      g.font = '700 ' + size + 'px ' + HAND; lines = wrapLines(g, m.text, 780);
      if (lines.length * size * 1.1 <= mh) break;
    }
    /* Keep the complete message in the exported card. Very long text is made smaller
       instead of being silently replaced with an ellipsis. Browse cards still use
       the inline See more control, while the opened detail view remains full-size. */
    if (lines.length * size * 1.1 > mh) {
      size = 28;
      g.font = '700 ' + size + 'px ' + HAND;
      lines = wrapLines(g, m.text, 780);
    }
    g.fillStyle = '#17171A'; g.font = '700 ' + size + 'px ' + HAND;
    var used = lines.length * size * 1.1, ty = my + (mh - used) / 2;
    lines.forEach(function (ln, i) { g.fillText(ln, W / 2, ty + size * .85 + i * size * 1.1); });
    /* song panel */
    var px = x0 + 40, pw = cw - 80, py = y0 + ch - 40 - 190, ph = 190;
    g.fillStyle = '#F1E9E1'; rrect(g, px, py, pw, ph, 40); g.fill();
    var ax = px + 30, ay = py + 30, as = 130;
    g.fillStyle = shade(base, -.25); rrect(g, ax, ay, as, as, 26); g.fill();
    if (art) { g.save(); rrect(g, ax, ay, as, as, 26); g.clip(); g.drawImage(art, ax, ay, as, as); g.restore(); }
    else { g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '700 70px system-ui, sans-serif'; g.fillText('♪', ax + as / 2, ay + 92); }
    var tx = ax + as + 28, tw = px + pw - 30 - 84 - 24 - tx;
    function fit(txt, font) { g.font = font; if (g.measureText(txt).width <= tw) return txt; while (g.measureText(txt + '…').width > tw && txt.length > 3) txt = txt.slice(0, -1); return txt + '…'; }
    g.textAlign = 'left';
    g.fillStyle = '#17171A'; g.fillText(fit(String(m.song), '800 46px ' + SANS), tx, py + 92);
    g.fillStyle = '#6B6B74'; g.fillText(fit(String(m.artist), '500 34px ' + SANS), tx, py + 142);
    var cx = px + pw - 30 - 42, cy = py + ph / 2, pg = g.createLinearGradient(cx - 42, cy - 42, cx + 42, cy + 42); pg.addColorStop(0, '#E5334B'); pg.addColorStop(1, '#FF8A4C');
    g.fillStyle = pg; g.beginPath(); g.arc(cx, cy, 42, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx - 11, cy - 18); g.lineTo(cx - 11, cy + 18); g.lineTo(cx + 19, cy); g.closePath(); g.fill();
    /* brand under the card */
    g.textAlign = 'left'; drawMask(g, W / 2 - 150, 1428, 54, '#fff', '#2B1236');
    g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '800 44px ' + SANS; g.fillText('Anonymous', W / 2 - 84, 1469); g.textAlign = 'center';
    g.fillStyle = 'rgba(255,255,255,.72)'; g.font = '500 26px ' + SANS;
    var openLabel = 'Open: ' + location.host + (m && m.id ? '/#message=' + m.id : '');
    if (g.measureText(openLabel).width > 900) { openLabel = 'Open this message from the shared link'; }
    g.fillText(openLabel, W / 2, 1520);
    return new Promise(function (res) { cv.toBlob(res, 'image/png'); });
  }
  function saveShareBlob(blob, filename) {
    var u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = filename; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
    toast('Image saved. You can post it on your story or send it privately.');
  }
  function messageShareUrl(m) {
    var base = location.origin + location.pathname;
    return base + messageRouteHash(m && m.id ? m.id : '');
  }
  function sharePostBlob(blob, filename, m) {
    var file = null; try { file = new File([blob], filename, { type: 'image/png' }); } catch (e) {}
    var fileShare = file && navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }));
    if (!fileShare) { saveShareBlob(blob, filename); return Promise.resolve(); }
    var url = messageShareUrl(m);
    return navigator.share({ files: [file], title: 'Anonymous', text: 'Open this anonymous message: ' + url, url: url }).then(function () {
      toast('Shared successfully.');
    }).catch(function (e) {
      if (e && e.name === 'AbortError') return;
      saveShareBlob(blob, filename);
    });
  }
  function shareCard(m, btn) {
    if (!m) return;
    var old = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = 'Making your image...'; }
    var fonts = (document.fonts && document.fonts.load) ? Promise.all([document.fonts.load('700 80px Caveat'), document.fonts.load('800 40px "Plus Jakarta Sans"')]).catch(function () {}) : Promise.resolve();
    fonts.then(function () { return loadArt(m); }).then(function (art) { return cardBlob(m, art); }).then(function (blob) {
      if (!blob) throw 0;
      return sharePostBlob(blob, 'anonymous-note.png', m);
    }).catch(function () { toast('Could not make the image. Try again.', true); })
      .then(function () { if (btn) { btn.disabled = false; btn.textContent = old; } });
  }

  /* ---------- link sticker for stories (our own design, no third-party logos or artwork) ---------- */
  function drawMask(g, x, y, w, color, eye) {
    g.save(); g.translate(x, y); g.scale(w / 40, w / 40);
    g.fillStyle = color; g.fill(new Path2D('M2 8c6-4 12-4 18-1 6-3 12-3 18 1 0 8-5 13-10 13-4 0-6-3-8-3s-4 3-8 3C7 21 2 16 2 8z'));
    g.fillStyle = eye; g.beginPath(); g.ellipse(12.5, 12, 4.2, 2.6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(27.5, 12, 4.2, 2.6, 0, 0, 7); g.fill();
    g.restore();
  }
  function loadImg(src) {
    return new Promise(function (res) {
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(src || '')) return res(null);
      var im = new Image(); im.onload = function () { res(im.naturalWidth ? im : null); }; im.onerror = function () { res(null); }; im.src = src;
    });
  }
  function storyBlob(user, link, av) {
    var W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'), SANS = '"Plus Jakarta Sans", system-ui, sans-serif', HAND = 'Caveat, "Segoe Script", cursive';
    plumBg(g, W, H);
    /* the card */
    var x0 = 90, cw = 900, y0 = 470, ch = 900, hh = 400;
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 80; g.shadowOffsetY = 30; g.fillStyle = '#FFF9F4'; rrect(g, x0, y0, cw, ch, 64); g.fill(); g.restore();
    g.save(); rrect(g, x0, y0, cw, ch, 64); g.clip();
    var hg = g.createLinearGradient(x0, y0, x0 + cw, y0 + hh); hg.addColorStop(0, '#E5334B'); hg.addColorStop(.55, '#FF6A4C'); hg.addColorStop(1, '#FFB34D');
    g.fillStyle = hg; g.fillRect(x0, y0, cw, hh);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x0 + cw - 40, y0 + 30, 190, 0, 7); g.fill(); g.beginPath(); g.arc(x0 + 40, y0 + hh - 10, 120, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.font = '700 120px system-ui, sans-serif'; g.fillText('♫', x0 + 90, y0 + 150);
    g.restore();
    drawMask(g, W / 2 - 38, y0 + 38, 76, '#fff', '#E5334B');
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 104px ' + HAND; g.save(); g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 4;
    g.fillText('send me an', W / 2, y0 + 185); g.fillText('anonymous song', W / 2, y0 + 275); g.restore();
    /* avatar on the seam */
    var ar = 92, ay = y0 + hh;
    g.fillStyle = '#FFF9F4'; g.beginPath(); g.arc(W / 2, ay, ar + 14, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(W / 2, ay, ar, 0, 7); g.clip();
    if (av) { var s = Math.max(2 * ar / av.width, 2 * ar / av.height), dw = av.width * s, dh = av.height * s; g.drawImage(av, W / 2 - dw / 2, ay - dh / 2, dw, dh); }
    else { var ag = g.createLinearGradient(W / 2 - ar, ay - ar, W / 2 + ar, ay + ar); ag.addColorStop(0, '#E5334B'); ag.addColorStop(1, '#FF8A4C'); g.fillStyle = ag; g.fillRect(W / 2 - ar, ay - ar, 2 * ar, 2 * ar);
      g.fillStyle = '#fff'; g.font = '800 96px ' + SANS; g.textBaseline = 'middle'; g.fillText(String(user).charAt(0).toUpperCase(), W / 2, ay + 6); g.textBaseline = 'alphabetic'; }
    g.restore();
    /* name + line */
    g.fillStyle = '#17171A'; var nm = '@' + user, ns = 62; g.font = '800 ' + ns + 'px ' + SANS; while (g.measureText(nm).width > 760 && ns > 30) { ns -= 3; g.font = '800 ' + ns + 'px ' + SANS; }
    g.fillText(nm, W / 2, ay + ar + 86);
    g.fillStyle = '#6B6B74'; g.font = '500 36px ' + SANS;
    wrapLines(g, 'Pick a song, write a message. I will never know it was you.', 700).forEach(function (ln, i) { g.fillText(ln, W / 2, ay + ar + 150 + i * 50); });
    /* link pill */
    var px = x0 + 50, pw = cw - 100, py = y0 + ch - 160, ph = 100;
    g.fillStyle = '#17171A'; rrect(g, px, py, pw, ph, 50); g.fill();
    var pg = g.createLinearGradient(px, py, px + ph, py + ph); pg.addColorStop(0, '#E5334B'); pg.addColorStop(1, '#FF8A4C');
    g.fillStyle = pg; g.beginPath(); g.arc(px + 50, py + 50, 36, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = '700 40px system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText('♪', px + 50, py + 53);
    var lk = String(link).replace(/^https?:\/\//, ''), ls = 38; g.textAlign = 'left'; g.font = '700 ' + ls + 'px ' + SANS;
    while (g.measureText(lk).width > pw - 150 && ls > 28) { ls -= 2; g.font = '700 ' + ls + 'px ' + SANS; }
    while (g.measureText(lk).width > pw - 150 && lk.length > 8) lk = lk.slice(0, -2) + '\u2026';
    g.fillStyle = '#fff'; g.fillText(lk, px + 110, py + 52); g.textBaseline = 'alphabetic'; g.textAlign = 'center';
    /* brand under the card (inside the safe middle square) */
    drawMask(g, W / 2 - 150, 1418, 54, '#fff', '#2B1236');
    g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '800 44px ' + SANS; g.textAlign = 'left'; g.fillText('Anonymous', W / 2 - 84, 1459); g.textAlign = 'center';
    return new Promise(function (res) { cv.toBlob(res, 'image/png'); });
  }
  function shareStory(user, link, avatar, btn) {
    var old = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = 'Making your story...'; }
    var fonts = (document.fonts && document.fonts.load) ? Promise.all([document.fonts.load('700 80px Caveat'), document.fonts.load('800 40px "Plus Jakarta Sans"')]).catch(function () {}) : Promise.resolve();
    Promise.all([fonts, loadImg(avatar)]).then(function (r) { return storyBlob(user, link, r[1]); }).then(function (blob) {
      if (!blob) throw 0;
      var file; try { file = new File([blob], 'anonymous-link-story.png', { type: 'image/png' }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: 'Anonymous', text: 'Open my Anonymous link: ' + link, url: link }).catch(function () {});
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'anonymous-link-story.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      toast('Image saved. Post it on your story and add your link sticker.');
    }).catch(function () { toast('Could not make the image. Try again.', true); })
      .then(function () { if (btn) { btn.disabled = false; btn.textContent = old; } });
  }
  $('shareSent').onclick = function () { shareCard(lastSent, $('shareSent')); };
  $('seeBrowse').onclick = function () { tab('browse'); };
  $('writeMore').onclick = function () { $('sentActions').hidden = true; $('msg').textContent = ''; $('to').focus(); };

  /* ---------- tabs ---------- */
  var maint = null;
  function showMaint() {
    SECS.forEach(function (x) { $(x).hidden = x !== 'maint'; });
    $('maintNote').textContent = maint; $('tabs').hidden = true;
    if ($('supportFab')) $('supportFab').hidden = true;
    window.scrollTo(0, 0);
  }
  var gateReturn = 'home', pendingCommentPost = null;
  function showGate(route) {
    gateReturn = route || cur || 'home';
    SECS.forEach(function (x) { $(x).hidden = x !== 'gate'; });
    $('tabs').hidden = true;
    if ($('supportFab')) $('supportFab').hidden = true;
    window.scrollTo(0, 0);
  }
  function syncClaimedNav() {
    var claimed = !!(profile && profile.username);
    var inboxTab = $('tabs') && $('tabs').querySelector('[data-t="mybox"]');
    if (inboxTab) inboxTab.hidden = !claimed;
    var homeTile = $('inboxHomeTile');
    if (homeTile) homeTile.dataset.go = claimed ? 'mybox' : 'profile';
    if ($('homeInboxTitle')) $('homeInboxTitle').textContent = claimed ? 'My Inbox' : 'Claim your link';
    if ($('homeInboxNote')) $('homeInboxNote').textContent = claimed ? 'Songs sent to you' : 'Create your profile and private Inbox';
    if ($('stAccountBox')) $('stAccountBox').hidden = !claimed;
  }
  /* ---------- Android back button (history) ----------
     home is the base entry. Other tabs sit on top of home, so Back from any tab goes home,
     and Back from home leaves the app. Detail view and Support Buddy get their own entry. */
  var skipPop = false;
  try { history.replaceState({ t: 'home' }, ''); } catch (e) {}
  function navTo(t) {
    try {
      var st = history.state && history.state.t;
      if (st === t) return;
      if (t === 'home' || (st && st !== 'home')) history.replaceState({ t: t }, '');
      else history.pushState({ t: t }, '');
    } catch (e) {}
  }
  window.addEventListener('popstate', function (e) {
    if (skipPop) { skipPop = false; return; }
    var s = (e.state && e.state.t) || 'home';
    if (!$('supportOverlay').hidden && s !== 'support') { closeSupport(true); return; }
    if (s === 'detail' || s === 'support') return;
    if (!$('detail').hidden) { au.pause(); rst(); closeReactPicker(); }
    tab(s, true);
  });
  function isDirectLink() { return /(?:^#|&)to=/.test(location.hash); }
  function messageRouteId() {
    var m = location.hash.match(/(?:^#|&)message=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }
  function messageRouteHash(id) { return '#message=' + encodeURIComponent(String(id)); }
  function restoreMessageRoute() {
    var id = messageRouteId(); if (!id) return Promise.resolve(false);
    var reads = [fetchMsgs('', null, id, 'id')];
    if (profile) reads.push(fetchMsgs(profile.username, null, id, 'id'));
    return Promise.all(reads).then(function (sets) {
      var found = null;
      sets.some(function (set) { if (set && set.length) { found = set[0]; return true; } return false; });
      if (!found) return false;
      history.replaceState({ t: 'home' }, '', location.pathname + location.search);
      openD(found.id);
      return true;
    }).catch(function () { return false; });
  }
  function enterHome() {
    syncLoveBetaVisibility();
    tab('home');
    return restoreMessageRoute();
  }
  function tab(t, fromPop) {
    clearDetailBackground();
    if (maint !== null && t !== 'admin') { showMaint(); return; }
    syncClaimedNav();
    if ((!profile || !profile.username) && t === 'mybox') return tab('profile', fromPop);
    if ((!profile || !profile.username) && t === 'submit' && replyPrivate) { showGate('mybox'); return; }
    if (typeof au !== 'undefined') { au.pause(); rst(); }
    cur = t; window.scrollTo(0, 0);
    if (!fromPop) navTo(t);
    SECS.forEach(function (x) { $(x).hidden = x !== t; });
    $('tabs').hidden = t === 'admin' || (t === 'submit' && isDirectLink());
    if (t === 'submit') $('directHead').hidden = !isDirectLink();
    if ($('supportFab')) $('supportFab').hidden = false;
    if ($('viewsTop')) $('viewsTop').hidden = !profile;
    if ($('supportOverlay') && !$('supportOverlay').hidden) closeSupport(true);
    var hasActiveTab = false;
    [].forEach.call($('tabs').children, function (b) { var active = b.dataset.t === t; b.setAttribute('aria-selected', active); b.tabIndex = active ? 0 : -1; if (active) hasActiveTab = true; });
    if (!hasActiveTab && $('tabs').firstElementChild) $('tabs').firstElementChild.tabIndex = 0;
    if (t !== 'submit' && $('sentActions')) $('sentActions').hidden = true;
    if (t === 'submit') setTimeout(updCount, 60);
    if (t === 'home') loadHome();
    if (t === 'history') showHistory();
    if (t === 'browse') loadFeed();
    if (t === 'submit') { try { drawSubPv(); } catch (e) {} }
    if (t === 'mybox') openInbox();
    if (t === 'profile') openProfile();
    if (t === 'settings') openSettings();
  }
  [].forEach.call($('tabs').children, function (b) {
    var panel = $(b.dataset.t);
    if (!b.id) b.id = 'tab-' + b.dataset.t;
    b.setAttribute('aria-controls', b.dataset.t);
    b.tabIndex = -1;
    if (panel) { panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', b.id); panel.tabIndex = 0; }
  });
  $('tabs').onclick = function (e) { var b = e.target.closest('button'); if (b) tab(b.dataset.t); };
  $('tabs').addEventListener('keydown', function (e) {
    var current = e.target.closest && e.target.closest('[role="tab"]');
    if (!current) return;
    var buttons = [].slice.call($('tabs').querySelectorAll('[role="tab"]:not([hidden])'));
    var index = buttons.indexOf(current), next = index;
    if (e.key === 'ArrowRight') next = (index + 1) % buttons.length;
    else if (e.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = buttons.length - 1;
    else return;
    e.preventDefault();
    var target = buttons[next];
    tab(target.dataset.t);
    if (!$('tabs').hidden) target.focus();
  });

  /* ---------- Support Buddy modal ---------- */
  var supportReturnFocus = null;
  function openSupport() {
    supportReturnFocus = document.activeElement;
    try { if (!(history.state && history.state.t === 'support')) history.pushState({ t: 'support' }, ''); } catch (e) {}
    $('supportOverlay').hidden = false;
    $('supportFab').hidden = true;
    document.body.style.overflow = 'hidden';
    $('supportClose').focus();
    refreshTix();
  }
  function closeSupport(fromPop) {
    $('supportOverlay').hidden = true;
    $('supportFab').hidden = false;
    document.body.style.overflow = '';
    var returnFocus = supportReturnFocus;
    supportReturnFocus = null;
    if (returnFocus && document.contains(returnFocus) && typeof returnFocus.focus === 'function') returnFocus.focus();
    if (fromPop !== true) {
      try { if (history.state && history.state.t === 'support') { skipPop = true; history.back(); } } catch (e) {}
    }
  }
  $('supportFab').onclick = openSupport;
  $('supportClose').onclick = function () { closeSupport(); };
  $('footerSupport').onclick = openSupport;
  $('supportOverlay').onclick = function (e) {
    if (e.target === $('supportOverlay')) closeSupport();
  };
  $('supportOverlay').addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); closeSupport(); return; }
    if (e.key !== 'Tab') return;
    var focusable = [].slice.call(this.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')).filter(function (el) { return el.getClientRects().length > 0; });
    if (!focusable.length) { e.preventDefault(); $('supportClose').focus(); return; }
    var first = focusable[0], last = focusable[focusable.length - 1];
    if (!this.contains(document.activeElement) || (e.shiftKey && document.activeElement === first)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  function segmentNumber(v, fallback) {
    var n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }
  function initPick(title, artist, artwork, preview) {
    return [title, artist, artwork, preview || '', 0, 30, 30];
  }
  function normalizePickSegment() {
    if (!pick) return { start: 0, end: 30, duration: 30 };
    var duration = Math.max(.5, Math.min(SEGMENT_MAX, segmentNumber(pick[6], 30)));
    var start = Math.max(0, Math.min(duration - .5, segmentNumber(pick[4], 0)));
    var end = Math.max(start + .5, Math.min(duration, segmentNumber(pick[5], duration)));
    pick[4] = Math.round(start * 10) / 10;
    pick[5] = Math.round(end * 10) / 10;
    pick[6] = Math.round(duration * 10) / 10;
    return { start: pick[4], end: pick[5], duration: pick[6] };
  }
  function fmtSec(n) {
    n = Math.max(0, Number(n) || 0);
    return Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  }
  function paintSegmentUI() {
    var seg = normalizePickSegment(), a = $('pickStart'), b = $('pickEnd');
    if (!a || !b) return;
    a.max = String(Math.max(.5, seg.duration - .5)); a.value = String(seg.start);
    b.min = String(seg.start + .5); b.max = String(seg.duration); b.value = String(seg.end);
    var st = $('pickStartLabel'), en = $('pickEndLabel'), dur = $('pickDuration');
    if (st) st.textContent = fmtSec(seg.start);
    if (en) en.textContent = fmtSec(seg.end);
    if (dur) dur.textContent = fmtSec(seg.end - seg.start) + ' selected';
    var track = $('pickTrack');
    if (track) { track.style.setProperty('--seg-left', (seg.start / seg.duration * 100) + '%'); track.style.setProperty('--seg-right', (100 - seg.end / seg.duration * 100) + '%'); }
    var head = document.querySelector('.segment-playhead');
    if (head && au && Number.isFinite(au.currentTime)) head.style.left = Math.max(0, Math.min(100, au.currentTime / seg.duration * 100)) + '%';
  }
  function liveSeekSegment(which) {
    if (!pick || !au || !pb || !pb.classList.contains('play-pick')) return;
    var seg = normalizePickSegment(), now = Number(au.currentTime) || seg.start;
    au._segmentEnd = seg.end;
    /* Keep the preview audible while dragging. If the playhead is outside the new range,
       restart at the adjusted start instead of requiring another Play tap. */
    if (which === 'start' || now < seg.start || now >= seg.end - .03) {
      try { au.currentTime = seg.start; } catch (e) {}
    }
    au.play().catch(function () {});
    paintSegmentUI();
  }
  function bindSegmentUI() {
    var a = $('pickStart'), b = $('pickEnd');
    if (!a || !b) return;
    var update = function (which) {
      var seg = normalizePickSegment();
      if (which === 'start') pick[4] = Math.min(Number(a.value), seg.end - .5);
      else pick[5] = Math.max(Number(b.value), seg.start + .5);
      normalizePickSegment(); paintSegmentUI();
      if (au && !au.paused) au._segmentEnd = pick[5];
      liveSeekSegment(which);
    };
    a.oninput = function () { update('start'); };
    b.oninput = function () { update('end'); };
    paintSegmentUI();
  }
  function selectedSegmentForMessage() {
    var seg = normalizePickSegment();
    return { start: seg.start, end: seg.end };
  }

  /* ---------- song search ---------- */
  /* iTunes search: normal request first, JSONP as a backup if the browser blocks it */
  function itunes(term, limit, country) {
    var url = 'https://itunes.apple.com/search?media=music&entity=song&country=' + (country || chartCountry()) + '&limit=' + limit + '&term=' + encodeURIComponent(term);
    return fetch(url).then(function (r) { return r.json(); }).catch(function () {
      return new Promise(function (res, rej) {
        var cb = 'it' + Date.now() + Math.floor(Math.random() * 1e4), el = document.createElement('script');
        function clean() { delete window[cb]; el.remove(); }
        var to = setTimeout(function () { clean(); rej(); }, 6000);
        window[cb] = function (d) { clearTimeout(to); clean(); res(d); };
        el.onerror = function () { clearTimeout(to); clean(); rej(); };
        el.src = url + '&callback=' + cb; document.head.appendChild(el);
      });
    });
  }
  /* Recommendations use coarse browser locale/timezone only; no GPS, IP or exact location is collected. */
  function chartCountry() {
    var lang = (navigator.language || '').replace('_', '-'), m = lang.match(/-([A-Za-z]{2}|[0-9]{3})$/);
    var tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').toLowerCase();
    var tzCountry = { 'asia/manila': 'PH', 'asia/tokyo': 'JP', 'asia/seoul': 'KR', 'asia/singapore': 'SG', 'asia/kuala_lumpur': 'MY', 'asia/jakarta': 'ID', 'asia/bangkok': 'TH', 'europe/london': 'GB', 'europe/paris': 'FR', 'europe/berlin': 'DE', 'america/new_york': 'US', 'america/los_angeles': 'US', 'america/toronto': 'CA', 'australia/sydney': 'AU' };
    var code = m && m[1] && /^[A-Za-z]{2}$/.test(m[1]) ? m[1].toUpperCase() : tzCountry[tz];
    return code || 'PH';
  }
  function chartCountryName(code) {
    try { return new Intl.DisplayNames([navigator.language || 'en'], { type: 'region' }).of(code) || code; } catch (e) { return code; }
  }
  function trendingSongs(country) {
    if (trendCache[country]) return trendCache[country];
    var url = 'https://rss.applemarketingtools.com/api/v2/' + country.toLowerCase() + '/music/most-played/100/songs.json';
    trendCache[country] = fetch(url).then(function (r) { if (!r.ok) throw new Error('chart'); return r.json(); }).then(function (d) {
      return (d.feed && d.feed.results || []).map(function (x) { return { t: x.name, a: x.artistName, c: x.artworkUrl100, p: '' }; });
    }).then(function (rs) { if (!rs.length) throw new Error('empty chart'); return rs; }).catch(function (e) {
      delete trendCache[country]; throw e;
    });
    return trendCache[country];
  }
  function discoverySongs(category, country) {
    if (category === 'trending') return trendingSongs(country);
    var key = category + ':' + country;
    if (trendCache[key]) return trendCache[key];
    trendCache[key] = itunes(DISCOVERY[category].term, 200, country).then(function (d) {
      return (d.results || []).map(function (x) { return { t: x.trackName, a: x.artistName, c: x.artworkUrl100, p: x.previewUrl || '' }; });
    }).then(function (rs) { if (!rs.length) throw new Error('empty discovery feed'); return rs; }).catch(function (e) {
      delete trendCache[key]; throw e;
    });
    return trendCache[key];
  }

  var ARTC = lget('anon-art', {}), artTried = {}, artBusy = false;
  function art(c, q) {
    var u = /^https:\/\//.test(c || '') ? c : (q && ARTC[q]) || '';
    if (u) return '<img class="art" alt="" loading="lazy" decoding="async" src="' + esc(u) + '">';
    return '<span class="art"' + (q ? ' data-q="' + esc(q) + '"' : '') + ' style="background:' + esc(/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '#999') + '"></span>';
  }
  function swapArt(n, u) {
    var big = n.classList.contains('bigart'), i = document.createElement('img');
    i.className = big ? 'bigart' : 'art'; i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; i.src = big ? u.replace('100x100', '600x600') : u; n.replaceWith(i);
  }
  /* sample and bot messages only have a colour: look up the real album cover from iTunes */
  function hydrateArt() {
    var nodes = [].slice.call(document.querySelectorAll('span[data-q].art, span[data-q].bigart')), qs = [];
    nodes.forEach(function (n) {
      var q = n.dataset.q;
      if (ARTC[q]) swapArt(n, ARTC[q]); else if (!artTried[q] && qs.indexOf(q) < 0) qs.push(q);
    });
    if (artBusy || !qs.length) return;
    qs = qs.slice(0, 24); artBusy = true;
    (function next() {
      var q = qs.shift(); if (!q) { artBusy = false; return; }
      artTried[q] = 1;
      itunes(q, 1).then(function (d) {
        var u = d.results && d.results[0] && d.results[0].artworkUrl100;
        if (u) { ARTC[q] = u; lset('anon-art', ARTC); }
      }).catch(function () {}).then(function () {
        [].forEach.call(document.querySelectorAll('span[data-q]'), function (n) { if (n.dataset.q === q && ARTC[q]) swapArt(n, ARTC[q]); });
        setTimeout(next, 120);
      });
    })();
  }
  function draw(items, raw, isRec, recLabel) {
    last = items;
    var head = isRec ? '<div class="res-head"><span>' + esc(recLabel || 'Recommended for you') + '</span><div class="res-filters" role="tablist" aria-label="Song ideas">' + Object.keys(DISCOVERY).map(function (k) { return '<button type="button" data-rec="' + k + '" role="tab" aria-selected="' + (k === recCategory ? 'true' : 'false') + '">' + esc(DISCOVERY[k].label) + '</button>'; }).join('') + '</div></div>' : '';
    var free = raw ? '<button data-free="1">' + art('#999') + '<span><b>Use "' + esc(raw) + '"</b><span>Not listed? Add it as typed</span></span></button>' : '';
    $('res').innerHTML = head + items.map(function (s, i) {
      return '<div class="song-result"><button type="button" class="song-result-pick" data-i="' + i + '">' + art(s.c, s.t + ' ' + s.a) + '<span><b>' + esc(s.t) + '</b><span>' + esc(s.a) + '</span></span></button><button type="button" class="song-result-preview play-pick" data-preview-i="' + i + '" aria-label="Preview ' + esc(s.t) + '">' + I_PLAY + '</button></div>';
    }).join('') + free;
    $('res').hidden = false; hydrateArt();
  }
  function previewSearchSong(song, button) {
    if (!song || !button) return;
    if (pb === button) { au.pause(); rst(); return; }
    if (pb) rst();
    function go(u) {
      if (!u) { button.innerHTML = I_PLAY; toast('No preview is available for this song.', true); return; }
      song.p = u; pb = button; button.innerHTML = I_PAUSE; au.src = u; au.currentTime = 0; au._segmentEnd = 30;
      au.play().catch(function () { rst(); toast('Could not play preview.', true); });
    }
    if (song.p && /^https:\/\//.test(song.p)) { go(song.p); return; }
    button.disabled = true; button.innerHTML = I_SPIN;
    itunes(song.t + ' ' + song.a, 1).then(function (d) {
      var u = d.results && d.results[0] && d.results[0].previewUrl;
      go(u || '');
    }).catch(function () { go(''); }).then(function () { button.disabled = false; });
  }
  function showRecs(category) {
    recCategory = category || recCategory || 'trending';
    var country = chartCountry(), label = DISCOVERY[recCategory].label + ' in ' + chartCountryName(country), seq = ++recSeq;
    draw(CAT.map(function (s) { return { t: s[0], a: s[1], c: s[2] }; }), '', true, label);
    discoverySongs(recCategory, country).then(function (rs) {
      if (seq !== recSeq || $('q').value.trim() || pick) return;
      draw(rs, '', true, label);
    }).catch(function () {});
  }
  $('q').onfocus = function () {
    if (!$('q').value.trim() && !pick) showRecs();
  };
  $('q').oninput = function () {
    var raw = $('q').value.trim(), v = norm(raw);
    clearTimeout(tmr);
    recSeq++;
    if (!v) { showRecs(); return; }
    draw(CAT.filter(function (s) { return norm(s[0] + ' ' + s[1]).indexOf(v) > -1; }).map(function (s) { return { t: s[0], a: s[1], c: s[2] }; }), raw);
    tmr = setTimeout(function () {
      itunes(raw, 12)
        .then(function (d) {
          if (norm($('q').value) !== v) return;
          var rs = (d.results || []).map(function (x) { return { t: x.trackName, a: x.artistName, c: x.artworkUrl100, p: x.previewUrl || '' }; });
          if (rs.length) draw(rs, raw);
        }).catch(function () {});
    }, 350);
  };
  /* close recommendations when tapping outside */
  document.addEventListener('click', function (e) {
    if (!$('res') || $('res').hidden) return;
    if (e.target.closest('#q') || e.target.closest('#res') || e.target.closest('#picked')) return;
    $('res').hidden = true;
  });
  $('res').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rec) {
      e.preventDefault(); e.stopPropagation();
      showRecs(b.dataset.rec);
      return;
    }
    if (b.dataset.previewI != null) {
      e.preventDefault(); e.stopPropagation();
      $('res').hidden = false;
      previewSearchSong(last[+b.dataset.previewI], b);
      return;
    }
    if (b.dataset.free) { var t = $('q').value.trim().split(' - '); pick = initPick(t[0], t[1] || 'Unknown artist', '#999', ''); }
    else { var o = last[+b.dataset.i]; pick = initPick(o.t, o.a, o.c, o.p || ''); }
    $('res').hidden = true; $('q').value = ''; $('q').hidden = true;
    renderPicked();
  };
  function renderPicked() {
    if (!pick) { $('picked').innerHTML = ''; $('q').hidden = false; return; }
    /* Same circular play button as send.html (personal link page) */
    normalizePickSegment();
    var segWave = Array(28).fill(0).map(function (_, i) { return '<i style="--h:' + (25 + ((i * 17) % 65)) + '%"></i>'; }).join('');
    $('picked').innerHTML = '<div class="pick song-pick">' + art(pick[2], pick[0] + ' ' + pick[1]) +
      '<div class="pt"><b>' + esc(pick[0]) + '</b><span>' + esc(pick[1]) + '</span></div>' +
      '<button type="button" class="play-pick" id="pickPlay" aria-label="Play selected song segment">' + I_PLAY + '</button>' +
      '<button type="button" class="x" id="x" aria-label="Remove song">' + I_X + '</button></div>' +
      '<div class="segment-picker fixed-preview" aria-label="Editable song preview"><div class="segment-head"><b>Choose the part they will hear</b><span id="pickDuration">0:30</span></div><p class="segment-help">Drag either handle to choose any part of the 30-second preview.</p>' +
      '<div class="segment-track" id="pickTrack"><div class="segment-wave" aria-hidden="true">' + segWave + '</div><div class="segment-selected"></div><div class="segment-playhead" aria-hidden="true"></div>' +
      '<input id="pickStart" class="segment-range segment-range-start" type="range" min="0" max="29.5" step="0.1" value="0" aria-label="Preview start time"><input id="pickEnd" class="segment-range segment-range-end" type="range" min="0.5" max="30" step="0.1" value="30" aria-label="Preview end time"></div>' +
      '<div class="segment-times"><span id="pickStartLabel">0:00</span><span id="pickEndLabel">0:30</span></div></div>';
    bindSegmentUI();
    $('x').onclick = function () {
      if (typeof au !== 'undefined') { au.pause(); rst(); }
      pick = null; $('picked').innerHTML = ''; $('q').hidden = false;
    };
    $('pickPlay').onclick = function () {
      var b = $('pickPlay');
      if (pb === b) { au.pause(); rst(); return; }
      if (pb) rst();
      function playUrl(u) {
        if (!u) { toast('No 30s preview for this song.', true); b.innerHTML = I_PLAY; return; }
        pick[3] = u;
        normalizePickSegment();
        pb = b; b.innerHTML = I_PAUSE;
        au.src = u;
        au.currentTime = pick[4];
        au._segmentEnd = pick[5];
        au.play().then(function () { paintSegmentUI(); }).catch(function () { rst(); toast('Could not play preview.', true); });
      }
      if (pick[3] && /^https:\/\//.test(pick[3])) {
        playUrl(pick[3]);
        return;
      }
      /* fetch preview from iTunes when recommendation had no URL yet */
      b.disabled = true; b.innerHTML = I_SPIN;
      itunes(pick[0] + ' ' + pick[1], 1).then(function (d) {
        var u = d.results && d.results[0] && d.results[0].previewUrl;
        if (u) { pick[3] = u; }
        playUrl(u || '');
      }).catch(function () { playUrl(''); }).then(function () { b.disabled = false; });
    };
  };

  /* ---------- send ---------- */
  /* ---------- sender streaks & badges (kept on this device) ---------- */
  var STK = 'anon-streak';
  function streakData() { return lget(STK, { days: [], sends: 0, night: 0, weekend: 0 }); }
  function dayKey(ts) { try { return new Date(ts).toDateString(); } catch (e) { return ''; } }
  function streakLen(s) {
    var n = 0, d = new Date();
    for (var i = 0; i < 21; i++) {
      if (s.days.indexOf(d.toDateString()) >= 0) { n++; d.setDate(d.getDate() - 1); }
      else break;
    }
    return n;
  }
  function bumpStreak() {
    var s = streakData(), k = dayKey(Date.now());
    if (s.days.indexOf(k) < 0) s.days.push(k);
    s.days = s.days.filter(function (d) { return Date.parse(d) > Date.now() - 21 * 864e5; }).slice(-10);
    s.sends = (s.sends || 0) + 1;
    var h = new Date().getHours();
    if (h < 5) s.night = (s.night || 0) + 1;
    var wd = new Date().getDay();
    if (wd === 0 || wd === 6) s.weekend = (s.weekend || 0) + 1;
    lset(STK, s);
    return s;
  }
  function streakMilestone() {
    var before = streakLen(streakData());
    var s = bumpStreak();
    var after = streakLen(s);
    if (after > before && (after === 2 || after === 3 || after === 7 || after === 14)) {
      toast('🔥 ' + after + '-day streak! Keep it going.');
    }
  }
  function badgeList() {
    var s = streakData(), st = streakLen(s);
    return [
      { ic: '🎵', t: 'First note', ok: s.sends >= 1 },
      { ic: '✉️', t: 'Regular · 5', ok: s.sends >= 5 },
      { ic: '🚀', t: 'Machine · 25', ok: s.sends >= 25 },
      { ic: '🔥', t: '3-day streak', ok: st >= 3 },
      { ic: '⭐', t: '7-day streak', ok: st >= 7 },
      { ic: '🦉', t: 'Night owl', ok: (s.night || 0) >= 1 },
      { ic: '🎉', t: 'Weekend warrior', ok: (s.weekend || 0) >= 2 }
    ];
  }
  function renderBadges() {
    var pf = $('pf'); if (!pf) return;
    var bd = $('pfBadges');
    if (!bd) {
      var stats = pf.querySelector('.pf-stats');
      if (!stats) return;
      bd = document.createElement('div'); bd.id = 'pfBadges';
      stats.insertAdjacentElement('afterend', bd);
    }
    var s = streakData(), st = streakLen(s);
    bd.innerHTML = '<h3 class="pf-h">Your badges</h3><div class="bdgs">' +
      badgeList().map(function (b) {
        return '<span class="bdg-chip' + (b.ok ? '' : ' locked') + '"><i aria-hidden="true">' + b.ic + '</i>' + esc(b.t) + '</span>';
      }).join('') +
      '<span class="bdg-chip streak"><i aria-hidden="true">🔥</i>' + st + '-day streak</span></div>';
  }

  $('backMain').onclick = function () { location.hash = ''; tab('home'); };
  $('send').onclick = function () {
    var to = $('to').value.trim(), tx = $('text').value.trim(), fromName = $('from').value.trim(), m = $('msg');
    var direct = !!(location.hash.match(/(?:^#|&)to=/));
    if (replyPrivate && !profile) { showGate('mybox'); return; }
    if (!pick && $('q').value.trim()) { var t = $('q').value.trim().split(' - '); pick = initPick(t[0], t[1] || 'Unknown artist', '#999', ''); }
    /* anonymous reply to an Inbox sender: delivered by the server, the sender never sees a name */
    if (replyPrivate && replyParent) {
      if (!tx) { m.className = 'msg err'; m.textContent = 'Write a message.'; return; }
      if (!pick) { m.className = 'msg err'; m.textContent = 'Pick a song from the list, or type one and press Send.'; return; }
      $('send').disabled = true;
      rpc('send_reply', { p_parent_id: replyParent, p_body: tx, p_song: pick[0], p_artist: pick[1], p_art: pick[2], p_preview: pick[3] || '', p_song_start: selectedSegmentForMessage().start, p_song_end: selectedSegmentForMessage().end }).then(function (id) {
        var o2 = { id: id || ('l' + Date.now()), to: 'reply', key: 'reply', type: 'direct', text: tx, song: pick[0], artist: pick[1], color: pick[2], prev: pick[3] || '', songStart: selectedSegmentForMessage().start, songEnd: selectedSegmentForMessage().end, t: Date.now(), parent: replyParent };
        var sent = pruneHistory(); sent.unshift(o2); lset(SENT, sent.slice(0, 100));
        m.className = 'msg ok-pop';
        m.textContent = 'Reply sent anonymously. They will find it in their Inbox under Replies — no nickname search needed.';
        $('text').value = ''; pick = null; $('picked').innerHTML = ''; $('q').hidden = false;
        replyParent = null; replyPrivate = false; syncPostOptionsVisibility(); lastSent = o2; clearDraft(); updCount(); $('text').placeholder = TEXT_PH;
        $('sentActions').hidden = false; $('seeBrowse').hidden = true;
        celebrateSend(); streakMilestone();
      }).catch(function (e) {
        m.className = 'msg err';
        m.textContent = dbHint(e);
        if (e && (e.status === 404 || (function () { try { return JSON.parse(e.text).code === 'PGRST202'; } catch (x) { return false; } })())) {
          m.textContent = 'Replies are almost ready — the site owner needs to run sql/reply-upgrade.sql in Supabase.';
        }
      }).then(function () { $('send').disabled = false; });
      return;
    }
    var miss = !to ? (direct ? 'The personal link is missing its recipient.' : 'Add a name or nickname for the public post.') : !tx ? 'Write a message.' : !pick ? 'Pick a song from the list, or type one and press Send.' : '';
    if (miss) { m.className = 'msg err'; m.textContent = miss; return; }
    if (postPhotoData && direct) { m.className = 'msg err'; m.textContent = 'Photo attachments are only available on public Browse posts.'; return; }
    var o = { id: 'l' + Date.now(), to: to, key: direct ? norm(to) : 'public', type: direct ? 'direct' : 'public', text: tx, song: pick[0], artist: pick[1], fromName: direct ? '' : fromName, color: pick[2], prev: pick[3] || '', songStart: selectedSegmentForMessage().start, songEnd: selectedSegmentForMessage().end, t: Date.now() };
    if (!direct) { o.cardPreset = postStyleChoice === 'mine' || postStyleChoice === 'recipient' ? null : postStyleChoice; o.useCard = postStyleChoice === 'mine'; }
    $('send').disabled = true;
    if (postPhotoData) { m.className = 'msg'; m.textContent = 'Uploading photo and sending…'; }
    ensureGuestSession().then(function () { return preparePostPhoto(o); }).then(function () { return saveMsg(o); }).then(function (saved) {
      if (saved && saved.id) o.id = saved.id;
      var sent = pruneHistory(); sent.unshift(o); lset(SENT, sent.slice(0, 100));
      m.className = 'msg ok-pop';
      m.textContent = direct ? 'Sent anonymously. Only the owner of that personal link can see it in their Inbox.' : 'Posted anonymously to Browse. The named person will not receive an Inbox message.';
      if (postPhotoData) clearPostPhoto();
      $('to').value = direct ? $('to').value : ''; $('from').value = ''; $('text').value = ''; pick = null; $('picked').innerHTML = ''; $('q').hidden = false;
      drawSubPv();
      replyParent = null; replyPrivate = false; syncPostOptionsVisibility(); lastSent = o; clearDraft(); updCount(); $('text').placeholder = TEXT_PH;
      $('sentActions').hidden = false; $('seeBrowse').hidden = direct;
      celebrateSend();
      streakMilestone();
      if (!direct) loadFeed();

      // Save animation and love letter with message
      var activeAnim = getActiveAnimation();
      var activeLL = getActiveLoveLetter();
      if ((activeAnim || activeLL) && o.id) {
        lset('anim-' + o.id, {
          anim: activeAnim,
          ll: activeLL,
          color: profile && profile.card && profile.card.v || '#E5334B'
        });
      }
    }).catch(function (e) { m.className = 'msg err'; var code=''; try { code=JSON.parse(e.text||'{}').code||''; } catch(x){} m.textContent = e && e.status === 429 ? 'Too many attempts right now. Please wait a few minutes, then try again.' : ((e && e.msg) || dbHint(e)); if (e && (e.status >= 500 || e.status === 0)) { m.textContent += ' Your draft is still saved on this device; check your connection and retry.'; } })
      .then(function () { $('send').disabled = false; });
  };

  var replyParent = null, replyPrivate = false;
  function celebrateSend() {
    try { if (navigator.vibrate) navigator.vibrate([18, 40, 18]); } catch (e) {}
    var burst = $('successBurst');
    if (burst) {
      burst.hidden = false; burst.classList.remove('show');
      void burst.offsetWidth;
      burst.classList.add('show');
      setTimeout(function () { burst.hidden = true; burst.classList.remove('show'); }, 950);
    }
  };

  /* ---------- cards, feed, inbox search ---------- */
  function pbtn(m, cls) {
    return '<button class="play' + cls + '" aria-label="Play preview" data-src="' + esc(/^https:\/\//.test(m.prev) ? m.prev : '') + '" data-start="' + esc(m.songStart == null ? '' : m.songStart) + '" data-end="' + esc(m.songEnd == null ? '' : m.songEnd) + '" data-q="' + esc(m.song + ' ' + m.artist) + '">' + (cls ? I_PLAY : I_PLAY + 'Play') + '</button>';
  }
  var REACT_EMOJIS = ['❤️', '🔥', '🥺', '✨', '👏'];
  var reactCache = {}; /* id -> { counts: {emoji:n}, mine: emoji|null } */
  function isUuid(id) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''));
  }
  function reactTotal(st) {
    var n = 0, c = (st && st.counts) || {};
    Object.keys(c).forEach(function (k) { n += Number(c[k]) || 0; });
    return n;
  }
  function reactBar(m) {
    /* Only real public posts on the server (not History local ids, not samples) */
    if (!m || m.ex || m.type !== 'public' || !isUuid(m.id)) return '';
    var st = reactCache[m.id] || { counts: {}, mine: null }, mine = st.mine || '';
    return '<div class="reacts" data-mid="' + esc(m.id) + '">' + REACT_EMOJIS.map(function (e) {
      var n = (st.counts && st.counts[e]) || 0;
      return '<button type="button" class="react-btn' + (mine === e ? ' on' : '') + '" data-mid="' + esc(m.id) + '" data-e="' + e + '" aria-pressed="' + (mine === e) + '" aria-label="React ' + e + (n ? ', ' + n + ' so far' : '') + '"><span class="em">' + e + '</span>' + (n ? '<span class="n">' + n + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function paintReacts(mid) {
    var m = cache[mid];
    if (!m) return;
    document.querySelectorAll('.reacts[data-mid="' + mid + '"]').forEach(function (el) {
      el.outerHTML = reactBar(m);
    });
  }
  function loadReactions(ids) {
    ids = (ids || []).filter(isUuid);
    if (!REMOTE || !ids.length) return Promise.resolve();
    return rpc('reaction_counts', { p_ids: ids }).then(function (map) {
      if (!map || typeof map !== 'object') return;
      Object.keys(map).forEach(function (id) { reactCache[id] = map[id]; });
    }).catch(function () {});
  }
  function doReact(mid, emoji) {
    if (!mid || !emoji) return Promise.resolve();
    if (!isUuid(mid)) {
      toast('Reactions work on Browse posts only.', true);
      return Promise.resolve();
    }
    if (!REMOTE) {
      var local = reactCache[mid] || { counts: {}, mine: null };
      if (local.mine === emoji) {
        local.counts[emoji] = Math.max(0, (local.counts[emoji] || 1) - 1);
        if (!local.counts[emoji]) delete local.counts[emoji];
        local.mine = null;
      } else {
        if (local.mine) {
          local.counts[local.mine] = Math.max(0, (local.counts[local.mine] || 1) - 1);
          if (!local.counts[local.mine]) delete local.counts[local.mine];
        }
        local.counts[emoji] = (local.counts[emoji] || 0) + 1;
        local.mine = emoji;
      }
      reactCache[mid] = local;
      paintReacts(mid);
      try { if (navigator.vibrate) navigator.vibrate(10); } catch (x) {}
      return Promise.resolve();
    }
    return ensureGuestSession().then(function () { return rpc('toggle_reaction', { p_message_id: mid, p_emoji: emoji }); }).then(function (r) {
      reactCache[mid] = { counts: (r && r.counts) || {}, mine: (r && r.mine) || null };
      paintReacts(mid);
      try { if (navigator.vibrate) navigator.vibrate(10); } catch (x) {}
    }).catch(function (err) {
      var t = (err && err.text) || '';
      var msg = 'Could not react right now.';
      if (/not_public|P0002|22P02|foreign key|does not exist|not found/i.test(t))
        msg = 'That post is gone or not public anymore.';
      else if (/login_required|JWT|401|42501/i.test(t) || (err && err.status === 401))
        msg = 'Could not react right now. Please try again.';
      else if (/404|PGRST202|could not find/i.test(t))
        msg = 'Reactions are not available yet.';
      else if (err && err.msg) msg = err.msg;
      toast(msg, true);
    });
  }
  function closeReactPicker() {
    var p = document.getElementById('reactPicker');
    if (p) p.remove();
  }
  function openReactPicker(mid, anchor) {
    closeReactPicker();
    var pop = document.createElement('div');
    pop.id = 'reactPicker';
    pop.className = 'react-picker';
    pop.setAttribute('data-mid', mid);
    REACT_EMOJIS.forEach(function (e) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'react-pick-btn';
      b.textContent = e;
      b.setAttribute('data-emoji', e);
      pop.appendChild(b);
    });
    document.body.appendChild(pop);
    var r = anchor.getBoundingClientRect();
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.min(window.innerWidth - pw - 8, Math.max(8, r.left + r.width / 2 - pw / 2));
    var top = r.top - ph - 10;
    if (top < 8) top = r.bottom + 10;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
  function messagePreview(m) {
    var text = String((m && m.text) || '');
    if (text.length <= 220) return '<p class="hand clip">' + esc(text) + '</p>';
    return '<div class="message-copy"><p class="hand clip">' + esc(text) + '</p><button type="button" class="see-more" aria-expanded="false">See more</button></div>';
  }
  function cardH(m, isNew) {
    // Get animation and love letter for this message
    var animClass = '';
    var llClass = '';
    var animData = lget('anim-' + m.id, null);
    if (animData) {
      if (animData.anim) {
        animClass = ' anim-' + animData.anim;
      }
      if (animData.ll) {
        llClass = ' love-letter ' + animData.ll;
      }
    }
    var photo = '';
    if (m.type === 'public' && m.image) {
      photo = /^https:\/\//.test(m.image)
        ? '<div class="card-photo-wrap"><img class="card-photo" alt="Photo attached to this public post" loading="lazy" referrerpolicy="no-referrer" src="' + esc(m.image) + '"></div>'
        : '<div class="card-photo-wrap"><img class="card-photo" alt="Photo attached to this public post" loading="lazy" style="display:none" data-mediabucket="public-card-pics" data-mediapath="' + esc(m.image) + '"></div>';
    }
    return '<div class="card' + (isNew ? ' new' : '') + (m._inbox ? ' inbox-card' : '') + animClass + llClass + '" data-id="' + esc(m.id) + '" role="button" tabindex="0" aria-label="Open message to ' + esc(m.to) + '">' +
      '<div class="top"><div class="thead"><span class="to">To: ' + esc(m.to) + '</span><span class="stamp' + (m.bot ? ' bot' : '') + '">' + (m.ex ? 'Sample' : m.bot ? '&#129302; Bot' : m.parent ? 'Reply' : 'From: ' + (m.fromName ? esc(m.fromName) : '???')) + '</span>' + (m.open_style ? '<span class="osbadge" title="Special open style">💌</span>' : '') + postTimeMarkup(m) + '</div>' + messagePreview(m) + '</div>' +
      photo + '<div class="song">' + art(m.color, m.song + ' ' + m.artist) + '<span><b>' + esc(m.song) + '</b><span>' + esc(m.artist) + '</span></span>' + pbtn(m, '') + '</div>' +
      reactBar(m) + (m._inbox ? '<button type="button" class="archive-btn" data-archive="' + esc(m.id) + '">Archive</button>' : '') + '</div>';
  }

  /* ---------- designs that travel with a post ----------
     A post stores only a small id. The design itself (maybe a photo) is fetched ONCE per design and kept here. */
  function loadCardStyles(ids) {
    var need = [];
    ids.forEach(function (id) { if (id && !(id in cardStore) && !cardBusy[id] && need.indexOf(id) < 0) need.push(id); });
    need = need.slice(0, 40);
    if (!need.length || !REMOTE) return Promise.resolve();
    need.forEach(function (id) { cardBusy[id] = 1; });
    return rpc('get_cards', { p_ids: need }).then(function (r) {
      need.forEach(function (id) { cardStore[id] = (r && r[id]) || null; delete cardBusy[id]; });
    }).catch(function () { need.forEach(function (id) { delete cardBusy[id]; }); });   /* not remembered on failure, so it is tried again later */
  }
  function styleFor(m) { return (m && (m.card || (m.cardId && cardStore[m.cardId]) || (m.cardPreset ? (m.cardPreset === 'plain' ? { kind: 'plain' } : { kind: 'grad', v: m.cardPreset }) : null))) || null; }
  function isSentHere(m) { return !!(m && lget(SENT, []).some(function (x) { return x && x.id === m.id; })); }

  /* ---------- per-card designs on Browse / History ----------
     A post to someone who made a card design wears THEIR design.
     A post you sent from this device and that has no owner design wears YOUR design. */
  var recCards = {}, csRules = {}, csSheet = null, csN = 0;
  var detailStyleClass = '';
  function csClass(c) {
    var key = JSON.stringify(c); if (csRules[key]) return csRules[key];
    var b = window.CardStyle && CardStyle.bg(c); if (!b) return '';
    if (!csSheet) { csSheet = document.createElement('style'); document.head.appendChild(csSheet); }
    var l = CardStyle.light(c), n = 'cs' + (++csN);
    csSheet.appendChild(document.createTextNode('.' + n + '{--card-bg:' + b + ';--card-fg:' + (l ? '#16161a' : '#fff') + ';--card-sh:' + (l ? 'none' : '0 1px 8px rgba(0,0,0,.35)') + ';--card-glass:' + (l ? 'rgba(255,255,255,.55)' : 'rgba(10,10,14,.46)') + '}'));
    csRules[key] = n; return n;
  }
  function clearDetailBackground() {
    var body = document.body, detail = $('detail');
    if (body && detailStyleClass) body.classList.remove(detailStyleClass);
    detailStyleClass = '';
    if (body) body.classList.remove('message-view-bg');
    if (detail) detail.classList.remove('has-detail-bg');
  }
  function applyDetailBackground(cls, style) {
    clearDetailBackground();
    if (!cls || !style || !document.body) return;
    document.body.classList.add(cls, 'message-view-bg');
    detailStyleClass = cls;
    var detail = $('detail'); if (detail) detail.classList.add('has-detail-bg');
  }
  function nameKey(m) { return String((m && m.to) || '').trim().toLowerCase(); }
  function decorate(el) {
    if (!window.CardStyle) return;
    var cards = [].slice.call(el.querySelectorAll('.card[data-id]'));
    var sent = {}; lget(SENT, []).forEach(function (m) { if (m && m.id) sent[m.id] = 1; });
    function paint() {
      cards.forEach(function (card) {
        var m = cache[card.dataset.id]; if (!m) return;
        var c = styleFor(m) || recCards[nameKey(m)] || (sent[m.id] && profile && profile.card) || null;   /* sender's design (saved on the post) > recipient's > yours on this device */
        var cls = c ? csClass(c) : '';
        if (card.dataset.cs && card.dataset.cs !== cls) card.classList.remove(card.dataset.cs, 'has-style');
        if (cls) { card.classList.add(cls, 'has-style'); card.dataset.cs = cls; } else { card.classList.remove('has-style'); delete card.dataset.cs; }
      });
    }
    paint();
    loadCardStyles(cards.map(function (card) { var m = cache[card.dataset.id]; return m && m.cardId; })).then(paint);
    var need = [];
    cards.forEach(function (card) {
      var m = cache[card.dataset.id], k = nameKey(m);
      if (m && REMOTE && /^[a-z0-9._]{3,20}$/.test(k) && !(k in recCards) && need.indexOf(k) < 0) need.push(k);
    });
    if (!need.length) return;
    rpc('public_cards', { p_names: need.slice(0, 60) }).then(function (r) {
      need.forEach(function (k) { recCards[k] = (r && r[k]) || null; });
      paint();
    }).catch(function () {});
  }

  function show(el, a, empty, animate) {
    a.forEach(function (m) { cache[m.id] = m; });
    el.innerHTML = a.length ? a.map(function (m) {
      return cardH(m, false);
    }).join('') : '<div class="empty">' + empty + '</div>';
    hydrateArt();
    hydrateMedia(el);
    if (el.id === 'feed' || el.id === 'hlist') decorate(el);
    var ids = a.filter(function (m) { return m.type === 'public' && !m.ex && isUuid(m.id); }).map(function (m) { return m.id; });
    if (ids.length) loadReactions(ids).then(function () {
      ids.forEach(function (id) { paintReacts(id); });
    });
  }
  var SEEN = 'anon-seen-ids';
  function setInboxBadge(n) {
    var b = document.querySelector('#tabs [data-t=mybox]'); if (!b) return;
    var old = b.querySelector('.badge'); if (old) old.remove();
    if (n > 0) { var sp = document.createElement('span'); sp.className = 'badge'; sp.textContent = n > 9 ? '9+' : n; b.appendChild(document.createTextNode(' ')); b.appendChild(sp); }
  }
  function checkInbox(markSeen) {
    if (!REMOTE || !profile || !sessionGet()) return Promise.resolve();
    return fetchMsgs(profile.username).then(function (a) {
      var seen = lget(SEEN, []), ids = a.map(function (m) { return m.id; });
      if (markSeen) { lset(SEEN, ids.slice(0, 200)); setInboxBadge(0); return; }
      if (cur === 'mybox') {
        var changed = a.length !== lastInbox.length;
        if (!changed) for (var i = 0; i < a.length; i++) if (a[i].id !== lastInbox[i].id) { changed = true; break; }
        if (changed) { lastInbox = a; renderInbox(); }
      }
      setInboxBadge(ids.filter(function (id) { return seen.indexOf(id) < 0; }).length);
    }).catch(function () {});
  }
  setInterval(function () { if (!document.hidden) checkInbox(false); }, 45000);
  var feedTop = null, feedAll = [], feedMore = false, feedExpanded = false, feedQ = '', feedSort = 'new', feedPending = null, feedGen = 0, bqT, feedObs = null;
  function sortedFeed(list) {
    if (feedSort !== 'hot') return list;
    return list.map(function (m, i) { return { m: m, i: i, n: reactTotal(reactCache[m.id]) }; })
      .sort(function (a, b) { return b.n - a.n || a.i - b.i; }).map(function (x) { return x.m; });
  }
  /* ---------- Trending now: the songs people keep sending ---------- */
  function drawTrending() {
    var f = $('feed'); if (!f) return;
    var t = $('trending');
    if (!t) { t = document.createElement('div'); t.id = 'trending'; f.parentNode.insertBefore(t, f); }
    var counts = {};
    feedAll.forEach(function (m) {
      if (m.bot) return;
      var sg = String(m.song || '').trim(), ar = String(m.artist || '').trim();
      if (!sg) return;
      var k = sg.toLowerCase() + '|' + ar.toLowerCase();
      if (!counts[k]) counts[k] = { n: 0, song: sg, artist: ar };
      counts[k].n++;
    });
    var list = Object.keys(counts).map(function (k) { return counts[k]; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, 5)
      .filter(function (x, i) { return i === 0 ? x.n >= 2 : true; });
    if (!list.length) { t.hidden = true; return; }
    t.hidden = false;
    var medal = ['&#129351;', '&#129352;', '&#129353;'];
    t.innerHTML = '<div class="tr-head"><span class="tr-flame" aria-hidden="true">&#128293;</span> Trending now</div>' +
      '<div class="tr-row">' + list.map(function (x, i) {
        return '<button type="button" class="tr-chip" data-song="' + esc(x.song) + '">' +
          '<i aria-hidden="true">' + (medal[i] || ('<b class="tr-n">' + (i + 1) + '</b>')) + '</i>' +
          '<span><b>' + esc(x.song) + '</b><em>' + esc(x.artist) + ' &middot; ' + x.n + '&times;</em></span></button>';
      }).join('') + '</div>';
    t.onclick = function (e) {
      var b = e.target.closest('button[data-song]'); if (!b) return;
      $('bq').value = b.dataset.song;
      runSearch();
      $('bq').focus();
    };
  }

  function paintFeed() {
    var ids = feedAll.filter(function (m) { return isUuid(m.id); }).map(function (m) { return m.id; });
    function go() {
      show($('feed'), sortedFeed(feedAll), feedQ ? 'No notes match “' + esc(feedQ) + '”. Try another word.' : 'No messages yet. Be the brave one — send the first song &#127925;', false);
      injectFeedAds();
      drawTrending();
      if (feedMore) {
        $('feed').insertAdjacentHTML('beforeend', '<button type="button" class="btn ghost full" id="feedMore">Load older messages</button>');
        $('feedMore').onclick = loadMoreFeed;
        autoFeed();
      }
    }
    if (feedSort === 'hot' && ids.length) loadReactions(ids).then(go); else go();
  }
  function loadMoreFeed() {
    var last = feedAll[feedAll.length - 1]; if (!last || !last.ts) return;
    var b = $('feedMore'); b.disabled = true; b.textContent = 'Loading...';
    var g = ++feedGen, q = feedQ;
    fetchMsgs('', last.ts, q, 'name').then(function (a) {
      if (g !== feedGen || q !== feedQ) return;
      var have = {}; feedAll.forEach(function (m) { have[m.id] = 1; });
      feedAll = feedAll.concat(a.filter(function (m) { return !have[m.id]; }));
      feedMore = a.length >= 50; feedExpanded = true; paintFeed();
    }).catch(function () {
      if (g !== feedGen || q !== feedQ) return;
      var current = $('feedMore');
      if (current) { current.disabled = false; current.textContent = 'Could not load. Tap to try again.'; }
    });
  }
  /* infinite scroll: the Load-older button stays as a fallback, but it also fires by itself when you scroll near the end */
  function autoFeed() {
    if (!('IntersectionObserver' in window)) return;
    var b = $('feedMore'); if (!b || b.dataset.io) return;
    b.dataset.io = '1';
    if (!feedObs) {
      feedObs = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (!en.isIntersecting) return;
          feedObs.unobserve(en.target);
          if (!feedPending && !en.target.disabled) loadMoreFeed();
        });
      }, { rootMargin: '240px 0px' });
    }
    feedObs.observe(b);
  }
  function applyFeed(a) {
    feedTop = a[0] && a[0].id; feedReady = true; feedAll = a; feedMore = REMOTE && a.length >= 50; paintFeed();
  }
  function showPill(n) {
    var p = $('newPill'); if (!p) return;
    p.textContent = (n > 1 ? n + ' new notes' : 'New note') + ' \u2191'; p.hidden = false;
  }
  function loadFeed(force) {
    if (!feedQ) { showBrowseSearchPrompt(); return; } /* public posts are revealed only after a nickname search */
    /* Search results are loaded only by runSearch; background refresh never reveals all posts. */
  }
  $('newPill').onclick = function () {
    $('newPill').hidden = true;
    if (feedPending) { applyFeed(feedPending); feedPending = null; }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  function runSearch() {
    var q = $('bq').value.trim(); feedQ = q; feedPending = null; $('newPill').hidden = true;
    var g = ++feedGen;
    if (!q) { feedExpanded = false; feedReady = false; showBrowseSearchPrompt(); return; }
    $('feed').innerHTML = skel(2);
    fetchMsgs('', null, q, 'name').then(function (a) {
      if (g !== feedGen || q !== feedQ) return;
      feedAll = a; feedMore = REMOTE && a.length >= 50; paintFeed();
    }).catch(function (e) {
      if (g === feedGen && q === feedQ) $('feed').innerHTML = '<div class="empty">' + esc(dbHint(e)) + '</div>';
    });
  }
  function showBrowseSearchPrompt() {
    if (!$('feed')) return;
    $('feed').innerHTML = '<div class="browse-search-prompt"><b>Search a nickname to find posts</b><span>Public posts stay hidden until you look for someone.</span></div>';
  }
  $('bq').oninput = function () { clearTimeout(bqT); bqT = setTimeout(runSearch, 350); };
  $('bsort').onclick = function (e) {
    var b = e.target.closest('button[data-s]'); if (!b) return;
    feedSort = b.dataset.s;
    [].forEach.call($('bsort').querySelectorAll('button[data-s]'), function (x) { x.setAttribute('aria-pressed', x === b); });
    paintFeed();
  };
  $('bRefresh').onclick = function () {
    var b = $('bRefresh'); b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (x) {}
    feedPending = null; $('newPill').hidden = true;
    if (feedQ) { runSearch(); return; }
    feedExpanded = false; feedReady = false; loadFeed(true);
  };
  setInterval(function () { if (cur === 'browse' && !document.hidden) loadFeed(); }, 20000);


  /* link box + PIN nudge live on the Profile tab */
  function platformLink(username, platform) {
    var base = C.SITE_URL ? C.SITE_URL.replace(/\/+$/, '') + '/' : location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/, '');
    var l = C.SHORT_LINKS ? base + encodeURIComponent(username) : base + 'send.html?to=' + encodeURIComponent(username);
    return l + (l.indexOf('?') >= 0 ? '&' : '?') + 'ref=' + encodeURIComponent(platform || 'direct');
  }
  function sharePlatform(username, platform, label) {
    var l = platformLink(username, platform);
    if (navigator.share) {
      navigator.share({ title: 'Send me a song', text: 'Send me a song anonymously via ' + label, url: l }).then(function () {
        lset('anon-shared', true); refreshProfile();
      }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(l).then(function () { toast(label + ' link copied!'); });
    else toast('Copy did not work on this browser.', true);
  }
  function sharePlatformPopup() {
    var popup = $('sharePopup');
    if (!popup) {
      popup = document.createElement('div'); popup.id = 'sharePopup'; popup.className = 'share-popup';
      document.querySelector('.pf-head').appendChild(popup);
      var shareContent = document.createElement('div'); shareContent.className = 'share'; shareContent.id = 'share'; popup.appendChild(shareContent);
      shareContent.innerHTML = '<p class="sub" style="margin:0 0 4px">Choose where you will share your link:</p>' +
        '<button type="button" data-platform="tiktok">TikTok</button><button type="button" data-platform="instagram">Instagram</button><button type="button" data-platform="facebook">Facebook</button><button type="button" data-platform="messenger">Messenger</button><button type="button" data-platform="youtube">YouTube</button><button type="button" data-platform="direct">Copy direct link</button>';
      [].forEach.call(shareContent.querySelectorAll('[data-platform]'), function (b) {
        b.onclick = function () {
          var p = b.dataset.platform, label = b.textContent.replace('Copy direct link', 'Direct');
          if (p === 'facebook') { window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(platformLink(profile.username, p)), '_blank', 'noopener'); lset('anon-shared', true); refreshProfile(); }
          else sharePlatform(profile.username, p, label);
          popup.classList.remove('show');
        };
      });
    }
    popup.classList.toggle('show');
    setTimeout(function () {
      document.addEventListener('click', function closePopup(e) {
        if (!popup.contains(e.target) && !e.target.closest('#shareBtn')) { popup.classList.remove('show'); document.removeEventListener('click', closePopup); }
      });
    }, 0);
  }
  function fillLinkBox() {
    var u = profile && profile.username;
    $('who').hidden = !u || !(profile && profile.has_pin === false);   /* the box only shows the Add-a-PIN reminder now */
    if (!u) return null;
    myLink = platformLink(u, 'direct');
    $('pinNudge').hidden = !(profile && profile.has_pin === false);
    return u;
  }
  /* Inbox tab: only the messages, drawn in your own card design */
  var inboxFilter = 'all', lastInbox = [];
  function renderInbox() {
    var seenIds = lget(SEEN, []), archived = lget('anon-archived', []), f = lastInbox.filter(function (m) { return archived.indexOf(m.id) < 0; }).map(function (m) { m._inbox = true; return m; }).filter(function (m) { return inboxFilter === 'all' || (inboxFilter === 'unread' ? seenIds.indexOf(m.id) < 0 : !!m.parent); });
    show($('mine'), f, inboxFilter === 'unread' ? 'You are all caught up.' : 'Your inbox is quiet... for now. Share your link — someone out there has a song for you.', false); setTimeout(function () { [].forEach.call(document.querySelectorAll('#mine .card'), function (c) { if (seenIds.indexOf(c.dataset.id) < 0) c.classList.add('inbox-unread'); }); }, 0);
    styleCards($('mine'), profile && profile.card); injectInboxAds();
  }
  function openInbox() {
    var u = profile && profile.username; if (!u) return; $('mine').innerHTML = skel(2);
    fetchMsgs(u).then(function (a) { lastInbox = a; renderInbox(); setInboxBadge(a.filter(function(m){ return lget(SEEN,[]).indexOf(m.id)<0; }).length); }).catch(function (e) { $('mine').innerHTML = '<div class="empty">' + esc(dbHint(e)) + '</div>'; });
  }
  if ($('inboxFilters')) $('inboxFilters').onclick = function (e) { var b=e.target.closest('button[data-filter]'); if(!b)return; inboxFilter=b.dataset.filter; [].forEach.call($('inboxFilters').children,function(x){x.setAttribute('aria-pressed',x===b)}); renderInbox(); };
  if ($('archiveInbox')) $('archiveInbox').onclick = function () { var ids=lastInbox.map(function(m){return m.id}); lset('anon-archived', lget('anon-archived',[]).concat(ids).slice(-200)); renderInbox(); };

  /* Profile tab: photo, stats, checklist, card style, link */
  function openProfile() {
    if (!profile || !profile.username) {
      if ($('guestProfile')) $('guestProfile').hidden = false;
      if ($('pf')) $('pf').hidden = true;
      if ($('who')) $('who').hidden = true;
      if ($('profileClaimCommentHint')) $('profileClaimCommentHint').hidden = !pendingCommentPost;
      syncClaimedNav();
      return;
    }
    if ($('guestProfile')) $('guestProfile').hidden = true;
    var u = fillLinkBox();
    if (!u) return;
    initProfile();
    syncLoveBetaVisibility();
    loadPremium();
    profileUI(lastInbox);
    loadProfile().then(function () {
      return fetchMsgs(u).then(function (a) { lastInbox = a; profileUI(a); });
    }).catch(function () { profileUI(lastInbox); });
  }
  function inbox() { openInbox(); }



  /* ---------- live card preview on Submit (uses the recipient's design when they have one) ---------- */
  var pvStyle = {}, pvT, postStyleChoice = 'mine', postPhotoData = '', postPhotoPath = '', postPhotoGen = 0;
  var POST_STYLES = [['mine','My saved look'],['recipient','Recipient’s look'],['plain','Original'],['sunset','Sunset'],['ocean','Ocean'],['forest','Forest'],['grape','Grape'],['night','Night'],['gold','Gold']];
  function postStyleValue() {
    if (postStyleChoice === 'mine') return profile && profile.card || null;
    if (postStyleChoice === 'recipient') return pvStyle[String(($('to').value || '').trim()).toLowerCase()] || null;
    if (postStyleChoice === 'plain') return { kind: 'plain' };
    return { kind: 'grad', v: postStyleChoice };
  }
  function drawPostStyles() {
    var box = $('postStyles'); if (!box || !window.CardStyle) return;
    box.innerHTML = '';
    POST_STYLES.forEach(function (item) {
      var b = document.createElement('button'), value = item[0] === 'mine' ? (profile && profile.card) : item[0] === 'recipient' ? pvStyle[String(($('to').value || '').trim()).toLowerCase()] : item[0] === 'plain' ? null : { kind: 'grad', v: item[0] };
      b.type = 'button'; b.className = 'post-style-choice'; b.dataset.choice = item[0]; b.setAttribute('aria-pressed', String(postStyleChoice === item[0]));
      b.textContent = item[1];
      b.style.setProperty('--swatch', item[0] === 'plain' || item[0] === 'recipient' ? (CardStyle.bg(value) || 'linear-gradient(135deg,#f6f2eb,#e5ded2)') : item[0] === 'mine' ? (CardStyle.bg(value) || 'linear-gradient(135deg,#f2f2f3,#d9d9dc)') : CardStyle.bg(value));
      b.onclick = function () { postStyleChoice = item[0]; drawPostStyles(); drawSubPv(); };
      box.appendChild(b);
    });
  }
  function drawPostPhoto() {
    var preview = $('postPhotoPreview'), img = $('postPhotoImage'); if (!preview || !img) return;
    preview.hidden = !postPhotoData;
    $('postPhotoRemove').hidden = !postPhotoData;
    $('postPhotoButton').textContent = postPhotoData ? 'Change photo' : 'Add a photo';
    if (postPhotoData) img.src = postPhotoData; else img.removeAttribute('src');
  }
  function clearPostPhoto() {
    postPhotoGen++;
    postPhotoData = ''; postPhotoPath = '';
    if ($('postPhotoFile')) $('postPhotoFile').value = '';
    drawPostPhoto(); drawSubPv();
  }
  function preparePostPhoto(message) {
    if (!postPhotoData) return Promise.resolve();
    if (message.type !== 'public') return Promise.reject({ msg: 'Photo attachments are only available on public Browse posts.' });
    if (postPhotoPath) { message.image = postPhotoPath; return Promise.resolve(); }
    return uploadPublicCardPhoto(postPhotoData).then(function (path) { postPhotoPath = path; message.image = path; });
  }
  function syncPostOptionsVisibility() {
    var options = $('postOptions'), advanced = $('advancedOptions'); if (!options) return;
    var hidden = !!location.hash.match(/(?:^#|&)to=/) || !!replyPrivate;
    if (hidden && postPhotoData) clearPostPhoto();
    if (advanced) { advanced.hidden = hidden; if (hidden) advanced.open = false; }
    options.hidden = false;
    if ($('fromWrap')) $('fromWrap').hidden = hidden;
    if (hidden && $('from')) $('from').value = '';
  }
  function drawSubPv() {
    var w = $('subPv'); if (!w || !window.CardStyle) return;
    var to = ($('to').value || '').trim();
    w.innerHTML = CardStyle.previewHtml({ to: to || 'someone', text: ($('text').value || '').trim(), song: pick && pick[0], artist: pick && pick[1], art: pick && pick[2], photo: postPhotoData });
    CardStyle.apply($('subPvWrap'), postStyleValue());
  }
  function lookPv() {
    clearTimeout(pvT);
    pvT = setTimeout(function () {
      var to = ($('to').value || '').trim(), k = to.toLowerCase();
      if (!REMOTE || !/^[A-Za-z0-9._]{3,20}$/.test(to) || k in pvStyle) { drawSubPv(); return; }
      rpc('public_profile', { p_username: to }).then(function (p) { pvStyle[k] = (p && p.username && p.card) || null; drawPostStyles(); drawSubPv(); }).catch(function () { pvStyle[k] = null; drawPostStyles(); drawSubPv(); });
    }, 450);
  }
  ['to', 'text'].forEach(function (id) { $(id).addEventListener('input', function () { drawSubPv(); if (id === 'to') lookPv(); }); });
  var _rp = renderPicked; renderPicked = function () { _rp.apply(this, arguments); drawSubPv(); };
  drawPostStyles();
  if ($('postPhotoButton')) $('postPhotoButton').onclick = function () { $('postPhotoFile').click(); };
  if ($('postPhotoRemove')) $('postPhotoRemove').onclick = clearPostPhoto;
  if ($('postPhotoFile')) $('postPhotoFile').onchange = function () {
    var f = this.files && this.files[0]; this.value = ''; if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 12582912) { toast('Choose a JPEG, PNG, or WebP photo under 12 MB.', true); return; }
    var generation = ++postPhotoGen;
    postPhotoPath = ''; $('postPhotoButton').disabled = true; $('postPhotoButton').textContent = 'Preparing photo…';
    shrink(f, 1280, 0.78).then(function (data) {
      if (generation !== postPhotoGen) return;
      if (dataURLtoBlob(data).size > 5242880) throw new Error('The compressed photo must be under 5 MB. Try a smaller image.');
      postPhotoData = data; drawPostPhoto(); drawSubPv();
    }).catch(function (e) { toast((e && e.message) || 'Could not read that photo. Try another image.', true); })
      .then(function () { if (generation !== postPhotoGen) return; $('postPhotoButton').disabled = false; drawPostPhoto(); });
  };
  window.addEventListener('hashchange', syncPostOptionsVisibility);
  syncPostOptionsVisibility();
  drawSubPv();

  /* ---------- profile page + message card customization ---------- */
  var GRADS = {
    sunset: 'linear-gradient(135deg,#E5334B,#FF8A4C)', ocean: 'linear-gradient(135deg,#2C3E75,#4A9FC9)',
    forest: 'linear-gradient(135deg,#2E5A4C,#8BC48A)', grape: 'linear-gradient(135deg,#5B3A8C,#D4547A)',
    night: 'linear-gradient(135deg,#0C0C0E,#2A2A52)', gold: 'linear-gradient(135deg,#C9822B,#F2D06B)'
  };
  var cardDraft = null;
  function refreshProfile() { profileUI(lastInbox); }
  function loveBetaOwner() { return !!(profile && profile.username && String(profile.username).toLowerCase() === 'dreamy'); }
  function ownerBetaVisible() { return loveBetaOwner(); }
  var loveStudioAdmin = false, loveStudioAdminKey = '', loveStudioAdminCheckKey = '';
  var loveStudioBetaOpen = false, loveStudioOfferRequested = false;
  function renderLoveStudioTile() { var tile = $('loveBetaTile'); if (tile) tile.hidden = !(loveStudioAdmin || loveStudioBetaOpen); }
  function syncLoveBetaVisibility() {
    var tile = $('loveBetaTile'), session = sessionGet();
    var key = session && (session.user && session.user.id || session.access_token) || '';
    if (key !== loveStudioAdminKey) { loveStudioAdminKey = key; loveStudioAdminCheckKey = ''; loveStudioAdmin = false; }
    renderLoveStudioTile();
    if (REMOTE && !loveStudioOfferRequested) {
      loveStudioOfferRequested = true;
      rpc('love_studio_beta_offer', {}).then(function (offer) { loveStudioBetaOpen = !!(offer && offer.enabled); renderLoveStudioTile(); }).catch(function () { loveStudioBetaOpen = false; renderLoveStudioTile(); });
    }
    if (key && REMOTE && loveStudioAdminCheckKey !== key) {
      loveStudioAdminCheckKey = key;
      rpc('is_admin', {}).then(function (ok) {
        if (loveStudioAdminKey !== key) return;
        loveStudioAdmin = ok === true;
        renderLoveStudioTile();
      }).catch(function () {
        if (loveStudioAdminKey !== key) return;
        loveStudioAdmin = false;
        renderLoveStudioTile();
      });
    }
    var section = $('loveCreatorSection'); if (section) section.hidden = !loveBetaOwner();
  }
  var LIGHT_GRADS = { gold: 1 };
  function cardBg(c) { return CardStyle.bg(c); }
  function styleCards(root, c) { return CardStyle.apply(root, c); }
  function shrink(file, max, q) {
    return new Promise(function (ok, no) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var r = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', q));
      };
      img.onerror = function () { no(); };
      img.src = url;
    });
  }
  function saveRpc(name, args, okMsg) {
    return rpc(name, args).then(function () { toast(okMsg); }).catch(function (e) { try { console.warn('[anonymous] save failed (is profile-upgrade.sql installed?)', e); } catch (x) {} toast('Could not save right now. Please try again later.', true); throw e; });
  }
  function profileUI(msgs) {
    if (!profile || !$('pf')) return;
    syncLoveBetaVisibility();
    $('pf').hidden = false;
    var u = profile.username;
    $('pfName').textContent = '@' + u;
    $('pfLink').textContent = (myLink || '').replace(/^https?:\/\//, '');
    $('pfLink').title = myLink || '';
    $('pfLink').setAttribute('aria-label', myLink ? 'Share your full link: ' + myLink : 'Share your link');
    var av = $('pfAv'); $('pfInit').textContent = profile.avatar ? '' : u.charAt(0).toUpperCase();
    av.style.backgroundImage = profile.avatar ? 'url(' + profile.avatar + ')' : '';
    if ($('stView')) $('stView').textContent = (profile.views != null ? profile.views : 0);
    $('stMsg').textContent = msgs.length;
    loadActivity(msgs); refreshBlocks();
    $('stRep').textContent = msgs.filter(function (m) { return m.parent; }).length;
    $('stSong').textContent = Object.keys(msgs.reduce(function (o, m) { o[m.song + m.artist] = 1; return o; }, {})).length;
    var shared = !!lget('anon-shared', false);
    var steps = [
      ['Add profile photo', 10, !!profile.avatar, function () { $('pfFile').click(); }],
      ['Share your link', 30, shared, function () { $('pfLink').click(); }],
      ['Reply to a message', 20, msgs.some(function (m) { return m.parent; }), function () { tab('mybox'); }],
      ['Add a PIN', 20, profile.has_pin !== false, function () { $('pinNew').scrollIntoView({ behavior: 'smooth', block: 'center' }); }],
      ['Customize your card', 20, !!profile.card, function () { openCustom(); }]
    ];
    var pct = steps.reduce(function (n, x) { return n + (x[2] ? x[1] : 0); }, 0);
    $('pfPct').textContent = pct + '%'; $('pfBar').style.width = pct + '%';
    $('pfHint').textContent = pct >= 100 ? 'All set. Your profile is looking great!' : 'Finish the steps below to get more messages.';
    $('pfList').innerHTML = steps.map(function (x, i) {
      return '<li><button data-i="' + i + '" class="' + (x[2] ? 'done' : '') + '"><span class="ck">' + (x[2] ? '&#10003;' : '') + '</span><b>' + x[0] + '</b><em>+' + x[1] + '%</em></button></li>';
    }).join('');
    $('pfList').onclick = function (e) { var b = e.target.closest('button'); if (b) steps[+b.dataset.i][3](); };
    styleCards($('mine'), profile.card);
    renderBadges();
    if ($('cvMiniBox')) styleCards($('cvMiniBox'), profile.card);
    if ($('pgMini')) {
      CardStyle.hero($('pgMini'), profile.page);
      $('pgMiniName').textContent = '@' + u;
      var ma = $('pgMiniAv');
      ma.textContent = profile.avatar ? '' : u.charAt(0).toUpperCase();
      ma.style.background = profile.avatar ? 'url(' + profile.avatar + ') center/cover' : '';
    }
    cardDraft = profile.card ? JSON.parse(JSON.stringify(profile.card)) : null;
    drawCustom();
    if ($('postStyles')) { drawPostStyles(); drawSubPv(); }
    initPage(); pageDraft = profile.page ? JSON.parse(JSON.stringify(profile.page)) : null; drawPage();
  }
  function drawCustom() {
    var sw = $('cvSw');
    sw.innerHTML = Object.keys(GRADS).map(function (k) {
      return '<button data-g="' + k + '" aria-label="' + k + '" aria-pressed="' + !!(cardDraft && cardDraft.kind === 'grad' && cardDraft.v === k) + '" style="background:' + GRADS[k] + '"></button>';
    }).join('') + '<label class="cv-col" aria-label="Pick a color"><input type="color" id="cvCol" value="' + (cardDraft && cardDraft.kind === 'color' ? cardDraft.v : '#E5334B') + '"></label>';
    styleCards($('cvPrev').parentNode, cardDraft);
    $('cvDim').value = (cardDraft && cardDraft.dim) || 35;
    $('cvDim').parentNode.querySelector('label[for=cvDim]').hidden = $('cvDim').hidden = !(cardDraft && cardDraft.kind === 'photo');
  }

  /* ---------- link-page background editor (separate from the message card) ---------- */
  var pageDraft = null;
  function drawPage() {
    var sw = $('pgSw'); if (!sw || !profile) return;
    sw.innerHTML = Object.keys(GRADS).map(function (k) {
      return '<button data-g="' + k + '" aria-label="' + k + '" aria-pressed="' + !!(pageDraft && pageDraft.kind === 'grad' && pageDraft.v === k) + '" style="background:' + GRADS[k] + '"></button>';
    }).join('') + '<label class="cv-col" aria-label="Pick a color"><input type="color" id="pgCol" value="' + (pageDraft && pageDraft.kind === 'color' ? pageDraft.v : '#E5334B') + '"></label>';
    $('pgName').textContent = '@' + profile.username;
    var av = $('pgAv'); av.textContent = profile.avatar ? '' : profile.username.charAt(0).toUpperCase();
    av.style.background = profile.avatar ? 'url(' + profile.avatar + ') center/cover' : '';
    CardStyle.hero($('pgPrev'), pageDraft);
    var ph = !!(pageDraft && pageDraft.kind === 'photo');
    $('pgDim').hidden = !ph; $('pgDimL').hidden = !ph; $('pgDim').value = (pageDraft && pageDraft.dim != null) ? pageDraft.dim : 30;
  }
  var pgOn = false;
  function initPage() {
    if (pgOn || !$('pgBox')) return; pgOn = true;
    $('pgSw').onclick = function (e) { var b = e.target.closest('button[data-g]'); if (!b) return; pageDraft = { kind: 'grad', v: b.dataset.g }; drawPage(); };
    $('pgSw').oninput = function (e) { if (e.target.id === 'pgCol') { pageDraft = { kind: 'color', v: e.target.value }; CardStyle.hero($('pgPrev'), pageDraft); } };
    $('pgUp').onclick = function () { $('pgFile').click(); };
    $('pgFile').onchange = function () {
      var f = this.files[0]; this.value = ''; if (!f) return;
      shrink(f, 900, 0.72).then(function (d) {
        if (d.length > 260000) { toast('That photo is too big. Try another.', true); return; }
        pageDraft = { kind: 'photo', v: d, dim: +$('pgDim').value || 30 }; drawPage();
      }).catch(function () { toast('Could not read that image.', true); });
    };
    $('pgDim').oninput = function () { if (pageDraft && pageDraft.kind === 'photo') { pageDraft.dim = +this.value; CardStyle.hero($('pgPrev'), pageDraft); } };
    $('pgClr').onclick = function () { pageDraft = null; drawPage(); };
    $('pgSave').onclick = function () {
      saveRpc('set_page_bg', { p_bg: pageDraft }, 'Link page background saved.').then(function () { profile.page = pageDraft; }).catch(function () {});
    };
  }

  function initProfile() {
    if (!$('pf') || $('pf').dataset.on) return; $('pf').dataset.on = 1;
    $('pfAv').onclick = function () { $('pfFile').click(); };
    if ($('custBtn')) $('custBtn').onclick = openCustom;

    // Initialize profile animations only. Love Letter templates live in the Creator.
    if ($('animTemplatesGrid')) {
      loadAnimations();
      initAnimations();
    }

    // Show all buttons
    if ($('showAllAnimationsBtn')) {
      $('showAllAnimationsBtn').onclick = function () {
        loadAnimations();
      };
    }
    $('pfFile').onchange = function () {
      var f = this.files[0]; this.value = ''; if (!f) return;
      shrink(f, 320, 0.8).then(function (d) {
        return saveRpc('set_avatar', { p_avatar: d }, 'Profile photo saved.').then(function () { profile.avatar = d; refreshProfile(); });
      }).catch(function () {});
    };
    // Update pfLink to just show the link
    $('pfLink').onclick = function () {
      if (myLink && navigator.share) navigator.share({ title: 'Send me a song', text: 'Send me a song anonymously', url: myLink }).catch(function () {});
    };

    // New copy button in profile head
    if ($('copyBtn')) {
      $('copyBtn').onclick = function () {
        var l = myLink; if (!l) return;
        navigator.clipboard.writeText(l).then(function () {
          toast('Link copied!');
          lset('anon-shared', true); refreshProfile();
        }).catch(function () {
          toast('Copy did not work on this browser.');
        });
      };
    }

    // New share button in profile head
    if ($('shareBtn')) {
      $('shareBtn').onclick = function () {
        if (profile && profile.username) sharePlatformPopup();
      };
    }
    $('cvSw').onclick = function (e) {
      var b = e.target.closest('button[data-g]'); if (!b) return;
      cardDraft = { kind: 'grad', v: b.dataset.g }; drawCustom();
    };
    $('cvSw').oninput = function (e) { if (e.target.id === 'cvCol') { cardDraft = { kind: 'color', v: e.target.value }; styleCards($('cvPrev').parentNode, cardDraft); } };
    $('cvUp').onclick = function () { $('cvFile').click(); };
    $('cvFile').onchange = function () {
      var f = this.files[0]; this.value = ''; if (!f) return;
      shrink(f, 720, 0.7).then(function (d) {
        if (d.length > 200000) { toast('That photo is too big. Try another.', true); return; }
        cardDraft = { kind: 'photo', v: d, dim: +$('cvDim').value || 35 }; drawCustom();
      }).catch(function () { toast('Could not read that image.', true); });
    };
    $('cvDim').oninput = function () { if (cardDraft && cardDraft.kind === 'photo') { cardDraft.dim = +this.value; styleCards($('cvPrev').parentNode, cardDraft); } };
    $('cvSend').checked = lget('anon-card-send', true) !== false;
    $('cvSend').onchange = function () { lset('anon-card-send', this.checked); toast(this.checked ? 'Your design will show on new posts.' : 'New posts will use the default design.'); };
    $('cvClr').onclick = function () { cardDraft = null; drawCustom(); };
    $('cvSave').onclick = function () {
      saveRpc('set_card_style', { p_card: cardDraft }, 'Card style saved.').then(function () {
        profile.card = cardDraft; refreshProfile();
      }).catch(function () {});
    };
  }

  function finishGate(route) {
    var commentPost = pendingCommentPost;
    pendingCommentPost = null;
    profileSetup = false; $('cmsg').className = 'msg'; $('cmsg').textContent = '';
    $('gate').hidden = true;
    tab(route && route !== 'gate' ? route : 'home');
    gateReturn = 'home';
    checkInbox(false);
    if (justCreated) { $('welcomeName').textContent = justCreated; $('welcome').hidden = false; justCreated = null; }
    if (commentPost && profile && cache[commentPost]) { openD(commentPost); openComments(commentPost); }
  }

  var gateMode = 'name', profileSetup = false, justCreated = null;
  function setGateMode(mode) {
    gateMode = mode;
    $('gateName').setAttribute('aria-selected', mode === 'name');
    $('gateBack').setAttribute('aria-selected', mode === 'back');
    $('gateLogin').setAttribute('aria-selected', mode === 'login');
    var commentHint = pendingCommentPost ? ' Claim a username to comment; your comment will appear as Anonymous.' : '';
    $('gateSub').textContent = (mode === 'name' ? 'Claim a username to unlock your private Inbox. Browse and post publicly without claiming one.' : mode === 'back' ? 'Log in with your full username (with the number) and your PIN. Your Inbox comes with you.' : 'Sign in with the email you used before.') + commentHint;
    $('unLabel').textContent = mode === 'back' ? 'Your full username (with the number)' : 'Pick a name';
    $('un').maxLength = mode === 'back' ? 20 : 15;
    $('un').placeholder = mode === 'back' ? 'for example rjay_4821' : 'for example rjay (3 to 15 characters)';
    $('unHint').hidden = mode !== 'name';
    $('emailWrap').hidden = mode !== 'login';
    $('unWrap').hidden = mode === 'login';
    $('pinWrap').hidden = mode === 'login';
    $('pinLabel').textContent = mode === 'name' ? 'Create a PIN (4 to 20 characters)' : 'Your PIN';
    $('pinHint').hidden = mode !== 'name';
    $('claimBtn').textContent = mode === 'name' ? 'Continue' : mode === 'back' ? 'Log in' : 'Sign in';
    $('cmsg').textContent = ''; $('reuse').hidden = true;
    setTimeout(function () { try { var fl = mode === 'login' ? $('email') : $('un'); if (fl && !$('gate').hidden) fl.focus({ preventScroll: true }); } catch (e) {} }, 140);
  }
  $('gateName').onclick = function () { setGateMode('name'); };
  $('gateBack').onclick = function () { setGateMode('back'); };
  $('gateLogin').onclick = function () { setGateMode('login'); };
  $('gateContinueGuest').onclick = function () {
    var route = gateReturn && gateReturn !== 'gate' ? gateReturn : 'home';
    pendingCommentPost = null; gateReturn = 'home'; tab(route);
  };
  if ($('claimLinkBtn')) $('claimLinkBtn').onclick = function () { setGateMode('name'); showGate('profile'); };
  ['un', 'pin', 'email', 'password'].forEach(function (id) {
    var el = $(id); if (!el) return;
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('claimBtn').click(); } });
  });
  function gateErr(t) { $('cmsg').className = 'msg err'; $('cmsg').textContent = t; $('claimBtn').disabled = false; }
  var RECOVER_ERR = { wrong_username_or_pin: 'Wrong username or PIN.', too_many_attempts: 'Too many wrong tries. Please wait 15 minutes, then try again.', already_has_username: 'This device already has a username. Sign out first.' };
  $('claimBtn').onclick = function () {
    var email = $('email').value.trim(), pass = $('password').value, un = $('un').value.trim(), pin = $('pin').value;
    var route = gateReturn || 'home';
    $('claimBtn').disabled = true; $('cmsg').className = 'msg'; $('cmsg').textContent = 'Please wait...';
    if (!REMOTE) {
      if (gateMode === 'login') { if (!lget(US, '')) return gateErr('Demo mode needs a username. Use the New tab.'); profile = { username: lget(US, ''), has_pin: true }; }
      else { if (!/^[A-Za-z0-9._]{3,15}$/.test(un)) return gateErr('Use 3 to 15 letters, numbers, dot or underscore. We add the number for you.'); var dh = un + '_' + (1000 + Math.floor(Math.random() * 9000)); lset(US, dh); profile = { username: dh, has_pin: true }; justCreated = dh; }
      finishGate(route); $('claimBtn').disabled = false; return;
    }
    var op;
    if (gateMode === 'login') {
      if (!email || !pass) return gateErr('Enter your email and password.');
      op = authSignIn(email, pass).then(function (d) {
        storeSess(d); currentUser = d.user;
        return loadProfile().then(function (p) {
          if (!p) { profileSetup = true; setGateMode('name'); $('gateSub').textContent = 'Signed in. Choose a username and a PIN to finish.'; throw { stop: true }; }
        });
      });
    } else {
      var maxLen = gateMode === 'back' ? 20 : 15;
      if (!new RegExp('^[A-Za-z0-9._]{3,' + maxLen + '}$').test(un)) return gateErr(gateMode === 'back' ? 'Type your full username with the number, for example rjay_4821.' : 'Use 3 to 15 letters, numbers, dot or underscore. We add the number for you.');
      if (pin.length < 4 || pin.length > 20) return gateErr('The PIN must be 4 to 20 characters.');
      var needSession = function () { return sessionGet() ? Promise.resolve(null) : authSignUpAnon(); };
      var keep = function (d) { if (d) { storeSess(d); currentUser = d.user; } };
      if (gateMode === 'back') {
        op = needSession().then(keep).then(function () { return rpc('recover_username', { p_username: un, p_pin: pin }); }).then(function (res) {
          if (!res || res.ok !== true) throw { msg: RECOVER_ERR[res && res.error] || 'Could not log in. Check your username and PIN.' };
          return loadProfile();
        });
      } else if (profileSetup) {
        op = claim(un, pin);
      } else {
        op = needSession().then(keep).then(function () { return claim(un, pin); });
      }
    }
    if (gateMode === 'name') op = op.then(function () { justCreated = profile && profile.username; });
    op.then(function () { finishGate(route); })
      .catch(function (e) {
        if (e && e.stop) return;
        var ad = e && e.data ? (e.data.msg || e.data.message || '') : '';
        var t = e.msg || ad || (e.status === 400 ? 'Email or password is incorrect, or the account needs email confirmation.' : dbHint(e));
        if (/anonymous/i.test(ad) || (e.data && e.data.error_code === 'anonymous_provider_disabled')) t = 'Username login is not switched on yet. In Supabase open Authentication > Sign In / Providers and turn on "Allow anonymous sign-ins".';
        if (e && e.status === 429) t = 'Too many tries from this network. Please wait a few minutes and try again.';
        gateErr(t);
      }).then(function () { $('claimBtn').disabled = false; });
  };
  ['password', 'email', 'un', 'pin'].forEach(function (id) { $(id).onkeydown = function (e) { if (e.key === 'Enter') $('claimBtn').click(); }; });
  $('pinSave').onclick = function () {
    var v = $('pinNew').value;
    if (v.length < 4 || v.length > 20) { toast('The PIN must be 4 to 20 characters.', true); return; }
    rpc('set_pin', { p_pin: v }).then(function () { profile.has_pin = true; $('pinNew').value = ''; $('pinNudge').hidden = true; toast('PIN saved. You can now log in on another phone.'); })
      .catch(function (e) { toast(dbHint(e), true); });
  };
  $('welcomeOk').onclick = function () { $('welcome').hidden = true; };
  /* ---------- report a public post ---------- */
  var REASONS = [['hate', 'Hate or discrimination'], ['harassment', 'Bullying or harassment'], ['sexual', 'Sexual content'], ['selfharm', 'Self-harm'], ['spam', 'Spam'], ['other', 'Something else']];
  function openReport(m) {
    var box = $('reportBox'); if (!box) return;
    if (!box.hidden) { box.hidden = true; return; }
    box.innerHTML = '<p class="sub" style="margin:10px 0 8px">Why are you reporting this post? An admin will review it.</p><div class="chips" id="reasonChips">' +
      REASONS.map(function (r) { return '<button type="button" data-r="' + r[0] + '">' + esc(r[1]) + '</button>'; }).join('') + '</div><p class="msg" id="reportMsg" role="status"></p>';
    box.hidden = false;
    $('reasonChips').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      [].forEach.call($('reasonChips').children, function (x) { x.disabled = true; });
      ensureGuestSession().then(function () { return rpc('report_message', { p_message_id: m.id, p_reason: b.dataset.r, p_note: null }); }).then(function () {
        $('reportMsg').className = 'msg ok-pop'; $('reportMsg').textContent = 'Thank you. An admin will take a look.';
        var rb = $('reportBtn'); if (rb) rb.hidden = true;
      }).catch(function (err) {
        [].forEach.call($('reasonChips').children, function (x) { x.disabled = false; });
        var t = ''; try { t = JSON.parse(err.text).code || ''; } catch (x) {}
        $('reportMsg').className = 'msg err';
        $('reportMsg').textContent = t === 'PGRST202' ? 'Reporting is not switched on yet.' : (err && err.status === 401 ? 'Please open the app once more and try again.' : dbHint(err));
      });
    };
  }

  /* ---------- safety: block the sender of a private message (you never learn who it was) ---------- */
  function openBlock(m) {
    var box = $('blockBox'); if (!box) return;
    if (!box.hidden) { box.hidden = true; return; }
    box.innerHTML = '<p class="sub" style="margin:10px 0 8px">Block this sender? They will not be able to message you again. You will not see who they are.</p>' +
      '<div class="row"><button type="button" class="btn danger" id="blockYes">Block</button><button type="button" class="btn ghost" id="blockNo">Cancel</button></div><p class="msg" id="blockMsg" role="status"></p>';
    box.hidden = false;
    $('blockNo').onclick = function () { box.hidden = true; };
    $('blockYes').onclick = function () {
      $('blockYes').disabled = true;
      rpc('block_sender', { p_message_id: m.id }).then(function (res) {
        if (res && res.ok) {
          $('blockMsg').className = 'msg ok-pop'; $('blockMsg').textContent = 'Blocked. That sender cannot message you again.';
          var bb = $('blockBtn'); if (bb) bb.hidden = true; refreshBlocks();
        } else {
          $('blockMsg').className = 'msg err'; $('blockMsg').textContent = 'This message was sent before blocking existed, so it cannot be blocked. New messages can.';
          $('blockYes').disabled = false;
        }
      }).catch(function (err) {
        var c = ''; try { c = JSON.parse(err.text).code; } catch (x) {}
        $('blockMsg').className = 'msg err';
        $('blockMsg').textContent = c === 'PGRST202' ? 'Blocking is not switched on yet.' : dbHint(err);
        $('blockYes').disabled = false;
      });
    };
  }
  function refreshBlocks() {
    var t = $('blkTxt'), b = $('unblockAll'); if (!t || !REMOTE || !profile) return;
    rpc('block_count', {}).then(function (n) {
      n = Number(n) || 0;
      t.textContent = n ? 'You have blocked ' + n + (n === 1 ? ' sender' : ' senders') + '. They cannot message you, and you cannot see who they are.'
        : 'You have not blocked anyone. If a private message is hurtful, open it and tap Block sender.';
      b.hidden = !n;
    }).catch(function () { t.textContent = 'If a private message is hurtful, open it and tap Block sender or Report.'; b.hidden = true; });
  }
  /* ---------- Premium (free trial + sender hints) ---------- */
  var prem = null;
  function untilTxt(t) { try { return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); } catch (e) { return ''; } }
  function loadPremium() {
    if (!REMOTE || !profile) return Promise.resolve(null);
    return rpc('premium_status', {}).then(function (p) { prem = p; return p; }).catch(function () { prem = null; return null; })
      .then(function (p) { paintPremium(); renderViews(); injectHomeAds(); return p; });
  }
  function paintPremium() {
    var c = $('premCard'); if (!c) return;
    if (!prem) { c.hidden = true; return; }
    c.hidden = false;
    var price = prem.price ? '&#8369;' + esc(prem.price) + ' / ' + esc(prem.period_days) + ' days' : '';
    if (prem.active) {
      c.innerHTML = '<div class="prem-h"><b>Premium</b><span class="prem-tag">BETA · ' + (prem.source === 'trial' ? '3-month free trial' : 'Active') + '</span></div>' +
        '<p class="sub" style="margin:6px 0 0">' + (prem.source === 'trial' ? 'Your trial ends ' : 'Active until ') + esc(untilTxt(prem.until)) + '. Sender hints and Premium link analytics are unlocked.</p>' +
        (prem.source === 'trial' ? '<p class="sub" style="margin:8px 0 0">To keep Premium after the trial: ' + esc(prem.pay_note || '') + (price ? ' (' + price + ')' : '') + '</p>' : '');
      return;
    }
    c.innerHTML = '<div class="prem-h"><b>Premium</b><span class="prem-tag">BETA</span>' + (price ? '<span class="prem-tag">' + price + '</span>' : '') + '</div>' +
      '<p class="sub" style="margin:6px 0 10px">No ads anywhere, extra sender hints, and link analytics showing visit time, tagged platform, phone brand, and an approximate region hint. You still never see who sent a message.</p>' +
      (prem.trial_available ? '<button type="button" class="btn full" id="premTrial">Start your 3-month free trial</button>'
        : '<p class="sub" style="margin:0">' + (prem.trial_used ? 'Your one-time free trial has ended. ' : '') + esc(prem.pay_note || '') + '</p>');
    var tb = $('premTrial');
    if (tb) tb.onclick = function () {
      tb.disabled = true;
      rpc('start_trial', {}).then(function (p) { prem = p; paintPremium(); renderViews(); toast('Your free trial has started.'); })
        .catch(function (e) { tb.disabled = false; toast(dbHint(e), true); loadPremium(); });
    };
  }
  /* ---------- house ads: free users see fun promos; Premium removes every ad ---------- */
  var AD_POOL = [

    { ic: '&#10024;', t: 'Your page could look this fun', d: 'Card styles, link backgrounds, your own photos — one Customize page.', cta: 'Customize', act: 'cust' },
    { ic: '&#128279;', t: 'Your link is your secret mailbox', d: 'Share it anywhere. Songs arrive anonymously.', cta: 'Copy my link', act: 'link' },
    { ic: '&#9889;', t: 'Keep the party running', d: 'Help keep Anonymous welcoming and safe.', cta: 'Learn more', act: 'support' }
  ];
  var adTick = 0;
  function adsOn() { return !(prem && prem.active); }
  function adsenseInit() {
    if (!C.ADSENSE_ID || document.getElementById('adsense-lib')) return;
    var s = document.createElement('script');
    s.id = 'adsense-lib'; s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent('ca-' + C.ADSENSE_ID);
    document.head.appendChild(s);
  }
  function adsenseSlot() {
    return '<ins class="adsbygoogle ad-slot" style="display:block" data-ad-client="ca-' + esc(C.ADSENSE_ID) + '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
  }
  function nextAd() { adTick++; return AD_POOL[adTick % AD_POOL.length]; }
  function adCard(ad) {
    return '<div class="ad-card" role="complementary" aria-label="Sponsored">' +
      '<span class="ad-pill">AD</span><span class="ad-ic" aria-hidden="true">' + ad.ic + '</span>' +
      '<b>' + ad.t + '</b><p>' + ad.d + '</p>' +
      '<button type="button" class="btn small" data-ad="' + ad.act + '">' + ad.cta + '</button></div>';
  }
  function bindAds(root) {
    [].forEach.call((root || document).querySelectorAll('.ad-card button[data-ad]'), function (b) {
      b.onclick = function () {
        var a = b.dataset.ad;
        if (a === 'prem') {
          if (!ownerBetaVisible()) return;
          if (!profile) { tab('profile'); return; }
          tab('mybox');
          setTimeout(function () { var c = $('premCard'); if (c) { c.hidden = false; paintPremium(); c.scrollIntoView({ behavior: 'smooth', block: 'center' }); c.classList.add('prem-flash'); setTimeout(function () { c.classList.remove('prem-flash'); }, 1600); } }, 200);
        } else if (a === 'cust') { openCustom(); }
        else if (a === 'support') { openSupport(); }
        else if (a === 'link') {
          if (!profile) { tab('profile'); return; }
          var l = platformLink(profile.username, 'direct');
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(l).then(function () { toast('Your link is copied. Share it!'); });
          else toast('Copy your link from the Profile tab.', true);
        }
      };
    });
  }
  function injectFeedAds() {
    if (!adsOn()) return;
    var f = $('feed'); if (!f) return;
    if (C.ADSENSE_ID) adsenseInit();
    var cards = f.querySelectorAll('.card');
    [2, 7].forEach(function (pos) {
      if (cards.length > pos) {
        var host = document.createElement('div');
        host.innerHTML = C.ADSENSE_ID ? adsenseSlot() : adCard(nextAd());
        cards[pos - 1].after(host.firstChild);
        if (C.ADSENSE_ID) { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {} }
      }
    });
    bindAds(f);
  }
  function injectInboxAds() {
    if (!adsOn() || !profile) return;
    var m = $('mine'); if (!m) return;
    if (!m.querySelectorAll('.card').length) return;   /* keep a first-run empty inbox clean */
    m.insertAdjacentHTML('beforeend', adCard(nextAd()));
    bindAds(m);
  }
  function injectHomeAds() {
    var h = $('home'); if (!h) return;
    var old = $('homeAd'); if (old) old.remove();
    if (!adsOn()) return;
    var daily = h.querySelector('.daily');
    if (!daily) return;
    daily.insertAdjacentHTML('afterend', '<div id="homeAd">' + adCard(nextAd()) + '</div>');
    bindAds($('homeAd'));
  }

  var viewTimes = [], viewMeta = [], actEv = [];
  /* ---------- Views page (NGL-style): one button on Profile, a page of its own ---------- */
  function viewClue(t) {                    /* an honest clue: only WHEN they opened it, never who */
    var h = new Date(t).getHours();
    if (h < 5) return 'late at night';
    if (h < 11) return 'in the morning';
    if (h < 13) return 'around noon';
    if (h < 18) return 'in the afternoon';
    if (h < 22) return 'in the evening';
    return 'late at night';
  }
  function viewMetaFor(t) {
    for (var i = 0; i < viewMeta.length; i++) if (viewMeta[i].at === t) return viewMeta[i];
    return null;
  }
  function viewMetaLabel(m) {
    if (!m) return '';
    var bits = [];
    if (m.source && m.source !== 'Unknown') bits.push('via ' + m.source);
    if (m.phone_brand && m.phone_brand !== 'Unknown') bits.push(m.phone_brand);
    if (m.region_hint) bits.push(m.region_hint);
    if (Number(m.repeat_count) > 1) bits.push('likely repeat visit (' + Number(m.repeat_count) + ' from same browser signal)');
    return bits.join(' · ');
  }
  function viewAt(t) {
    try { return new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return new Date(t).toLocaleString(); }
  }
  function renderViews() {                  /* updates the topbar badge, and the page too while it is really open */
    var n = viewTimes.length, b = $('voTopN');
    if (b) { b.textContent = n; b.hidden = !n; }
    var t = $('viewsTop');
    if (t) t.hidden = !(profile && profile.username);
    /* bug fix: refresh the open page ONLY while it is visible — the old check found a leftover
       vBack inside the hidden #detail section and re-opened the page, hijacking the Back button */
    if ($('vBack') && !$('detail').hidden) openViews();
  }
  function openViews() {
    var total = profile && profile.views != null ? Number(profile.views) : 0;
    var detailsLocked = !(prem && prem.active);
    /* stats: this week, busiest time of day, days with repeat visits */
    var wkAgo = Date.now() - 7 * 864e5, week = viewTimes.filter(function (t) { return t > wkAgo; }).length;
    var bucket = {}, bn = 0, busiest = '';
    viewTimes.forEach(function (t) { var c = viewClue(t); bucket[c] = (bucket[c] || 0) + 1; if (bucket[c] > bn) { bn = bucket[c]; busiest = c; } });
    var perDay = {};
    viewTimes.forEach(function (t) { var k = new Date(t).toDateString(); (perDay[k] = perDay[k] || []).push(t); });
    var repeatDays = Object.keys(perDay).filter(function (k) { return perDay[k].length > 1; }).length;
    var chips = viewTimes.length ? '<div class="vp-chips">' +
      '<span class="vp-chip"><b>' + week + '</b> this week</span>' +
      (busiest ? '<span class="vp-chip">busiest <b>' + esc(busiest) + '</b></span>' : '') +
      (repeatDays ? '<span class="vp-chip"><b>' + repeatDays + '</b> day' + (repeatDays === 1 ? '' : 's') + ' with repeat visits</span>' : '') +
      '</div>' : '';
    /* One row per view. The old daily grouping made separate viewers look like
       one stacked entry; each row can now be opened for its own coarse clues. */
    var vrows = viewTimes.map(function (t, i) {
      var m = viewMeta[i] || {}, detail = viewMetaLabel(m);
      var detailHtml = detailsLocked ? '<div class="view-detail" data-view-detail="' + i + '" hidden>Premium is required to see the platform, phone brand, and region clue for this view.</div>' : (detail ? '<div class="view-detail" data-view-detail="' + i + '" hidden>' + esc(detail) + '</div>' : '<div class="view-detail" data-view-detail="' + i + '" hidden>Details are unavailable for this view.</div>');
      var toggle = detailsLocked ? '<button type="button" class="link view-detail-toggle" data-premium-upsell="1">Unlock details with Premium</button>' : '<button type="button" class="link view-detail-toggle" data-view-toggle="' + i + '">View details</button>';
      return '<div class="act-row"><span class="act-ic" aria-hidden="true">&#128065;</span><div><b>Someone opened your link</b><span>' + esc(viewAt(t)) + ' &middot; ' + esc(ago(t)) + ' &middot; ' + viewClue(t) + '</span>' + toggle + detailHtml + '</div></div>';
    }).join('');
    var mrows = actEv.filter(function (e) { return e.k === 'msg'; }).slice(0, 20).map(function (e) {
      return '<div class="act-row"><span class="act-ic m" aria-hidden="true">&#9993;</span><div><b>New private message</b><span>' + esc(e.s) + ' &middot; ' + esc(ago(e.t)) + '</span></div></div>';
    }).join('');
    custHome();
    $('detail').innerHTML = '<button class="back" id="vBack">&larr; Back</button>' +
      '<div class="vp-hero"><span class="vp-eye" aria-hidden="true">&#128065;</span><h2 class="hi" style="margin:12px 0 4px">Link view details</h2>' +
      '<p class="sub" style="text-align:center;margin:0">' + (viewTimes.length ? '<b>' + viewTimes.length + '</b> ' + (viewTimes.length === 1 ? 'person has' : 'people have') + ' opened it recently.' : 'Nobody yet. Share your link and views will show up here.') + '</p>' + chips + '<p class="fine" style="text-align:center;margin:8px 0 0">Premium details are approximate hints, not identity or exact location.</p></div>' +
      '<div class="act">' + (vrows || '<p class="sub" style="margin:0">No views yet.</p>') + '</div>' +
      '<button class="btn full" id="vCopy" style="margin-top:14px">&#128279; Copy my link</button>' +
      (mrows ? '<h3 class="pf-h" style="margin:18px 0 8px">New messages</h3><div class="act">' + mrows + '</div>' : '') +
      (prem && !prem.active && total > viewTimes.length ? '<div class="prem" style="margin-top:14px"><div class="prem-h"><span class="prem-tag">&#128274; Premium</span></div><p class="sub" style="margin:10px 0 0">' + (total - viewTimes.length) + ' older views are hidden. Premium unlocks your full view history.</p></div>' : '') +
      '<p class="sub safety-note" style="text-align:center;margin:14px 0 0">Views stay anonymous. You see coarse visit details, never who they are.</p>';
    SECS.forEach(function (x) { $(x).hidden = true; });
    try { if (!(history.state && history.state.t === 'detail')) history.pushState({ t: 'detail' }, ''); } catch (e) {}
    $('tabs').hidden = true; $('detail').hidden = false; window.scrollTo(0, 0);
    $('vBack').onclick = function () {
      if (history.state && history.state.t === 'detail') history.back(); else tab(cur, true);
    };
    [].forEach.call($('detail').querySelectorAll('[data-view-toggle]'), function (b) {
      b.onclick = function () {
        var row = $('detail').querySelector('[data-view-detail="' + b.dataset.viewToggle + '"]');
        if (!row) return;
        row.hidden = !row.hidden;
        b.textContent = row.hidden ? 'View details' : 'Hide details';
      };
    });
    [].forEach.call($('detail').querySelectorAll('[data-premium-upsell]'), function (b) {
      b.onclick = function () {
        tab('mybox');
        setTimeout(function () { var c = $('premCard'); if (c) { c.hidden = false; paintPremium(); c.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 120);
      };
    });
    var vcb = $('vCopy');
    if (vcb) vcb.onclick = function () {
      var u = profile && profile.username; if (!u) return;
      var l = platformLink(u, 'direct');
      var ok = function () { toast('Your link is copied. Share it!'); };
      var legacy = function () { try { var t = document.createElement('textarea'); t.value = l; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); document.body.removeChild(t); } catch (e) {} };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(l).then(ok, function () { legacy(); ok(); });
      else { legacy(); ok(); }
    };
  }
  if ($('viewsTop')) $('viewsTop').onclick = openViews;

  /* ---------- customize page: both editors live on one page, off the profile ---------- */
  function custHome() {
    var w = $('customWrap');
    if (!w) return;
    /* if the editors were left inside #detail (hidden), move them back to their home */
    [].forEach.call(document.querySelectorAll('#detail .pf-cust'), function (x) { w.appendChild(x); });
  }
  function openCustom() {
    if (!profile) { tab('profile', true); return; }
    custHome();
    $('detail').innerHTML = '<button class="back" id="cBack">&larr; Back</button>' +
      '<div class="vp-hero"><span class="vp-eye" aria-hidden="true">&#127912;</span><h2 class="hi" style="margin:12px 0 4px">Customize your look</h2>' +
      '<p class="sub" style="text-align:center;margin:0">Your message card and your link page, together on one page.</p></div>' +
      '<div id="custMount"></div>';
    var m = $('custMount'), w = $('customWrap');
    while (w && w.firstChild) m.appendChild(w.firstChild);
    SECS.forEach(function (x) { $(x).hidden = true; });
    try { if (!(history.state && history.state.t === 'detail')) history.pushState({ t: 'detail' }, ''); } catch (e) {}
    $('tabs').hidden = true; $('detail').hidden = false; window.scrollTo(0, 0);
    $('cBack').onclick = function () {
      custHome();
      if (history.state && history.state.t === 'detail') history.back(); else tab(cur, true);
    };
  }
  function loadActivity(msgs) {
    if (!REMOTE) return;
    var ev = msgs.filter(function (m) { return m.t; }).map(function (m) { return { t: m.t, k: 'msg', s: m.song, a: m.artist }; });
    rpc('my_recent_views', {}).catch(function () { return []; }).then(function (vs) {
      viewMeta = (vs || []).map(function (v) {
        if (typeof v === 'string') return { at: Date.parse(v) };
        return { at: Date.parse(v && v.at), source: v && v.source, phone_brand: v && v.phone_brand, region_hint: v && v.region_hint, repeat_count: v && v.repeat_count };
      }).filter(function (v) { return !!v.at; }).sort(function (a, b) { return b.at - a.at; });
      viewTimes = viewMeta.map(function (v) { return v.at; });
      viewMeta.forEach(function (v) { ev.push({ t: v.at, k: 'view' }); });
      ev.sort(function (a, b) { return b.t - a.t; });
      actEv = ev;
      renderViews();
    });
  }
  $('unblockAll').onclick = function () {
    if (!window.confirm('Unblock everyone? Blocked senders will be able to message you again.')) return;
    rpc('unblock_all', {}).then(function () { toast('Everyone is unblocked.'); refreshBlocks(); }).catch(function (e) { toast(dbHint(e), true); });
  };

  /* ---------- sender hints (private messages): a random tag, never a name, place or device ---------- */
  function loadHints(m) {
    var box = $('hintBox'); if (!box) return;
    rpc('message_hints', { p_message_id: m.id }).then(function (h) {
      if (!h || !h.tag || !$('hintBox')) return;
      var row = function (k, v) { return '<div class="hint-row"><span>' + k + '</span><b>' + v + '</b></div>'; };
      var html = '<h3>Sender hints</h3>' + row('Sender tag', esc(h.tag));
      if (h.premium) {
        html += row('Messages from this tag', esc(h.count)) + row('Sent in the', esc(h.time_of_day));
        if (h.count > 1) html += row('First message', esc(ago(Date.parse(h.first_at))));
      }
      box.innerHTML = html; box.hidden = false;
    }).catch(function () {});
  }

  function commentTimeLabel(value) {
    var time = Date.parse(value || '');
    return Number.isFinite(time) ? new Date(time).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  }
  function renderPublicComments(parentId, rows) {
    var section = $('publicComments'), box = $('commentList');
    if (!section || !box || section.dataset.parent !== String(parentId)) return;
    rows = Array.isArray(rows) ? rows : [];
    $('commentCount').textContent = rows.length ? ' (' + rows.length + ')' : '';
    box.innerHTML = rows.length ? rows.map(function (row) {
      var stamp = commentTimeLabel(row.created_at);
      var remove = row.can_delete === true ? '<button type="button" class="comment-delete" aria-label="Hold to delete this comment">Hold to delete</button>' : '';
      return '<article class="comment-item" data-comment-id="' + esc(row.id) + '"><div class="comment-meta"><b>Anonymous</b><span class="comment-meta-actions">' + remove + (stamp ? '<time datetime="' + esc(row.created_at) + '">' + esc(stamp) + '</time>' : '') + '</span></div><p>' + esc(row.body || '') + '</p></article>';
    }).join('') : '<p class="sub comment-empty">No comments yet. Start the conversation.</p>';
  }
  function loadPublicComments(parentId) {
    var section = $('publicComments'), box = $('commentList');
    if (!section || !box) return;
    section.dataset.parent = String(parentId);
    box.innerHTML = '<p class="sub">Loading comments…</p>';
    if (!REMOTE) {
      renderPublicComments(parentId, lget('anon-comments-' + parentId, []));
      return;
    }
    rpc('list_public_post_comments', { p_parent_message_id: parentId }).then(function (rows) {
      renderPublicComments(parentId, rows);
    }).catch(function () {
      if ($('publicComments') && $('publicComments').dataset.parent === String(parentId)) $('commentList').innerHTML = '<p class="sub">Comments are unavailable right now. Please try again.</p>';
    });
  }
  function openComments(parentId) {
    var section = $('publicComments'); if (!section) return;
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var field = $('commentBody');
    if (profile && field) setTimeout(function () { field.focus({ preventScroll: true }); }, 180);
  }
  function showCommentClaim(parentId) {
    pendingCommentPost = String(parentId);
    tab('profile');
  }
  function submitPublicComment(parentId) {
    var field = $('commentBody'), button = $('postComment'), message = $('commentMessage');
    if (!profile || !profile.username) { showCommentClaim(parentId); return; }
    var body = field ? field.value.trim() : '';
    if (!body) { if (message) { message.className = 'msg err'; message.textContent = 'Write a comment first.'; } return; }
    if (body.length > 800) { if (message) { message.className = 'msg err'; message.textContent = 'Comments can be up to 800 characters.'; } return; }
    if (button) button.disabled = true;
    if (message) { message.className = 'msg'; message.textContent = 'Posting anonymously…'; }
    var save;
    if (REMOTE) save = rpc('add_public_post_comment', { p_message_id: parentId, p_body: body });
    else {
      var local = lget('anon-comments-' + parentId, []);
      local.push({ id: 'l' + Date.now(), parent_message_id: parentId, body: body, created_at: new Date().toISOString(), can_delete: true });
      lset('anon-comments-' + parentId, local.slice(-200));
      save = Promise.resolve();
    }
    save.then(function () {
      if (field) field.value = '';
      if (message) { message.className = 'msg ok-pop'; message.textContent = 'Comment posted as Anonymous.'; }
      loadPublicComments(parentId);
    }).catch(function (err) {
      var raw = String(err && (err.text || err.msg) || '');
      if (/claim_required/i.test(raw)) { showCommentClaim(parentId); return; }
      if (message) { message.className = 'msg err'; message.textContent = dbHint(err); }
      }).then(function () { if (button) button.disabled = false; });
  }

  function deletePublicComment(commentId, parentId) {
    if (!commentId || !parentId) return;
    if (!window.confirm('Delete this comment? This cannot be undone.')) return;
    var save;
    if (REMOTE) save = rpc('delete_public_post_comment', { p_comment_id: commentId });
    else {
      var local = lget('anon-comments-' + parentId, []);
      lset('anon-comments-' + parentId, local.filter(function (row) { return String(row.id) !== String(commentId); }));
      save = Promise.resolve(true);
    }
    save.then(function (ok) {
      if (REMOTE && ok === false) throw { msg: 'That comment is no longer available or you do not own it.' };
      toast('Comment deleted.');
      loadPublicComments(parentId);
    }).catch(function (err) { toast((err && err.msg) || 'Could not delete that comment.', true); });
  }

  var commentHoldTimer = null, commentHoldTarget = null;
  function cancelCommentHold() {
    if (commentHoldTimer) clearTimeout(commentHoldTimer);
    commentHoldTimer = null; commentHoldTarget = null;
  }
  document.addEventListener('pointerdown', function (e) {
    var button = e.target.closest && e.target.closest('.comment-delete');
    if (!button) return;
    var item = button.closest('.comment-item'), section = button.closest('.comments-section');
    if (!item || !section || !section.dataset.parent) return;
    cancelCommentHold();
    commentHoldTarget = { button: button, item: item, parentId: section.dataset.parent };
    commentHoldTimer = setTimeout(function () {
      var target = commentHoldTarget;
      cancelCommentHold();
      if (!target) return;
      target.button.classList.add('held');
      deletePublicComment(target.item.dataset.commentId, target.parentId);
    }, 650);
  });
  document.addEventListener('pointerup', cancelCommentHold);
  document.addEventListener('pointercancel', cancelCommentHold);
  document.addEventListener('pointerleave', cancelCommentHold);
  document.addEventListener('contextmenu', function (e) {
    if (e.target.closest && e.target.closest('.comment-delete')) e.preventDefault();
  });

  /* ---------- detail view ---------- */
  function openD(id) {
    var m = cache[id]; if (!m) return;
    var hex = /^#[0-9a-f]{3,8}$/i.test(m.color), https = /^https:\/\//.test(m.color), col = hex ? m.color : '#27424F';
    var big = https ? '<img class="bigart" alt="" src="' + esc(m.color.replace('100x100', '600x600')) + '">' : '<span class="bigart" data-q="' + esc(m.song + ' ' + m.artist) + '" style="background:' + col + '"></span>';
    var isPublic = m.type === 'public' || m.ex;
    var isPrivateIn = m.type === 'direct' && !m.bot && !m.ex && isUuid(m.id) && REMOTE && !!profile;
    var canComment = isPublic && !m.ex && !m.bot && (isUuid(m.id) || !REMOTE);
    var sealed = !!m.open_style && !m.ex;
    var imageBucket = m.type === 'public' ? 'public-card-pics' : 'msg-pics';
    var imageHtml = m.image ? (/^https:\/\//.test(m.image)
      ? '<img class="detail-photo" alt="Photo attached to this message" loading="lazy" referrerpolicy="no-referrer" src="' + esc(m.image) + '">'
      : '<img class="detail-photo" alt="Photo attached to this message" loading="lazy" style="display:none" data-mediabucket="' + imageBucket + '" data-mediapath="' + esc(m.image) + '">') : '';
    var voiceHtml = m.voice ? '<div class="lvoice"><button type="button" class="btn ghost" id="lvoiceBtn">\u25B6 Play voice message</button></div>' : '';
    var subTxt = m.bot ? 'A song picked by the Anonymous bot.' :
      (m.type === 'direct' ? 'Someone sent you a song. They want you to hear this one.' : 'An anonymous note on Browse.') + (m.t && !m.ex ? ' ' + ago(m.t) + '.' : '');
    custHome();
    var detailTitle = isPublic ? 'A note for ' : 'A song for ';
    $('detail').innerHTML = '<button class="back" id="back">&larr; Back</button><h2 class="hi">' + detailTitle + esc(m.to) + '</h2>' +
      '<p class="sub" style="text-align:center">' + subTxt + '</p>' +
      '<div class="dstage" id="dstage"><div class="dcard">' + big +
      '<div class="dinfo"><b>' + esc(m.song) + '</b><span>' + esc(m.artist) + '</span></div>' + pbtn(m, ' circle') + '</div>' +
      '<p class="sub" style="text-align:center;margin-top:22px">Also, here is a message from the sender:</p>' +
      (sealed
        ? '<div class="lwrap" data-os="' + esc(m.open_style) + '" id="lwrap" role="button" tabindex="0" aria-label="Open the message"><div class="lbody" id="lbody"><p class="hand">' + esc(m.text) + '</p>' + imageHtml + voiceHtml + '</div><div class="lhint" id="lhint">Tap to open &#128231;</div></div>'
        : '<p class="hand">' + esc(m.text) + '</p>' + imageHtml + voiceHtml) + '</div>' +
      (isPublic && !m.ex && isUuid(m.id) ? '<div class="react-bar">' + reactBar(m) + '</div>' : '') +
      '<div class="recipient-actions"><button type="button" class="btn full reply-btn" id="replySong">' + (canComment ? 'View comments' : isPrivateIn ? 'Reply privately with a song' : 'Reply with a song') + '</button>' +
      '<button type="button" class="btn ghost full share-btn" id="shareCard">Share as image</button>' + '</div>' +
      (canComment ? '<section class="comments-section" id="publicComments" aria-labelledby="commentHeading"><h3 id="commentHeading">Comments<span id="commentCount"></span></h3><p class="sub">Comments are public and shown as Anonymous. Your claimed username will not be shown.</p><div id="commentList" aria-live="polite"><p class="sub">Loading comments…</p></div>' +
        (profile ? '<div class="comment-compose"><label for="commentBody">Add a comment</label><textarea id="commentBody" maxlength="800" rows="3" placeholder="Write a comment…"></textarea><button type="button" class="btn" id="postComment">Post comment</button><p class="msg" id="commentMessage" role="status"></p></div>' : '<button type="button" class="btn" id="commentClaim">Claim a username to comment</button><p class="sub comment-note">Claiming is required to comment; readers will only see “Anonymous.”</p>') + '</section>' : '') +
      (isPublic && !m.ex && !m.bot && isUuid(m.id) && REMOTE ? '<button type="button" class="link report-link" id="reportBtn">Report this post</button><div id="reportBox" class="report-box" hidden></div>' : '') +
      (isPrivateIn ? '<section class="hints" id="hintBox" hidden></section>' : '') +
      (isPrivateIn ? '<section class="safety"><h3>Safety</h3>' +
        '<button type="button" class="srow" id="reportBtn"><span class="sic" aria-hidden="true">!</span><span>Report this message</span><i aria-hidden="true">&rsaquo;</i></button><div id="reportBox" class="report-box" hidden></div>' +
        '<button type="button" class="srow bad" id="blockBtn"><span class="sic" aria-hidden="true">&#8856;</span><span>Block sender</span><i aria-hidden="true">&rsaquo;</i></button><div id="blockBox" class="report-box" hidden></div>' +
        '<p class="sub safety-note">Other users can never see who sent this, and the app does not show sender names. The sender tag is a random code, not a name. For safety, the service keeps a private record used only for blocking and abuse prevention, which only the site operator can access. If you report it, an admin can read this message.</p></section>' : '');
    SECS.forEach(function (x) { $(x).hidden = true; });
    try { history.pushState({ t: 'detail', messageId: String(id) }, '', messageRouteHash(id)); } catch (e) {}
    $('tabs').hidden = true; $('detail').hidden = false; window.scrollTo(0, 0); hydrateArt();
    if (sealed) {
      var lw = $('lwrap');
      if (lw) {
        var doOpen = function () {
          if (lw.classList.contains('open')) return;
          lw.classList.add('open');
          var h = $('lhint'); if (h) h.hidden = true;
          try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) {}
          if (isPrivateIn && isUuid(m.id) && !m.opened) { m.opened = new Date().toISOString(); rpc('mark_message_opened', { p_message_id: m.id }).catch(function () {}); }
        };
        lw.onclick = doOpen;
        lw.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); doOpen(); } };
        if (m.open_style === 'classic') setTimeout(doOpen, 600);   /* Classic: bumubukas mag-isa */
      }
    }
    hydrateMedia($('detail'));
    if (canComment) loadPublicComments(m.id);
    if ($('lvoiceBtn')) {
      var vAu = null;
      $('lvoiceBtn').onclick = function () {
        var btn = $('lvoiceBtn');
        if (vAu) {
          if (vAu.paused) { vAu.play().catch(function () {}); btn.textContent = '\u23F8 Pause'; }
          else { vAu.pause(); btn.textContent = '\u25B6 Play voice message'; }
          return;
        }
        btn.disabled = true; btn.textContent = 'Loading...';
        getMediaUrl('msg-voice', m.voice).then(function (u) {
          vAu = new Audio(u);
          vAu.onended = function () { btn.textContent = '\u25B6 Play voice message'; };
          btn.disabled = false; btn.textContent = '\u23F8 Pause';
          vAu.play().catch(function () {});
        }).catch(function () {
          btn.disabled = false; btn.textContent = '\u25B6 Play voice message';
          toast('Voice message is not available right now.', true);
        });
      };
    }
    function stageStyle() {
      var st = $('dstage'); if (!st) return;
      var c = styleFor(m) || recCards[nameKey(m)] || (isSentHere(m) && profile && profile.card) || null, cls = c ? csClass(c) : '';
      if (st.dataset.cs && st.dataset.cs !== cls) st.classList.remove(st.dataset.cs, 'has-style');
      if (cls) { st.classList.add(cls, 'has-style'); st.dataset.cs = cls; } else { st.classList.remove('has-style'); delete st.dataset.cs; }
      applyDetailBackground(cls, c);
    }
    stageStyle();
    if (m.cardId && !(m.cardId in cardStore)) loadCardStyles([m.cardId]).then(stageStyle);
    if (isPublic && !m.ex && isUuid(m.id)) {
      loadReactions([m.id]).then(function () { paintReacts(m.id); });
    }
    if (isPrivateIn) loadHints(m);
    if ($('reportBtn')) $('reportBtn').onclick = function () { openReport(m); };
    if ($('blockBtn')) $('blockBtn').onclick = function () { openBlock(m); };
    $('shareCard').onclick = function () { shareCard(m, $('shareCard')); };
    $('back').onclick = function () {
      au.pause(); rst(); closeReactPicker();
      if (history.state && history.state.t === 'detail') history.back(); else { history.replaceState({ t: 'home' }, '', location.pathname + location.search); tab(cur, true); }
    };
    $('replySong').onclick = function () {
      if (canComment) { openComments(m.id); return; }
      replyParent = (isPublic && !m.ex && isUuid(m.id)) ? m.id : null;
      replyPrivate = !isPublic && isPrivateIn && !m.bot && !m.ex;
      syncPostOptionsVisibility();
      var seed = isPublic
        ? ('Replying to an anonymous note about “' + m.song + '”. ')
        : ('Someone sent me “' + m.song + '”. This reply goes straight to their Inbox. ');
      tab('submit');
      $('to').value = m.to || 'someone';
      $('text').value = seed; updCount();
      /* no toast — it covers the keyboard; the prefilled text already explains */
      setTimeout(function () { $('text').focus(); }, 50);
    };
    if ($('commentClaim')) $('commentClaim').onclick = function () { showCommentClaim(m.id); };
    if ($('postComment')) $('postComment').onclick = function () { submitPublicComment(m.id); };
  }

  /* Reactions: one tap on any emoji. Tap your own again to take it back. */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.react-btn'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var mid = b.dataset.mid, em = b.dataset.e;
    doReact(mid, em).then(function () {
      var nb = document.querySelector('.reacts[data-mid="' + mid + '"] .react-btn.on[data-e="' + em + '"]');
      if (nb) nb.classList.add('pop');
    });
  }, true);
  document.addEventListener('click', function (e) {
    var pick = e.target.closest('.react-pick-btn');
    if (pick) {
      e.preventDefault();
      e.stopPropagation();
      var mid = pick.closest('.react-picker') && pick.closest('.react-picker').getAttribute('data-mid');
      closeReactPicker();
      doReact(mid, pick.getAttribute('data-emoji'));
      return;
    }
    if (e.target.closest('.react-picker')) return;
    if (!e.target.closest('.react-main')) closeReactPicker();
    var more = e.target.closest('.see-more');
    if (more) {
      e.preventDefault();
      e.stopPropagation();
      var copy = more.closest('.message-copy');
      if (!copy) return;
      var expanded = copy.classList.toggle('expanded');
      more.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      more.textContent = expanded ? 'Show less' : 'See more';
      return;
    }
    if (e.target.closest('.archive-btn')) { e.preventDefault(); e.stopPropagation(); var aid=e.target.closest('.archive-btn').dataset.archive; lset('anon-archived', lget('anon-archived',[]).concat([aid]).slice(-200)); lastInbox=lastInbox.filter(function(m){return m.id!==aid}); renderInbox(); return; }
    if (e.target.closest('.play,a,.react-btn,.reacts,.react-picker,.reply-btn,.share-btn,.play-pick,.archive-btn')) return;
    var c = e.target.closest('.card[data-id]'); if (c) openD(c.dataset.id);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (!e.target.closest) return;
    if (e.target.closest('.reacts')) return;
    if (e.target.closest('button,a,input,textarea,select,[contenteditable="true"]')) return;
    var c = e.target.closest('.card[role="button"][data-id]');
    if (!c) return;
    e.preventDefault();
    openD(c.dataset.id);
  });

  /* ---------- player (30s iTunes preview) ---------- */
  var au = new Audio(), pb = null;
  function rst() {
    if (pb) {
      if (pb.classList.contains('circle') || pb.classList.contains('play-pick')) pb.innerHTML = I_PLAY;
      else pb.innerHTML = I_PLAY + 'Play';
      pb = null;
    }
  }
  au.onloadedmetadata = function () {
    if (pick && pb && pb.classList.contains('play-pick') && Number.isFinite(au.duration) && au.duration > 0) {
      pick[6] = Math.min(SEGMENT_MAX, au.duration);
      normalizePickSegment();
      au._segmentEnd = pick[5];
      paintSegmentUI();
    }
  };
  au.onended = function () { au._segmentEnd = null; rst(); };
  au.ontimeupdate = function () {
    if (pick && pb && pb.classList.contains('play-pick')) paintSegmentUI();
    if (au._segmentEnd != null && au.currentTime >= au._segmentEnd - .03) { au.pause(); au.currentTime = au._segmentEnd; au._segmentEnd = null; rst(); }
  };
  au.onerror = function () { if (pb && pb.dataset) { delete pb.dataset.src; } rst(); };
  /* iOS Safari: the first play() must happen inside a real tap or it is blocked.
     One silent blip on the very first touch unlocks audio for all previews. */
  var SILENT_WAV = 'UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';
  document.addEventListener('touchend', function () {
    try {
      au.src = 'data:audio/wav;base64,' + SILENT_WAV;
      au.play().then(function () { if (String(au.src).indexOf('data:audio') === 0) { au.pause(); au.currentTime = 0; } }).catch(function () {});
    } catch (e) {}
  }, { once: true, passive: true });
  function playAudioSegment(u, start, end, b, circle) {
    start = Math.max(0, Number(start) || 0); end = Math.min(SEGMENT_MAX, Number(end) || 30);
    if (end <= start) { start = 0; end = 30; }
    au.src = u; au._segmentEnd = end;
    try { au.currentTime = start; } catch (e) {}
    return au.play().then(function () { if (b) b.innerHTML = circle ? I_PAUSE : I_PAUSE + 'Pause'; });
  }
  function getSrc(b) {
    if (b.dataset.src) return Promise.resolve(b.dataset.src);
    var pv = function (d) { return d && d.results && d.results[0] && d.results[0].previewUrl; };
    return itunes(b.dataset.q, 1, 'PH').then(function (d) {
      var u = pv(d); if (u) return u;
      return itunes(b.dataset.q, 1, 'US').then(function (d2) { var u2 = pv(d2); if (!u2) throw 0; return u2; });
    }).then(function (u) { b.dataset.src = u; return u; });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.play'); if (!b) return;
    var c = b.classList.contains('circle');
    if (b.dataset.fail) { window.open('https://open.spotify.com/search/' + encodeURIComponent(b.dataset.q), '_blank', 'noopener'); return; }
    if (pb === b) { au.pause(); rst(); return; }
    rst(); pb = b; b.innerHTML = c ? I_SPIN : I_SPIN + 'Loading...';
    getSrc(b).then(function (u) { return playAudioSegment(u, b.dataset.start, b.dataset.end, b, c); })
      .catch(function (err) {
        if (err && err.name === 'NotAllowedError') { rst(); if (c) toast('Tap Play to start the song.', true); return; }
        b.dataset.fail = '1'; b.innerHTML = c ? I_OPEN : 'Open in Spotify'; pb = null;
        if (c) toast('Song preview unavailable. Tap again to open it in Spotify.', true);
      });
  });

  /* ---------- home: hero + drifting rows of notes ---------- */
  var EX = [["lyra", "you still live in my playlists, pasensya na", "Heather", "Conan Gray"], ["kinan", "i hope your day is as soft as this song", "Sana", "I Belong to the Zoo"], ["jensen", "kadang i wish i said it sooner, pero eto na", "Tingin", "Cup of Joe, Janine"], ["mil", "you were my safe place, even when we drifted", "Lucky", "Jason Mraz, Colbie Caillat"], ["rey", "no goodbyes, tapi salamat pa rin", "Perfect", "Ed Sheeran"], ["ana", "this one is for the quiet days with you", "Binibini", "Zack Tabudlo"]];
  function exMsg(i) { return { id: 'ex' + i, to: EX[i][0], key: EX[i][0], text: EX[i][1], song: EX[i][2], artist: EX[i][3], color: '#2C3E75', prev: '', ex: true, t: 0 }; }
  function mqRow(list, rev) {
    var h = list.map(function (m) { return cardH(m, false); }).join('');
    return '<div class="mq"><div class="track' + (rev ? ' rev' : '') + '" style="animation-duration:' + (list.length * 8) + 's">' + h + h + '</div></div>';
  }
  function loadHome() {
    fetchMsgs('').catch(function () { return []; }).then(function (a) {
      var all = a.slice(0, 30);
      for (var i = 0; all.length < 6 && i < EX.length; i++) all.push(exMsg(i));
      all.forEach(function (m) { cache[m.id] = m; });
      var rows = [[], [], []];
      all.forEach(function (m, i) { rows[i % 3].push(m); });
      rows = rows.map(function (r) { while (r.length < 4) r = r.concat(r); return r; });
      $('mqs').innerHTML = mqRow(rows[0], false) + mqRow(rows[1], true) + mqRow(rows[2], false); hydrateArt();
    });
  }
  /* History keeps only the last 7 days on this device */
  var HISTORY_DAYS = 7;
  function pruneHistory() {
    var cutoff = Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000;
    var all = lget(SENT, []);
    var kept = all.filter(function (m) {
      var t = m && m.t;
      if (!t) return false;
      if (typeof t === 'string') t = Date.parse(t) || 0;
      return t >= cutoff;
    });
    if (kept.length !== all.length) lset(SENT, kept);
    return kept;
  }
  function showHistory() {
    var list = pruneHistory();
    show($('hlist'), list, 'Nothing sent from this device in the last 7 days.', false);
    var hs = $('hstats');
    if (!list.length) { hs.hidden = true; return; }
    var pub = list.filter(function (m) { return m.type === 'public'; }).length;
    function paint(react) {
      hs.innerHTML = '<div><b>' + list.length + '</b><span>sent this week</span></div><div><b>' + pub + '</b><span>on Browse</span></div><div><b>' + (list.length - pub) + '</b><span>private</span></div>' +
        (react != null ? '<div class="hot"><b>' + react + '</b><span>reactions on your posts</span></div>' : '');
      hs.hidden = false;
    }
    paint(null);
    /* v17.0: Opened receipts para sa mga private na padala */
    if (REMOTE && list.some(function (m) { return m.type === 'direct' && isUuid(m.id); })) {
      rpc('get_my_sent_receipts', {}).then(function (rc) {
        var set = {}; (rc || []).forEach(function (r) { set[String(r.message_id)] = true; });
        var opened = list.filter(function (m) { return m.type === 'direct' && isUuid(m.id) && set[m.id]; }).length;
        if (opened && cur === 'history') { var el = $('hstats'); if (el && el.innerHTML && !el.hidden) el.innerHTML += '<div class="hot"><b>' + opened + '</b><span>opened \u2713</span></div>'; }
      }).catch(function () {});
    }
    var ids = list.filter(function (m) { return m.type === 'public' && isUuid(m.id); }).map(function (m) { return m.id; });
    if (ids.length) loadReactions(ids).then(function () {
      var n = 0; ids.forEach(function (id) { n += reactTotal(reactCache[id]); });
      if (cur === 'history') paint(n);
    });
  }
  document.addEventListener('click', function (e) { var g = e.target.closest('[data-go]'); if (g) tab(g.dataset.go); });
  $('homeLink').onclick = function () { tab('home'); };
  $('homeLink').onkeydown = function (e) { if (e.key === 'Enter') tab('home'); };

  /* ---------- small helpers: toast + anon headers ---------- */
  var toastT;
  function toast(msg, bad) {
    var t = $('toast'); t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3500);
  }
  function fnHeaders() {
    var se = sessionGet(), h = { 'Content-Type': 'application/json', apikey: C.SUPABASE_KEY };
    if (se && se.access_token) h.Authorization = 'Bearer ' + se.access_token;
    else if (/^eyJ/.test(C.SUPABASE_KEY)) h.Authorization = 'Bearer ' + C.SUPABASE_KEY;
    return h;
  }
  var STATUS = { pending: 'Pending', in_progress: 'In progress', resolved: 'Resolved', draft: 'Draft', approved: 'Approved', archived: 'Archived' };
  function when(t) { try { return new Date(t).toLocaleString(); } catch (e) { return ''; } }

  /* ---------- support chat (public) ---------- */
  var chat = [], TIX = 'anon-tickets', busy = false;
  var CRISIS_TXT = C.CRISIS_TEXT || 'If you may be in danger, please reach out right now: call 911, or the NCMH Crisis Hotline at 1553 (mobile 0917-899-8727), or Hopeline at 0917-558-4673 (2919 is toll-free for Globe/TM). You can also tell a trusted adult near you.';
  function bub(role, text) { var d = document.createElement('div'); d.className = 'b ' + role; d.textContent = text; $('chatlog').appendChild(d); $('chatlog').scrollTop = 1e9; }
  function setBusy(b) { busy = b; $('chatsend').disabled = b; var t = $('typing'); if (t) { t.hidden = !b; if (b) $('chatlog').scrollTop = 1e9; } }
  function mySummary() {
    var u = chat.filter(function (m) { return m.role === 'user'; }).map(function (m) { return m.content; }).slice(-3).join(' ');
    return u.slice(0, 600);
  }
  function songChip(sg) {
    if (!sg || !sg.title) return;
    var q = encodeURIComponent(sg.title + ' ' + (sg.artist || '')), d = document.createElement('a');
    d.className = 'songchip'; d.target = '_blank'; d.rel = 'noopener'; d.href = 'https://open.spotify.com/search/' + q;
    d.textContent = 'Try listening: ' + String(sg.title).slice(0, 60) + (sg.artist ? ' by ' + String(sg.artist).slice(0, 40) : '');
    $('chatlog').appendChild(d); $('chatlog').scrollTop = 1e9;
  }
  var CHAT_ERR = {
    slow_down: 'You are sending messages quickly. Take a breath and try again in a minute.',
    busy: 'Support Buddy is resting for today because many people used it. You can still send your concern to a real person with the link below.',
    paused: 'Support Buddy is taking a break right now. You can still send your concern to a real person with the link below, and the admin team will read it.',
    not_configured: 'The AI helper is not switched on yet. You can still send your concern to a real person with the link below.'
  };
  function sendChat(text) {
    var t = (typeof text === 'string' ? text : $('chatin').value).trim(); if (!t || busy) return;
    $('chatin').value = ''; $('chips').hidden = true; bub('me', t); chat.push({ role: 'user', content: t });
    if (!REMOTE) { bub('bot', 'The support chat needs the online database. Add your keys in config.js.'); return; }
    setBusy(true);
    /* admin can pause the AI chat (Maintenance Center). Check right now so it takes effect immediately; if the check fails, carry on. */
    api('settings?select=value&key=eq.chat_paused').catch(function () { return []; }).then(function (rows) {
      if (rows && rows[0] && rows[0].value === 'true') { var pe = { error: 'paused' }; throw pe; }
    }).then(function () { return fresh(); }).then(function () { return fetch(C.SUPABASE_URL + '/functions/v1/' + (C.CHAT_FUNCTION || 'support-chat'), { method: 'POST', headers: fnHeaders(), body: JSON.stringify({ messages: chat.slice(-20) }) }); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw { error: d && d.error, status: r.status, msg: d && (d.message || d.msg) }; return d; }); })
      .then(function (d) {
        chat.push({ role: 'assistant', content: d.reply }); bub('bot', d.reply); songChip(d.song);
        if (d.crisis) { $('crisisBox').textContent = CRISIS_TXT; $('crisisBox').hidden = false; }
        if (d.escalate) askConsent(d.summary || mySummary());
      })
      .catch(function (e) {
        if (e && e.error === 'paused' && /(kill myself|suicid|end my life|want to die|self[- ]?harm|hurt myself|magpakamatay|mamatay|mag[- ]?suicide|saktan ang sarili)/i.test(t)) { $('crisisBox').textContent = CRISIS_TXT; $('crisisBox').hidden = false; }
        bub('bot', (e && CHAT_ERR[e.error]) || ('I could not answer just now. Please try again in a moment, or send your concern to a real person with the link below.  [code: ' + ((e && (e.error || e.status || e.msg || e.message)) || '?') + ']'));
      }).then(function () { setBusy(false); });
  }
  function newChat() {
    chat = []; $('chatlog').innerHTML = ''; $('crisisBox').hidden = true; $('consent').hidden = true; $('chips').hidden = false;
    bub('bot', 'Hi, I am Support Buddy. I am an AI, not a therapist, so I can listen and share ideas, but I cannot diagnose or replace a real person. Heads up: to reply, what you type here is sent to an external AI service (Anthropic), so please do not share secrets like passwords. What is on your mind today?');
  }
  function askConsent(summary) {
    var c = $('consent'); c.hidden = false;
    c.innerHTML = '<b>Send this to the admin team?</b><p class="sub" style="margin:4px 0 8px">Only the text below will be shared, nothing else from this chat. Edit it if you like. It is not linked to your username.</p>' +
      '<textarea id="csum" maxlength="1500"></textarea><div class="row" style="margin-top:10px"><button class="btn" id="cyes">Yes, send it</button><button class="btn ghost" id="cno">No, keep it private</button></div>';
    $('csum').value = summary || '';
    $('cno').onclick = function () { c.hidden = true; bub('bot', 'Okay, nothing was shared. We can keep talking whenever you want.'); };
    $('cyes').onclick = function () {
      var txt = $('csum').value.trim(); if (txt.length < 5) { toast('Write a few words about your concern first.', true); return; }
      $('cyes').disabled = true;
      api('rpc/create_ticket', { method: 'POST', body: JSON.stringify({ p_summary: txt, p_consent: true, p_key: deviceKey() }) }).then(function (r) {
        var a = lget(TIX, []); a.unshift({ no: r.ticket_no, code: r.code }); lset(TIX, a.slice(0, 20));
        c.hidden = true; bub('bot', 'Done. Your request #' + r.ticket_no + ' was sent to the admin team and is waiting for a reply. I cannot tell when someone will answer, but you can check below anytime.');
        refreshTix();
      }).catch(function (e) { $('cyes').disabled = false; toast(dbHint(e), true); });
    };
  }
  function refreshTix() {
    var a = lget(TIX, []); $('mytix').hidden = !a.length; if (!a.length || !REMOTE) return;
    Promise.all(a.map(function (t) { return api('rpc/ticket_status', { method: 'POST', body: JSON.stringify({ p_code: t.code }) }).catch(function () { return null; }); })).then(function (rs) {
      $('tixlist').innerHTML = rs.map(function (r, i) {
        if (!r) return '<p class="sub">Request #' + esc(a[i].no) + ': not found (it may have been deleted).</p>';
        return '<div class="tix"><b>Request #' + r.ticket_no + '</b> <span class="chip s-' + esc(r.status) + '">' + esc(STATUS[r.status]) + '</span>' +
          (r.admin_response ? '<p class="quote"><b>Reply from admin:</b> ' + esc(r.admin_response) + '</p>' : '<p class="sub" style="margin:6px 0 0">No reply yet.</p>') + '</div>';
      }).join('');
    });
  }
  $('chatsend').onclick = function () { sendChat(); };
  $('newchat').onclick = newChat;
  $('chips').onclick = function (e) { var b = e.target.closest('button'); if (b) sendChat(b.textContent); };
  $('chatin').onkeydown = function (e) { if (e.key === 'Enter') sendChat(); };
  $('human').onclick = function () { askConsent(mySummary()); };
  $('tixrefresh').onclick = refreshTix;
  newChat();

  /* ---------- boot ---------- */
  var h = location.hash.match(/(?:^#|&)to=([^&]+)/), redirecting = false;
  if (h) { redirecting = true; location.replace('send.html?to=' + h[1]); }      /* old personal links open the new link page */
  if (location.hash === '#admin') { redirecting = true; location.replace('/admin'); }
  h = null;
  $('fine').textContent = REMOTE ? '' : 'Demo mode: data is saved on this device only. Connect Supabase to use real accounts and private Inbox access.';
  if (C.SUPPORT_EMAIL) { ['fb', 'fb2'].forEach(function (id) { $(id).href = 'mailto:' + C.SUPPORT_EMAIL + '?subject=Anonymous%20feedback'; $(id).hidden = false; }); $('fb2').style.display = 'block'; }

  function boot() {
    if (redirecting) return;
    if (!REMOTE) {
      profile = lget(US, '') ? { username: lget(US, '') } : null;
      setGateMode('name'); enterHome();
      return;
    }
    var sess = sessionGet();
    if (!sess || !sess.access_token) { setGateMode('name'); enterHome(); return; }
    fresh().then(authUser).then(function (u) {
      currentUser = u;
      return loadProfile();
    }).then(function (p) {
      profile = p;
      if (!profile) {
        profileSetup = !isAnonymousAuthUser(currentUser);
        setGateMode('name');
        enterHome();
        return;
      }
      enterHome().then(function () { checkInbox(false); loadPremium(); });
    }).catch(function (e) {
      if (!(e && e.status && e.status >= 400 && e.status < 500)) {
        profile = null; setGateMode('name'); enterHome();
        toast('Could not check your Inbox right now. You can still browse and post anonymously.', true);
        return;
      }
      sessionSet(null); currentUser = null; profile = null; profileSetup = false; setGateMode('name'); enterHome();
    });
  }
  /* maintenance mode: the admin switches it in the Maintenance Center (admin.html) */
  if (REMOTE && !redirecting) api('settings?select=key,value').then(function (rows) {
    var st = {}; rows.forEach(function (x) { st[x.key] = x.value; });
    if (st.maintenance === 'true') { maint = st.maintenance_note || 'We will be right back.'; tab(cur); }
    showAnnouncement(st.announcement);
  }).catch(function () {});
  function showAnnouncement(txt) {
    txt = String(txt || '').trim();
    var el = $('announce');
    if (!txt) { if (el) el.hidden = true; return; }
    var seen = ''; try { seen = localStorage.getItem('anon-ann-seen') || ''; } catch (e) {}
    if (seen === txt) return;
    if (!el) {
      el = topBar('announce', 'announce');
      el.innerHTML = '<span id="announceTxt"></span><button type="button" id="announceX" aria-label="Dismiss announcement">&times;</button>';
      $('announceX').onclick = function () { el.hidden = true; try { localStorage.setItem('anon-ann-seen', $('announceTxt').textContent); } catch (e) {} };
    }
    $('announceTxt').textContent = txt; el.hidden = false;
  }

  /* ---------- theme toggle (button beside site name) ---------- */
  var THEME_KEY = 'anon-theme';
  function isDarkNow() {
    var m = lget(THEME_KEY, 'system');
    if (m === 'dark') return true;
    if (m === 'light') return false;
    try { return window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; }
  }
  function applyTheme(mode) {
    mode = mode || 'system';
    var root = document.documentElement;
    if (mode === 'light') root.setAttribute('data-theme', 'light');
    else if (mode === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    lset(THEME_KEY, mode);
    var btn = $('themeToggle');
    if (btn) {
      var dark = isDarkNow();
      btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.title = dark ? 'Light mode' : 'Dark mode';
    }
    try {
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = isDarkNow() ? '#0C0C0E' : '#E5334B';
    } catch (e) {}
  }
  applyTheme(lget(THEME_KEY, 'system'));
  if ($('themeToggle')) {
    $('themeToggle').onclick = function () {
      applyTheme(isDarkNow() ? 'light' : 'dark');
    };
  }
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
      if (lget(THEME_KEY, 'system') === 'system') applyTheme('system');
    });
  } catch (e) {}

  /* ---------- inbox notifications (browser Notification API when tab is in background) ---------- */
  var notifAsked = false;
  function maybeAskNotif() {
    if (notifAsked || !('Notification' in window) || Notification.permission !== 'default') return;
    notifAsked = true;
    /* soft ask once after first successful inbox check with new items */
  }
  function notifyNewInbox(n) {
    if (n < 1 || document.visibilityState === 'visible') return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var opts = {
      body: n === 1 ? 'You have a new anonymous song in your Inbox.' : 'You have ' + n + ' new messages in your Inbox.',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      tag: 'anon-inbox',
      renotify: true,
      data: { url: './index.html#inbox' }
    };
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) { return reg.showNotification('Anonymous', opts); }).catch(function () {});
      } else { new Notification('Anonymous', opts); }
    } catch (e) {}
  }
  var _checkInbox = checkInbox;
  checkInbox = function (markSeen) {
    return _checkInbox(markSeen).then(function () {
      if (markSeen) return;
      var b = document.querySelector('#tabs [data-t=mybox] .badge');
      var n = b ? parseInt(b.textContent, 10) : 0;
      if (isNaN(n)) n = b && b.textContent.indexOf('+') > -1 ? 10 : 0;
      notifyNewInbox(n);
      if (n > 0 && 'Notification' in window && Notification.permission === 'default' && !notifAsked) {
        notifAsked = true;
        Notification.requestPermission().then(function (p) { if (p === 'granted' && window.AnonPush && window.AnonPush.enabled) window.AnonPush.subscribe().catch(function () {}); }).catch(function () {});
      }
    });
  };

  /* ---------- realtime: live Browse + Inbox (Supabase Realtime; needs messages table replication ON) ---------- */
  var liveCh = null, liveSb = null;
  function liveStart() {
    if (!REMOTE || !window.supabase || !C.SUPABASE_URL) return;   /* no library, no problem: polling keeps working */
    try {
      liveSb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    } catch (e) { liveSb = null; return; }
    function join() {
      var sess = sessionGet(); if (!sess || !sess.access_token || liveCh) return;
      try { liveSb.realtime.setAuth(sess.access_token); } catch (e) {}
      liveCh = liveSb.channel('anon-live')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, function (p) {
          try {
            var row = (p && p.new) || {};
            if (row.delivery_type === 'public') { if (cur === 'browse' && !document.hidden && !feedQ) loadFeed(); }
            else { checkInbox(false); }
          } catch (e) {}
        })
        .subscribe(function () {});
    }
    join();
    setInterval(function () {           /* keep the socket's token fresh */
      refreshSession(false).then(function () { var s = sessionGet(); if (s && liveCh) { try { liveSb.realtime.setAuth(s.access_token); } catch (e) {} } });
    }, 5 * 60 * 1000);
    setInterval(function () {           /* (re)connect after login / logout */
      if (sessionGet() && !liveCh) join();
      if (!sessionGet() && liveCh) { try { liveSb.removeChannel(liveCh); } catch (e) {} liveCh = null; }
    }, 30 * 1000);
  }
  try { liveStart(); } catch (e) {}

  /* ---------- Settings tab ---------- */
  function openSettings() {
    var ls=$('stLanguage'); if(ls){ ls.value=lget(UI_LANG,detectedLanguage()); ls.onchange=function(){applyLanguage(ls.value);}; }
    var seg = $('stTheme');
    if (seg) {
      var mode = lget(THEME_KEY, 'system');
      [].forEach.call(seg.children, function (b) { b.setAttribute('aria-pressed', b.dataset.th === mode); });
      seg.onclick = function (e) {
        var b = e.target.closest('button[data-th]'); if (!b) return;
        applyTheme(b.dataset.th);
        [].forEach.call(seg.children, function (x) { x.setAttribute('aria-pressed', x === b); });
      };
    }
    var nb = $('stNotif'), nt = $('stNotifTxt');
    function notifState() {
      if (!nb || !nt) return;
      if (!('Notification' in window)) { nb.hidden = true; nt.textContent = 'Notifications are not supported on this device.'; return; }
      if (Notification.permission === 'granted') { nb.hidden = true; nt.textContent = 'On. You will get a heads-up when a new song lands in your Inbox.'; }
      else if (Notification.permission === 'denied') { nb.hidden = true; nt.textContent = 'Notifications are blocked for this site. Turn them on in your browser site settings.'; }
      else { nb.hidden = false; nt.textContent = 'Get a heads-up when a new anonymous song lands in your Inbox.'; }
    }
    notifState();
    var donateChannels = $('stDonateChannels');
    if (donateChannels) {
      donateChannels.textContent = '';
      var loadingDonations = document.createElement('p'); loadingDonations.className = 'st-note'; loadingDonations.textContent = 'Loading donation options…'; donateChannels.appendChild(loadingDonations);
      rpc('donation_links', {}).then(function (data) {
        if (!donateChannels.isConnected) return;
        donateChannels.textContent = '';
        var choices = [
          { label: 'GCash', url: data && data.gcash_url },
          { label: 'Maya', url: data && data.maya_url },
          { label: 'PayPal', url: data && data.paypal_url },
          { label: String(data && data.custom_label || '').trim(), url: data && data.custom_url }
        ].map(function (c) {
          try {
            if (!c.url || !/^https:\/\//i.test(String(c.url))) return null;
            var u = new URL(String(c.url));
            return u.protocol === 'https:' && !u.username && !u.password && c.label ? { label: c.label, url: u.href } : null;
          } catch (e) { return null; }
        }).filter(Boolean);
        if (!choices.length) {
          var empty = document.createElement('p'); empty.className = 'st-note'; empty.textContent = 'Donation options will appear here once they are set up. Thank you for supporting Anonymous.'; donateChannels.appendChild(empty);
          return;
        }
        choices.forEach(function (c) {
          var a = document.createElement('a'); a.className = 'st-row'; a.href = c.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
          a.setAttribute('aria-label', c.label + ' donation link (opens the payment provider)');
          var name = document.createElement('span'); name.textContent = c.label;
          var action = document.createElement('span'); action.className = 'st-donate-action'; action.textContent = 'Open payment page';
          a.appendChild(name); a.appendChild(action); donateChannels.appendChild(a);
        });
      }).catch(function () {
        if (!donateChannels.isConnected) return;
        donateChannels.textContent = '';
        var unavailable = document.createElement('p'); unavailable.className = 'st-note'; unavailable.textContent = 'Donation options could not be loaded. Please try again later.'; donateChannels.appendChild(unavailable);
      });
    }
    if (nb) nb.onclick = function () { try { Notification.requestPermission().then(function (p) { if (p === 'granted' && window.AnonPush && window.AnonPush.enabled) window.AnonPush.subscribe().catch(function () {}); }).catch(function () {}); } catch (e) {} setTimeout(notifState, 500); };
    if ($('stSupport')) $('stSupport').onclick = openSupport;
    var fba = $('fb'), stF = $('stFeedback');
    if (stF) { stF.hidden = !fba || fba.hidden; if (fba) stF.onclick = function () { fba.click(); }; }
    if ($('stLogout')) $('stLogout').onclick = function () {
      if (!window.confirm('Log out on this device to use a different account? You will need that account’s PIN or email login to come back. Your Inbox stays safe, and comments remain anonymous.')) return;
      sessionSet(null); currentUser = null; profile = null;
      location.reload();
    };
  }

  restoreDraft(); updCount();
  boot();
  injectHomeAds();

})();

/* hide the support button while scrolling so it never sits on top of Play buttons */
(function () { var t; window.addEventListener('scroll', function () { document.body.classList.add('scrolling'); clearTimeout(t); t = setTimeout(function () { document.body.classList.remove('scrolling'); }, 700); }, { passive: true }); })();
