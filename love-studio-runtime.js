/* Love Letter Studio Phases 3–5: pages, timeline, motion and audio controls. */
(function () {
  'use strict';
  var canvas = window.LoveStudioCanvas, surface = document.getElementById('preview'), templates = window.LoveStudioTemplates;
  if (!canvas || !surface) return;
  var state = null, active = 0, audio = null, timer = null, templateUndoStack = [];
  function $(id) { return document.getElementById(id); }
  function uid() { return 'page-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6); }
  function accountKey() { try { var s = JSON.parse(localStorage.getItem('anon-auth') || sessionStorage.getItem('anon-auth') || 'null'); return s && s.user && s.user.id || 'device'; } catch (e) { return 'device'; } }
  function storageKey() { return 'anon-love-document-v3:' + accountKey(); }
  function blankPage(name) { return { id: uid(), name: name || 'Page 1', template: '', duration: 6, transition: 'fade', background: '#ffeef1', objects: [], customCode: '', audio: { url: '', title: '', volume: 65, start: 0, end: 0 } }; }
  function cleanState() { return { version: 3, quality: 'balanced', pages: [blankPage('Page 1')] }; }
  function read() { try { var x = JSON.parse(localStorage.getItem(storageKey()) || 'null'); if (x && x.version === 3 && Array.isArray(x.pages) && x.pages.length) return x; } catch (e) {} return null; }
  function save() { var persisted = false; try { localStorage.setItem(storageKey(), JSON.stringify(state)); persisted = true; } catch (e) { var status = $('timelineStatus'); if (status) status.textContent = 'This browser could not save the Love Letter draft on this device.'; } window.dispatchEvent(new CustomEvent('love-studio:document-change', { detail: state })); return persisted; }
  function snapshot() { if (state && state.pages[active]) state.pages[active].objects = canvas.getDocument().objects; }
  function page() { return state.pages[active]; }
  function setMessage(text) { var el = $('timelineStatus'); if (el) el.textContent = text; }
  function renderTabs() {
    var box = $('pageTabs'); if (!box) return; box.innerHTML = '';
    state.pages.forEach(function (p, i) { var b = document.createElement('button'); b.type = 'button'; b.className = i === active ? 'page-tab active' : 'page-tab'; b.dataset.pageIndex = i; b.style.setProperty('--pg', /^#[0-9a-f]{6}$/i.test(p.background || '') ? p.background : '#ffeef1'); b.setAttribute('aria-current', i === active ? 'page' : 'false'); b.innerHTML = '<span>' + (i + 1) + '</span><b>' + escapeText(p.name) + '</b>'; box.appendChild(b); });
    $('deletePage').disabled = state.pages.length < 2;
  }
  function escapeText(v) { return String(v || '').replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function renderPage() {
    var p = page(); if (!p) return; p.customCode = window.LoveSafeCode ? window.LoveSafeCode.clean(p.customCode || '') : ''; canvas.replaceDocument({ objects: p.objects || [] }); surface.style.background = /^#[0-9a-f]{6}$/i.test(p.background || '') ? p.background : '#ffeef1'; surface.dataset.quality = state.quality || 'balanced';
    if (window.LoveSafeCode) window.LoveSafeCode.renderStudio(surface, p.customCode);
    if ($('customCodeInput')) $('customCodeInput').value = p.customCode;
    $('pageName').value = p.name || ''; $('pageDuration').value = p.duration || 6; $('pageTransition').value = p.transition || 'fade'; $('pageBackground').value = /^#[0-9a-f]{6}$/i.test(p.background || '') ? p.background : '#ffeef1';
    $('audioUrl').value = p.audio && p.audio.url || ''; $('audioTitle').value = p.audio && p.audio.title || ''; $('audioVolume').value = p.audio && p.audio.volume != null ? p.audio.volume : 65; $('qualityMode').value = state.quality || 'balanced'; renderTabs(); renderTemplates(); setMessage('Page ' + (active + 1) + ' of ' + state.pages.length + ' · changes save on this device');
  }
  function renderTemplates() {
    if (!templates) return;
    ['templatePicker', 'quickTemplates'].forEach(function (id) {
      var box = $(id); if (!box) return; box.textContent = '';
      templates.templates.forEach(function (t) { var b = document.createElement('button'); b.type = 'button'; b.className = 'template-card'; b.dataset.templateId = t.id; b.setAttribute('aria-pressed', String(page().template === t.id));
        var swatch = document.createElement('span'); swatch.className = 'template-swatch'; swatch.style.background = t.background; swatch.style.color = t.ink; swatch.textContent = 'Aa';
        var label = document.createElement('span'); label.className = 'template-name'; label.textContent = t.name; b.appendChild(swatch); b.appendChild(label); box.appendChild(b);
      });
    });
    var undo = $('undoTemplate'); if (undo) undo.disabled = !templateUndoStack.length;
  }
  function applyTemplate(id) {
    var p = page(); if (!p || !templates || !templates.get(id) || p.template === id) return;
    snapshot(); templateUndoStack.push(JSON.parse(JSON.stringify(p))); if (templateUndoStack.length > 20) templateUndoStack.shift();
    var savedCode = p.customCode || '', next = templates.apply(p, id); next.customCode = savedCode; state.pages[active] = next; p = page();
    canvas.replaceDocument({ objects: p.objects }); surface.style.background = p.background; if (window.LoveSafeCode) window.LoveSafeCode.renderStudio(surface, p.customCode); renderTabs(); renderTemplates(); save();
    setMessage(templates.get(id).name + ' layout applied. Text, photos, stickers, audio, and timing are preserved.');
  }
  function undoTemplate() {
    if (!templateUndoStack.length) return; var previous = templateUndoStack.pop();
    var index = state.pages.findIndex(function (p) { return p.id === previous.id; }); if (index < 0) index = active;
    state.pages[index] = previous; active = index; renderPage(); save();
    setMessage('Template change undone.');
  }
  function switchPage(i) { if (i < 0 || i >= state.pages.length || i === active) return; snapshot(); active = i; renderPage(); save(); }
  function updatePage() { var p = page(); if (!p) return; p.name = ($('pageName').value.trim() || 'Page ' + (active + 1)).slice(0, 30); p.duration = Math.max(1, Math.min(60, parseInt($('pageDuration').value, 10) || 6)); p.transition = $('pageTransition').value; p.background = $('pageBackground').value; p.audio = p.audio || {}; p.audio.url = $('audioUrl').value.trim().slice(0, 1000); p.audio.title = $('audioTitle').value.trim().slice(0, 120); p.audio.volume = Math.max(0, Math.min(100, +$('audioVolume').value || 65)); surface.style.background = p.background; renderTabs(); snapshot(); save(); }
  function applyCustomCode(clear) {
    var p = page(), input = $('customCodeInput'), status = $('customCodeStatus'); if (!p || !window.LoveSafeCode) return;
    var raw = clear ? '' : (input ? input.value : '');
    if (raw.length > window.LoveSafeCode.MAX_CODE_LENGTH) { if (status) status.textContent = 'Shorten the code to 20,000 characters before previewing.'; return; }
    var code = window.LoveSafeCode.clean(raw); if (!code.trim()) code = '';
    p.customCode = code; if (input) input.value = code; window.LoveSafeCode.renderStudio(surface, code); snapshot(); var persisted = save();
    if (status) status.textContent = code ? (persisted ? 'Sandboxed preview updated and saved on this device. It will be included when you publish or save the letter.' : 'Preview updated, but this browser could not save the code. Copy it before leaving this page.') : (persisted ? 'Custom code removed from this page.' : 'Code removed from preview, but the change could not be saved locally.');
  }
  function addPage(duplicate) { snapshot(); var p = duplicate ? JSON.parse(JSON.stringify(page())) : blankPage('Page ' + (state.pages.length + 1)); p.id = uid(); p.name = 'Page ' + (state.pages.length + 1); state.pages.push(p); active = state.pages.length - 1; renderPage(); save(); }
  function deletePage() { if (state.pages.length < 2) return; state.pages.splice(active, 1); active = Math.min(active, state.pages.length - 1); renderPage(); save(); }
  function movePage(direction) { var target = active + direction; if (target < 0 || target >= state.pages.length) return; snapshot(); var x = state.pages[active]; state.pages[active] = state.pages[target]; state.pages[target] = x; active = target; renderTabs(); save(); }
  function stopAudio() { if (audio) { audio.pause(); audio.currentTime = 0; audio = null; } clearTimeout(timer); $('audioPlay').textContent = 'Play audio'; }
  function playAudio() { var p = page(), a = p && p.audio; if (!a || !/^https:\/\//i.test(a.url)) { setMessage('Add an HTTPS audio URL for this page first.'); return; } if (audio) { stopAudio(); return; } audio = new Audio(a.url); audio.volume = (a.volume || 65) / 100; audio.onended = stopAudio; audio.play().then(function () { $('audioPlay').textContent = 'Stop audio'; setMessage('Audio preview playing'); }).catch(function () { setMessage('Browser blocked autoplay. Tap Play audio again.'); stopAudio(); }); }
  var playing = false;
  function setPlaying(v) { playing = v; var b = $('playBtn'); if (b) { b.textContent = v ? '■' : '▶'; b.setAttribute('aria-label', v ? 'Stop playback' : 'Play letter'); } surface.classList.toggle('page-playing', v && false); }
  function stopPlayback() { clearTimeout(timer); stopAudio(); setPlaying(false); }
  function playPage() { snapshot(); stopAudio(); clearTimeout(timer); setPlaying(true); var p = page(); surface.dataset.transition = p.transition || 'fade'; surface.classList.remove('page-playing'); void surface.offsetWidth; surface.classList.add('page-playing'); if (p.audio && p.audio.url) playAudio(); timer = setTimeout(function () { if (!playing) return; if (state.pages.length > 1) { switchPage((active + 1) % state.pages.length); playPage(); } else { stopPlayback(); } }, Math.max(1, p.duration || 6) * 1000); }
  function action(e) { var templateButton = e.target.closest('[data-template-id]'); if (templateButton) { applyTemplate(templateButton.dataset.templateId); return; } if (e.target.closest('[data-template-action="undo"]')) { undoTemplate(); return; } var b = e.target.closest('[data-page-action]'); if (b) { var a = b.dataset.pageAction; if (a === 'add') addPage(false); else if (a === 'duplicate') addPage(true); else if (a === 'delete') deletePage(); else if (a === 'left') movePage(-1); else if (a === 'right') movePage(1); else if (a === 'play') { if (playing) stopPlayback(); else playPage(); } else if (a === 'stop') stopPlayback(); return; } var tab = e.target.closest('[data-page-index]'); if (tab) switchPage(+tab.dataset.pageIndex); }
  function init() {
    state = read() || cleanState(); var current = canvas.getDocument(); if (!state.pages[0].objects.length) state.pages[0].objects = current.objects; renderPage();
    if ($('pageTabs')) $('pageTabs').addEventListener('click', action); if ($('pageActions')) $('pageActions').addEventListener('click', action); if ($('templatePicker')) $('templatePicker').addEventListener('click', action); if ($('quickTemplates')) $('quickTemplates').addEventListener('click', action); if ($('undoTemplate')) $('undoTemplate').addEventListener('click', action);
    ['pageName', 'pageDuration', 'pageTransition', 'pageBackground', 'audioUrl', 'audioTitle', 'audioVolume'].forEach(function (id) { var f = $(id); if (f) f.addEventListener('input', updatePage); f && f.addEventListener('change', updatePage); });
    if ($('applyCustomCode')) $('applyCustomCode').addEventListener('click', function () { applyCustomCode(false); });
    if ($('clearCustomCode')) $('clearCustomCode').addEventListener('click', function () { applyCustomCode(true); });
    if ($('qualityMode')) $('qualityMode').addEventListener('change', function () { state.quality = this.value; save(); setMessage('Quality mode: ' + this.value); });
    document.addEventListener('click', function (e) { if (e.target.closest('#pageTabs,#pageActions')) return; var b = e.target.closest('[data-page-action]'); if (b) action(e); });
    if ($('audioPlay')) $('audioPlay').addEventListener('click', playAudio);
    window.addEventListener('love-studio:canvas-change', function () { snapshot(); save(); });
    window.addEventListener('love-studio:preview-redraw', function () { if (state) { snapshot(); var bg = page() && page().background; if (bg) surface.style.background = bg; canvas.refresh(); } });
    save();
  }
  init();
  window.LoveStudioDocument = {
    getState: function () { snapshot(); return state; },
    save: save,
    loadState: function (next) { if (!next || next.version !== 3 || !Array.isArray(next.pages) || !next.pages.length) return; state = next; active = 0; renderPage(); save(); },
    play: playPage,
    setBackground: function (color) { if (!state || !/^#[0-9a-f]{6}$/i.test(color || '')) return; page().background = color; surface.style.background = color; if ($('pageBackground')) $('pageBackground').value = color; renderTabs(); save(); },
    stop: stopPlayback
  };
})();
