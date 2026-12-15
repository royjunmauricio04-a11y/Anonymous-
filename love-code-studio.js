(function () {
  'use strict';
  var C = window.APP_CONFIG || {};
  var AUTH = 'anon-auth';
  var currentId = null;
  var currentSlug = '';
  var currentPublished = false;
  var offer = null;
  var channels = [];
  function $(id) { return document.getElementById(id); }
  function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function sess() { try { return JSON.parse(localStorage.getItem(AUTH)) || JSON.parse(sessionStorage.getItem(AUTH)) || null; } catch (e) { return null; } }
  function saveSess(value) { try { localStorage.setItem(AUTH, JSON.stringify(value)); } catch (e) { try { sessionStorage.setItem(AUTH, JSON.stringify(value)); } catch (x) {} } }
  function freshSession(s) {
    if (!s || !s.refresh_token || !s.exp || s.exp - 60 > Date.now() / 1000) return Promise.resolve(s);
    return fetch(C.SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    }).then(function (r) { if (!r.ok) throw new Error('session_expired'); return r.json(); }).then(function (d) {
      var next = Object.assign({}, s, { access_token: d.access_token, refresh_token: d.refresh_token || s.refresh_token, exp: Math.floor(Date.now() / 1000) + (d.expires_in || 3600), user: d.user || s.user });
      saveSess(next); return next;
    });
  }
  function rpc(fn, body, publicCall) {
    function send(s, retried) {
      var headers = { apikey: C.SUPABASE_KEY, 'Content-Type': 'application/json' };
      if (!publicCall && s && s.access_token) headers.Authorization = 'Bearer ' + s.access_token;
      return fetch(C.SUPABASE_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: headers, body: JSON.stringify(body || {}) }).then(function (r) {
        return r.text().then(function (text) {
          if (!r.ok) {
            var e = { status: r.status, text: text };
            if (r.status === 401 && !publicCall && s && s.refresh_token && !retried) {
              var next = Object.assign({}, s, { exp: 1 });
              return freshSession(next).then(function (fresh) { return send(fresh, true); });
            }
            throw e;
          }
          if (!text) return null;
          try { return JSON.parse(text); } catch (e) { return text; }
        });
      });
    }
    return (publicCall ? Promise.resolve(null) : freshSession(sess())).then(function (s) { return send(s, false); });
  }
  function status(node, message, kind) { if (!node) return; node.textContent = message || ''; node.dataset.kind = kind || ''; }
  function showState(id) {
    ['studioLoading','studioPrivate','studioAuth','studioAccess','studioWorkspace'].forEach(function (key) { $(key).classList.toggle('on', key === id); });
    $('studioHero').hidden = id === 'studioLoading' || id === 'studioPrivate';
  }
  function showPrivate(message) {
    $('studioPrivateMessage').textContent = message || 'Love Letter Studio is currently available only to the admin.';
    showState('studioPrivate');
  }
  function safeHttps(raw) { try { var url = new URL(String(raw || '')); return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? url.href : ''; } catch (e) { return ''; } }
  function siteUrl(slug) { return String(C.SITE_URL || location.origin).replace(/\/+$/, '') + '/love-code-site.html?s=' + encodeURIComponent(slug); }
  function friendly(error) {
    var text = String(error && error.text || error || '');
    if (/PGRST202|love_studio_beta_offer|create_love_code_site/i.test(text)) return 'Love Letter Studio setup is not installed yet. Please contact the site admin.';
    if (text.indexOf('login_required') > -1 || text.indexOf('profile_required') > -1 || (error && error.status === 401)) return 'Please sign in to Anonymous again, then return to this Studio.';
    if (text.indexOf('studio_beta_required') > -1) return 'Your paid-beta access is still waiting for admin approval.';
    if (text.indexOf('beta_not_configured') > -1 || text.indexOf('beta_closed') > -1) return 'Paid-beta requests are not open yet. The price and payment settings are still being configured.';
    if (text.indexOf('payment_channel_unavailable') > -1) return 'That payment channel is no longer available. Choose another configured Donate channel.';
    if (text.indexOf('invalid_site_code') > -1) return 'This website exceeds the 2 MB publish limit or has no code. Reduce its size and try again.';
    if (text.indexOf('request_not_pending') > -1) return 'That request has already been reviewed. Refresh the list to see the latest status.';
    return 'Could not complete that action. Check your connection and try again.';
  }
  function loadPaymentLinks(data) {
    var map = [
      ['gcash', 'GCash', data && data.gcash_url], ['maya', 'Maya', data && data.maya_url],
      ['paypal', 'PayPal', data && data.paypal_url], ['custom', data && data.custom_label || 'Other', data && data.custom_url]
    ];
    channels = map.map(function (row) { return { id: row[0], label: String(row[1] || 'Other'), url: safeHttps(row[2]) }; }).filter(function (row) { return !!row.url; });
    var select = $('betaChannel');
    select.innerHTML = channels.length ? channels.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.label) + '</option>'; }).join('') : '<option value="">No payment channel configured</option>';
    var box = $('paymentLinks');
    box.innerHTML = channels.map(function (c) { return '<a href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">Open ' + esc(c.label) + ' ↗</a>'; }).join('');
  }
  function renderOffer(data, requestStatus) {
    offer = data || {};
    var text = '';
    if (offer.enabled) text = 'One-time Studio beta access: ' + esc(offer.currency || 'PHP') + ' ' + esc(offer.price || '') + '. Pay through one of the configured links, then submit the provider transaction reference below. An admin verifies it manually; payment links alone do not grant access.';
    else text = 'Paid-beta checkout is not open yet. The admin must configure the price and at least one Donate payment channel before access requests can be submitted.';
    if (requestStatus === 'pending') text = 'Your access request is pending manual review. The admin will verify the payment reference; no access is granted until approval.';
    if (requestStatus === 'rejected') text = 'Your most recent request was rejected. If you have a new verified payment, submit its reference below.';
    $('betaOffer').textContent = text;
    var canRequest = !!offer.enabled && channels.length > 0 && requestStatus !== 'pending';
    $('betaChannel').disabled = !canRequest;
    $('betaReference').disabled = !canRequest;
    $('requestBeta').disabled = !canRequest;
    if (requestStatus === 'pending') status($('accessMessage'), 'Request pending. You can leave this page; come back later to check access.', 'ok');
    else if (!offer.enabled) status($('accessMessage'), 'No price or payment option is assumed. The beta remains closed until an admin configures it.', '');
    else status($('accessMessage'), '', '');
  }
  function loadSites() {
    return rpc('list_my_love_code_sites', {}).then(function (rows) {
      rows = Array.isArray(rows) ? rows : [];
      var list = $('siteList');
      if (!rows.length) { list.innerHTML = '<div class="studio-empty">No websites yet. Start with your AI-generated HTML or import a small static project.</div>'; return rows; }
      list.innerHTML = rows.map(function (site) {
        var url = siteUrl(site.slug);
        return '<article class="studio-site"><b>' + esc(site.title) + '</b><small>' + (site.is_published ? 'Published · ' : 'Unpublished · ') + '<span class="studio-mono">' + esc(url) + '</span></small><div class="studio-site-actions">' +
          (site.is_published ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Open live</a>' : '') +
          '<button type="button" data-edit-site="' + esc(site.id) + '">Edit</button><button type="button" data-toggle-site="' + esc(site.id) + '" data-published="' + (site.is_published ? 'true' : 'false') + '">' + (site.is_published ? 'Unpublish' : 'Publish') + '</button><button type="button" data-delete-site="' + esc(site.id) + '">Delete</button></div></article>';
      }).join('');
      [].forEach.call(list.querySelectorAll('[data-edit-site]'), function (button) { button.onclick = function () { editSite(button.dataset.editSite); }; });
      [].forEach.call(list.querySelectorAll('[data-toggle-site]'), function (button) { button.onclick = function () { toggleSite(button.dataset.toggleSite, button.dataset.published === 'true'); }; });
      [].forEach.call(list.querySelectorAll('[data-delete-site]'), function (button) { button.onclick = function () { deleteSite(button.dataset.deleteSite); }; });
      return rows;
    });
  }
  function clearEditor() {
    currentId = null; currentSlug = ''; currentPublished = false; $('siteTitle').value = ''; $('siteCode').value = ''; $('siteFiles').value = '';
    $('saveSite').textContent = 'Publish website'; $('cancelEdit').hidden = true;
    status($('editorMessage'), '', '');
    $('previewFrameHost').innerHTML = '';
  }
  function editSite(id) {
    status($('editorMessage'), 'Loading your website…');
    rpc('get_my_love_code_site', { p_id: id }).then(function (site) {
      if (!site || !site.found) throw new Error('not_found');
      currentId = site.id; currentSlug = site.slug; currentPublished = !!site.is_published; $('siteTitle').value = site.title || ''; $('siteCode').value = site.html || '';
      $('saveSite').textContent = 'Save changes'; $('cancelEdit').hidden = false;
      previewSite(); status($('editorMessage'), 'Editing ' + site.title + (site.is_published ? ' · currently published.' : ' · currently unpublished.'), 'ok');
      $('siteTitle').focus(); window.scrollTo({ top: $('siteTitle').getBoundingClientRect().top + window.scrollY - 18, behavior: 'smooth' });
    }).catch(function (e) { status($('editorMessage'), friendly(e), 'error'); });
  }
  function toggleSite(id, wasPublished) {
    var next = !wasPublished;
    if (wasPublished && !window.confirm('Unpublish this website? Its public link will stop opening until you publish it again.')) return;
    rpc('set_love_code_site_published', { p_id: id, p_published: next }).then(function () { if (currentId === id) currentPublished = next; return loadSites(); }).then(function () { status($('editorMessage'), next ? 'Website published.' : 'Website unpublished; its link is no longer public.', 'ok'); }).catch(function (e) { status($('editorMessage'), friendly(e), 'error'); });
  }
  function deleteSite(id) {
    if (!window.confirm('Delete this website and its public link permanently?')) return;
    rpc('delete_love_code_site', { p_id: id }).then(function () { if (currentId === id) clearEditor(); return loadSites(); }).then(function () { status($('editorMessage'), 'Website deleted.', 'ok'); }).catch(function (e) { status($('editorMessage'), friendly(e), 'error'); });
  }
  function previewSite() {
    var code = $('siteCode').value;
    if (!window.LoveSafeCode || !window.LoveSafeCode.cleanWebsite(code)) { status($('editorMessage'), 'Paste or import a complete HTML page first.', 'error'); return; }
    $('previewFrameHost').innerHTML = '';
    var frame = window.LoveSafeCode.mountWebsite($('previewFrameHost'), code, 'love-code-site-frame', 'Sandboxed local website preview');
    if (!frame) { status($('editorMessage'), 'Could not create a safe preview for this code.', 'error'); return; }
    status($('editorMessage'), 'Preview updated. It has no access to Anonymous, account data, or external network requests.', 'ok');
  }
  function saveSite() {
    var title = $('siteTitle').value.trim(), html = $('siteCode').value;
    if (!title) { status($('editorMessage'), 'Add a website name.', 'error'); $('siteTitle').focus(); return; }
    if (!html.trim()) { status($('editorMessage'), 'Paste or import your HTML before publishing.', 'error'); $('siteCode').focus(); return; }
    if (!window.LoveSafeCode.cleanWebsite(html)) { status($('editorMessage'), 'The code exceeds the 2 MB limit. Reduce its size and try again.', 'error'); return; }
    var button = $('saveSite'); button.disabled = true; status($('editorMessage'), currentId ? 'Saving changes…' : 'Publishing your website…');
    var request = currentId ? rpc('update_love_code_site', { p_id: currentId, p_title: title, p_html: html }).then(function () { return { id: currentId, slug: currentSlug, is_published: currentPublished }; }) : rpc('create_love_code_site', { p_title: title, p_html: html });
    request.then(function (site) {
      if (site && site.slug) currentSlug = site.slug;
      if (site && site.id) currentId = site.id;
      if (site) currentPublished = !!site.is_published;
      $('saveSite').textContent = 'Save changes'; $('cancelEdit').hidden = false;
      var link = siteUrl(currentSlug);
      status($('editorMessage'), currentPublished ? 'Website saved. Public link: ' + link : 'Website saved but remains unpublished. Use Publish in Your websites when you are ready.', 'ok');
      return loadSites();
    }).catch(function (e) { status($('editorMessage'), friendly(e), 'error'); }).then(function () { button.disabled = false; });
  }
  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var path = file.webkitRelativePath || file.name;
      var ext = String(file.name).split('.').pop().toLowerCase();
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read ' + file.name + '.')); };
      reader.onload = function () {
        var row = { path: path, size: file.size, type: file.type || '' };
        if (['html','htm','css','js'].indexOf(ext) > -1) row.text = String(reader.result || '');
        else row.dataUrl = String(reader.result || '');
        resolve(row);
      };
      if (['html','htm','css','js'].indexOf(ext) > -1) reader.readAsText(file);
      else reader.readAsDataURL(file);
    });
  }
  function importFiles(files) {
    if (!files.length) return;
    status($('editorMessage'), 'Reading selected files…');
    Promise.all(Array.prototype.map.call(files, readFile)).then(function (rows) {
      var result = window.LoveCodeImport.bundle(rows);
      $('siteCode').value = result.html;
      var name = result.entry.split('/').pop().replace(/\.(?:html?|HTML?)$/,'');
      if (!$('siteTitle').value.trim()) $('siteTitle').value = name || 'My website';
      previewSite(); status($('editorMessage'), 'Imported ' + result.files + ' files into one static HTML page. Check the preview before publishing.', 'ok');
    }).catch(function (e) { status($('editorMessage'), e && e.message || 'Could not import these files.', 'error'); }).then(function () { $('siteFiles').value = ''; });
  }
  function submitAccess() {
    var channel = $('betaChannel').value, reference = $('betaReference').value.trim();
    if (!channel) { status($('accessMessage'), 'Choose a configured payment channel.', 'error'); return; }
    if (reference.length < 2 || reference.length > 120) { status($('accessMessage'), 'Enter the payment provider transaction/reference ID only.', 'error'); return; }
    var button = $('requestBeta'); button.disabled = true; status($('accessMessage'), 'Submitting for manual review…');
    rpc('request_love_studio_beta_access', { p_channel: channel, p_reference: reference }).then(function () {
      status($('accessMessage'), 'Request submitted. Access stays locked until an admin verifies the payment and approves it.', 'ok');
      return rpc('love_studio_beta_status', {}).then(function (data) {
        if (data && data.has_access) { showState('studioWorkspace'); return loadSites(); }
        renderOffer(offer, data && data.request_status);
      });
    }).catch(function (e) { status($('accessMessage'), friendly(e), 'error'); }).then(function () { button.disabled = !offer || !offer.enabled || $('betaChannel').disabled; });
  }
  function init() {
    var s = sess();
    rpc('love_studio_beta_offer', {}, true).then(function (data) {
      offer = data || {};
      if (!s || !s.access_token) {
        if (!offer.enabled) { showPrivate(); return; }
        showState('studioAuth'); return;
      }
      return rpc('love_studio_beta_status', {}).then(function (account) {
        if (account && (account.is_admin || (offer.enabled && account.has_access))) { showState('studioWorkspace'); return loadSites(); }
        if (!offer.enabled) { showPrivate(); return; }
        return rpc('donation_links', {}, true).then(function (links) {
          loadPaymentLinks(links || {});
          showState('studioAccess'); renderOffer(offer, account && account.request_status);
        });
      });
    }).catch(function (e) {
      if (!sess() || !sess().access_token) {
        if (offer && offer.enabled) showState('studioAuth');
        else showPrivate('Love Letter Studio is currently unavailable. Please try again later.');
        return;
      }
      showPrivate('Love Letter Studio is currently unavailable. Please try again later.');
    }).then(function () { $('studioLoading').classList.remove('on'); });
    $('newSite').onclick = function () { clearEditor(); $('siteTitle').focus(); };
    $('cancelEdit').onclick = function () { clearEditor(); };
    $('previewSite').onclick = previewSite;
    $('saveSite').onclick = saveSite;
    $('requestBeta').onclick = submitAccess;
    $('siteFiles').addEventListener('change', function () { importFiles(this.files); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
