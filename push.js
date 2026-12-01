/* Anonymous: Web Push subscriptions (v20).
   Works with sql/push-notifications.sql + supabase/functions/send-push.
   Set window.APP_CONFIG.VAPID_PUBLIC_KEY to enable; everything degrades
   silently when push is not configured or not supported. */
(function () {
  var C = window.APP_CONFIG || {};
  var KEY = C.VAPID_PUBLIC_KEY || '';
  var AUTH_KEY = 'anon-auth'; /* the same session store app.js uses */

  function enabled() { return !!(KEY && C.SUPABASE_URL && C.SUPABASE_KEY && 'serviceWorker' in navigator && 'PushManager' in window); }

  function b64ToU8(s) {
    s = String(s).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var raw = atob(s), u = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
    return u;
  }
  function u8ToB64(u) {
    var s = '';
    for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function sess() { try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null') || null; } catch (e) { return null; } }
  function token() { var d = sess(); return d && d.access_token ? d.access_token : null; }
  function userId() { var d = sess(); return d && d.user ? (d.user.id || (d.user.user && d.user.user.id)) : null; }

  function api(method, path, body) {
    var t = token();
    if (!t) return Promise.reject(new Error('login_required'));
    return fetch(C.SUPABASE_URL + path, {
      method: method,
      headers: { apikey: C.SUPABASE_KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error('push_http_' + r.status);
      return r.status === 204 ? null : r.json().catch(function () { return null; });
    });
  }

  function saveSub(sub) {
    var uid = userId();
    if (!uid) return Promise.reject(new Error('login_required'));
    return api('POST', '/rest/v1/push_subscriptions?on_conflict=endpoint', {
      user_id: uid,
      endpoint: sub.endpoint,
      p256dh: u8ToB64(new Uint8Array(sub.getKey('p256dh'))),
      auth: u8ToB64(new Uint8Array(sub.getKey('auth'))),
      user_agent: (navigator.userAgent || '').slice(0, 300)
    });
  }

  function subscribe() {
    if (!enabled()) return Promise.reject(new Error('push_unsupported'));
    if (!('Notification' in window) || Notification.permission !== 'granted') return Promise.reject(new Error('permission_required'));
    return navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription().then(function (cur) {
        return cur || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(KEY) });
      });
    }).then(saveSub).then(function () { return true; });
  }

  function unsubscribe() {
    if (!('serviceWorker' in navigator)) return Promise.resolve(false);
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) return false;
      var ep = sub.endpoint;
      return sub.unsubscribe().then(function () {
        return api('DELETE', '/rest/v1/push_subscriptions?endpoint=eq.' + encodeURIComponent(ep)).then(function () { return true; });
      });
    }).catch(function () { return false; });
  }

  function subscribed() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return Promise.resolve(false);
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); })
      .then(function (s) { return !!s; }).catch(function () { return false; });
  }

  function notifyDirect(toKey, body, song, artist) {
    if (!enabled() || !toKey) return;
    var t = token();
    if (!t) return;
    fetch(C.SUPABASE_URL + '/functions/v1/send-push', {
      method: 'POST',
      headers: { apikey: C.SUPABASE_KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p_to_key: String(toKey).toLowerCase(),
        body: String(body || '').slice(0, 300),
        song: String(song || '').slice(0, 120),
        artist: String(artist || '').slice(0, 120)
      })
    }).catch(function () {});
  }

  window.AnonPush = { enabled: enabled(), subscribe: subscribe, unsubscribe: unsubscribe, subscribed: subscribed, notifyDirect: notifyDirect };
})();
