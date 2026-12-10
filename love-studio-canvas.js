/* Love Letter Studio Phase 2: lightweight DOM canvas/object editor. */
(function () {
  'use strict';
  var surface = document.getElementById('preview');
  if (!surface) return;
  var KEY = 'anon-love-canvas-v2:';
  var DAY = 14 * 24 * 60 * 60 * 1000;
  var selected = null, gesture = null, objects = [], z = 10;
  var defaults = {
    pvFrame: { x: 50, y: 50, w: 94, h: 96, style: 'ring', color: '#f4c400', z: 0, visible: false },
    pvTitle: { x: 50, y: 14, w: 80, h: 10 }, pvTo: { x: 50, y: 28, w: 80, h: 10 },
    pvMsg: { x: 50, y: 51, w: 84, h: 30 }, pvFrom: { x: 50, y: 77, w: 80, h: 10 }, pvMeta: { x: 50, y: 92, w: 84, h: 8 }
  };
  var ids = Object.keys(defaults);
  var textIds = ['pvTitle', 'pvTo', 'pvMsg', 'pvFrom', 'pvMeta'];
  function $(id) { return document.getElementById(id); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function uid(type) { return 'obj-' + type + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6); }
  function key() {
    try { var s = JSON.parse(localStorage.getItem('anon-auth') || sessionStorage.getItem('anon-auth') || 'null'); return KEY + (s && s.user && s.user.id || 'device'); } catch (e) { return KEY + 'device'; }
  }
  function status(t) { var el = $('canvasStatus'); if (el) el.textContent = t; }
  function get(id) { return objects.filter(function (o) { return o.id === id; })[0]; }
  function clean(o) { return { id: o.id, type: o.type, role: o.role || '', text: o.isDefault ? o.el.textContent : o.text, url: o.url || '', color: o.color, style: o.style || '', styleCustomized: !!o.styleCustomized, templateOwned: !!o.templateOwned, fontFamily: o.fontFamily || '', fontSize: o.fontSize || '', fontWeight: o.fontWeight || '', textAlign: o.textAlign || '', letterSpacing: o.letterSpacing || '', x: o.x, y: o.y, w: o.w, h: o.h, rotation: o.rotation, z: o.z, opacity: o.opacity, visible: o.visible, locked: o.locked }; }
  function save() {
    try { localStorage.setItem(key(), JSON.stringify({ version: 2, savedAt: Date.now(), objects: objects.map(clean) })); } catch (e) {}
    window.dispatchEvent(new CustomEvent('love-studio:canvas-change', { detail: { version: 2, objects: objects.map(clean) } }));
  }
  function load() {
    var data = null;
    try { data = JSON.parse(localStorage.getItem(key()) || 'null'); } catch (e) {}
    if (!data || data.version !== 2 || !data.savedAt || Date.now() - data.savedAt > DAY || !Array.isArray(data.objects)) return null;
    return data.objects;
  }
  function handles(el) {
    if (el.querySelector('.canvas-handles')) return;
    var h = document.createElement('span'); h.className = 'canvas-handles'; h.setAttribute('aria-hidden', 'true');
    h.innerHTML = '<i data-handle="nw"></i><i data-handle="ne"></i><i data-handle="sw"></i><i data-handle="se"></i><i data-handle="rotate" class="rotate-handle"></i>';
    el.appendChild(h);
  }
  function element(o) {
    var el = o.el || document.createElement('div');
    if (!o.el) {
      el.className = 'canvas-object canvas-' + o.type; el.dataset.canvasId = o.id;
      if (o.type === 'text') { el.textContent = o.text || 'New text'; }
      if (o.type === 'sticker') { el.textContent = o.text || '💗'; el.setAttribute('aria-label', 'Sticker object'); }
      if (o.type === 'shape') el.setAttribute('aria-label', 'Shape object');
      if (o.type === 'image') { var img = document.createElement('img'); img.alt = ''; el.appendChild(img); el.setAttribute('aria-label', 'Image object'); }
      surface.appendChild(el); o.el = el;
    }
    if (o.type === 'image') { var image = el.querySelector('img'); if (image) image.src = /^https:\/\//i.test(o.url || '') ? o.url : ''; }
    el.classList.add('canvas-object'); el.dataset.canvasId = o.id; if (o.type === 'shape') el.dataset.shapeStyle = o.style || 'fill'; handles(el);
    if (!el.dataset.canvasBound) {
      el.addEventListener('pointerdown', start);
      el.addEventListener('dblclick', function () { select(o.id); editText(o); });
      el.addEventListener('blur', function () { if (!o.isDefault) el.contentEditable = 'false'; });
      el.addEventListener('input', function () { if (!o.isDefault) { o.text = el.textContent.slice(0, 500); save(); } });
      el.dataset.canvasBound = '1';
    }
    return el;
  }
  function render(o) {
    var el = o.el; if (!el) return;
    el.style.left = o.x + '%'; el.style.top = o.y + '%'; el.style.width = o.w + '%'; el.style.height = o.h + '%';
    el.style.zIndex = o.z; el.style.opacity = o.visible ? o.opacity : 0; el.hidden = !o.visible;
    el.style.transform = 'translate(-50%, -50%) rotate(' + o.rotation + 'deg)';
    el.style.fontFamily = o.fontFamily || ''; el.style.fontSize = o.fontSize || ''; el.style.fontWeight = o.fontWeight || ''; el.style.textAlign = o.textAlign || ''; el.style.letterSpacing = o.letterSpacing || '';
    el.classList.toggle('is-selected', selected === o.id); el.classList.toggle('is-locked', o.locked);
    if (o.type === 'shape') { el.style.background = o.style && o.style !== 'fill' ? 'transparent' : o.color; el.style.color = o.color || '#E5334B'; } if (o.type === 'sticker') el.style.color = o.color; if (o.type === 'text' && o.color) el.style.color = o.color;
  }
  function editText(o) { if (!o || o.type !== 'text' || o.locked) return; o.el.contentEditable = 'true'; o.el.focus(); try { var r = document.createRange(); r.selectNodeContents(o.el); var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); } catch (e) {} }
  function all() { objects.forEach(function (o) { element(o); render(o); }); inspector(); }
  function select(id) { selected = id; objects.forEach(render); inspector(); var o = get(id); status(o ? (o.locked ? 'Locked ' : 'Selected ') + o.type + ' object' : 'Select an object to edit the canvas'); }
  function inspector() {
    var o = get(selected), box = $('canvasInspector'); if (!box) return; box.hidden = !o; if (!o) return;
    $('canvasText').value = o.isDefault ? o.el.textContent : (o.text || o.el.textContent); $('canvasText').disabled = o.type !== 'text' || o.locked;
    $('canvasColor').value = /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : '#E5334B'; $('canvasOpacity').value = Math.round(o.opacity * 100); $('canvasLock').textContent = o.locked ? 'Unlock' : 'Lock'; var shapeStyle = $('canvasShapeStyle'); if (shapeStyle) { shapeStyle.value = o.style || 'fill'; shapeStyle.disabled = o.type !== 'shape' || o.locked; }
    $('canvasImage').value = o.type === 'image' ? (o.url || '') : ''; $('canvasImage').disabled = o.type !== 'image' || o.locked;
  }
  function add(type) { var frame = type === 'frame'; if (frame) type = 'shape'; var o = { id: uid(type), type: type, role: type === 'image' ? 'image' : type === 'sticker' ? 'sticker' : type === 'text' ? 'custom' : 'shape', text: type === 'text' ? 'New text' : type === 'sticker' ? '💗' : '', url: '', color: frame ? '#f4c400' : type === 'text' ? '#3a2a2e' : '#E5334B', style: frame ? 'ring' : 'fill', styleCustomized: false, x: 50, y: frame ? 50 : 48, w: frame ? 94 : type === 'shape' ? 34 : type === 'sticker' ? 22 : 56, h: frame ? 96 : type === 'shape' ? 18 : type === 'sticker' ? 14 : type === 'text' ? 12 : 30, rotation: 0, z: frame ? 0 : ++z, opacity: 1, visible: true, locked: false, isDefault: false }; objects.push(o); element(o); render(o); select(o.id); save(); if (type === 'image') setTimeout(function () { var f = $('canvasImage'); if (f) f.focus(); }, 60); }
  function addStickerAsset(text, color) { var o = { id: uid('sticker'), type: 'sticker', role: 'sticker', text: text || '💗', url: '', color: color || '#E5334B', style: 'fill', styleCustomized: false, x: 50, y: 48, w: 18, h: 16, rotation: (Math.random() * 12) - 6, z: ++z, opacity: 1, visible: true, locked: false, isDefault: false }; objects.push(o); element(o); render(o); select(o.id); save(); status('Accessory added. Drag, resize, or rotate it on the canvas.'); }
  function remove() { var o = get(selected); if (!o) return; if (o.isDefault) { o.visible = false; render(o); } else { o.el.remove(); objects = objects.filter(function (x) { return x !== o; }); } selected = null; all(); save(); }
  function duplicate() { var o = get(selected); if (!o) return; var n = Object.assign({}, o, { id: uid(o.type), el: null, isDefault: false, x: clamp(o.x + 4, o.w / 2, 100 - o.w / 2), y: clamp(o.y + 4, o.h / 2, 100 - o.h / 2), z: ++z, locked: false }); objects.push(n); element(n); render(n); select(n.id); save(); }
  function layer(dir) { var o = get(selected); if (!o || o.locked) return; if (dir === 'front') o.z = ++z; else { o.z = 1; objects.forEach(function (x) { if (x !== o) x.z++; }); } all(); save(); }
  function rotate(d) { var o = get(selected); if (!o || o.locked) return; o.rotation = clamp(o.rotation + d, -360, 360); render(o); save(); }
  function start(e) {
    var o = get(e.currentTarget.dataset.canvasId); if (!o) return; select(o.id); if (Object.keys(pointers).length > 1) return; if (o.locked || e.target.isContentEditable) return;
    var h = e.target.closest('[data-handle]'), r = surface.getBoundingClientRect(); gesture = { o: o, mode: h ? h.dataset.handle : 'drag', sx: e.clientX, sy: e.clientY, x: o.x, y: o.y, w: o.w, h: o.h, rect: r }; e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault();
  }
  function move(e) {
    if (!gesture) return; var g = gesture, o = g.o, dx = (e.clientX - g.sx) / g.rect.width * 100, dy = (e.clientY - g.sy) / g.rect.height * 100;
    if (g.mode === 'drag') { o.x = clamp(g.x + dx, o.w / 2, 100 - o.w / 2); o.y = clamp(g.y + dy, o.h / 2, 100 - o.h / 2); }
    else if (g.mode === 'rotate') { var r = o.el.getBoundingClientRect(); o.rotation = Math.round(Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI + 90); }
    else { var left = g.mode.indexOf('w') > -1, top = g.mode.indexOf('n') > -1; o.w = clamp(g.w + (left ? -dx : dx), 8, 96); o.h = clamp(g.h + (top ? -dy : dy), 5, 90); o.x = clamp(g.x + (left ? dx / 2 : dx / 2), o.w / 2, 100 - o.w / 2); o.y = clamp(g.y + (top ? dy / 2 : dy / 2), o.h / 2, 100 - o.h / 2); }
    render(o); inspector();
  }
  var pointers = {}, pinch = null;
  function pdist() { var k = Object.keys(pointers); if (k.length < 2) return null; var a = pointers[k[0]], b = pointers[k[1]]; return { d: Math.hypot(a.x - b.x, a.y - b.y), r: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }; }
  surface.addEventListener('pointerdown', function (e) { pointers[e.pointerId] = { x: e.clientX, y: e.clientY }; var o = get(selected), m = pdist(); if (o && !o.locked && m) { gesture = null; pinch = { o: o, d: m.d, r: m.r, w: o.w, h: o.h, rot: o.rotation }; } });
  surface.addEventListener('pointermove', function (e) { if (!pointers[e.pointerId]) return; pointers[e.pointerId] = { x: e.clientX, y: e.clientY }; var m = pdist(); if (!pinch || !m) return; var o = pinch.o, k = m.d / pinch.d; o.w = clamp(pinch.w * k, 8, 96); o.h = clamp(pinch.h * k, 5, 90); o.rotation = Math.round(clamp(pinch.rot + (m.r - pinch.r), -360, 360)); o.x = clamp(o.x, o.w / 2, 100 - o.w / 2); o.y = clamp(o.y, o.h / 2, 100 - o.h / 2); render(o); });
  function dropPointer(e) { delete pointers[e.pointerId]; if (pinch && Object.keys(pointers).length < 2) { pinch = null; save(); } }
  surface.addEventListener('pointerup', dropPointer); surface.addEventListener('pointercancel', dropPointer);
  function end() { if (gesture) save(); gesture = null; }
  function keys(e) { var o = get(selected); if (!o || o.locked || e.target !== surface) return; var d = e.shiftKey ? 2 : .5; if (e.key === 'ArrowLeft') o.x -= d; else if (e.key === 'ArrowRight') o.x += d; else if (e.key === 'ArrowUp') o.y -= d; else if (e.key === 'ArrowDown') o.y += d; else if (e.key === 'Delete' || e.key === 'Backspace') { remove(); return; } else return; o.x = clamp(o.x, o.w / 2, 100 - o.w / 2); o.y = clamp(o.y, o.h / 2, 100 - o.h / 2); e.preventDefault(); render(o); save(); }
  function action(e) { var asset = e.target.closest('[data-asset-sticker]'); if (asset) { addStickerAsset(asset.dataset.assetSticker, asset.dataset.assetColor); return; } var b = e.target.closest('[data-canvas-action]'); if (!b) return; var a = b.dataset.canvasAction; if (a === 'add-text' || a === 'add-shape' || a === 'add-sticker' || a === 'add-image' || a === 'add-frame') add(a === 'add-frame' ? 'frame' : a.replace('add-', '')); else if (a === 'edit-text') editText(get(selected)); else if (a === 'duplicate') duplicate(); else if (a === 'delete') remove(); else if (a === 'front' || a === 'back') layer(a); else if (a === 'center') { var c = get(selected); if (c && !c.locked) { c.x = 50; render(c); save(); } } else if (a === 'toggle-visibility') { var v = get(selected); if (v && !v.locked) { v.visible = !v.visible; render(v); save(); } } else if (a === 'rotate-left') rotate(-15); else if (a === 'rotate-right') rotate(15); else if (a === 'lock') { var o = get(selected); if (o) { o.locked = !o.locked; render(o); inspector(); save(); } } }
  function init() {
    surface.classList.add('studio-canvas-surface'); surface.tabIndex = 0; surface.setAttribute('aria-label', 'Editable Love Letter canvas');
    var base = ids.map(function (id, i) { var shape = id === 'pvFrame', roles = { pvTitle: 'title', pvTo: 'recipient', pvMsg: 'message', pvFrom: 'signature', pvMeta: 'meta' }; return { id: id, role: roles[id] || 'decoration', type: shape ? 'shape' : 'text', style: defaults[id].style || (shape ? 'ring' : ''), color: defaults[id].color || (shape ? '#f4c400' : ''), el: $(id), x: defaults[id].x, y: defaults[id].y, w: defaults[id].w, h: defaults[id].h, rotation: 0, z: defaults[id].z != null ? defaults[id].z : i + 1, opacity: 1, visible: defaults[id].visible !== false, locked: false, isDefault: true }; });
    var saved = load(), byId = {}; (saved || []).forEach(function (o) { byId[o.id] = o; });
    base.forEach(function (o) { if (byId[o.id]) Object.assign(o, byId[o.id], { el: $(o.id), isDefault: true }); });
    objects = base.concat((saved || []).filter(function (o) { return ids.indexOf(o.id) < 0; }).map(function (o) { o.el = null; o.isDefault = false; return o; })); z = objects.reduce(function (n, o) { return Math.max(n, o.z || 0); }, 10); all();
    surface.addEventListener('pointermove', move); surface.addEventListener('pointerup', end); surface.addEventListener('pointercancel', end); surface.addEventListener('keydown', keys);
    document.addEventListener('click', action);
    if ($('canvasText')) $('canvasText').addEventListener('input', function () { var o = get(selected); if (!o || o.locked || o.type !== 'text') return; o.el.textContent = this.value; if (!o.isDefault) o.text = this.value; handles(o.el); save(); });
    if ($('canvasColor')) $('canvasColor').addEventListener('input', function () { var o = get(selected); if (o && !o.locked) { o.color = this.value; o.styleCustomized = true; render(o); save(); } });
    if ($('canvasOpacity')) $('canvasOpacity').addEventListener('input', function () { var o = get(selected); if (o && !o.locked) { o.opacity = +this.value / 100; render(o); save(); } });
    if ($('canvasImage')) $('canvasImage').addEventListener('input', function () { var o = get(selected); if (!o || o.locked || o.type !== 'image') return; o.url = /^https:\/\//i.test(this.value) ? this.value.slice(0, 1000) : ''; element(o); render(o); save(); });
    if ($('canvasShapeStyle')) $('canvasShapeStyle').addEventListener('change', function () { var o = get(selected); if (!o || o.locked || o.type !== 'shape') return; o.style = this.value; o.styleCustomized = true; element(o); render(o); save(); });
    ['fTitle', 'fTo', 'fFrom', 'fMsg', 'fQuizQ', 'fDays'].forEach(function (id) { var f = $(id); if (f) f.addEventListener('input', function () { setTimeout(all, 0); }); });
    window.addEventListener('love-studio:preview-redraw', function () { all(); });
    document.addEventListener('click', function (e) { if (e.target.closest('.studio-stage') && !e.target.closest('#preview')) select(null); });
    status('Select an object to edit the canvas');
  }
  init();
  function replaceDocument(doc) {
    var incoming = doc && Array.isArray(doc.objects) ? doc.objects : [];
    objects.forEach(function (o) { if (!o.isDefault && o.el) o.el.remove(); });
    var base = ids.map(function (id, i) { var shape = id === 'pvFrame', roles = { pvTitle: 'title', pvTo: 'recipient', pvMsg: 'message', pvFrom: 'signature', pvMeta: 'meta' }; return { id: id, role: roles[id] || 'decoration', type: shape ? 'shape' : 'text', style: defaults[id].style || (shape ? 'ring' : ''), color: defaults[id].color || (shape ? '#f4c400' : ''), el: $(id), x: defaults[id].x, y: defaults[id].y, w: defaults[id].w, h: defaults[id].h, rotation: 0, z: defaults[id].z != null ? defaults[id].z : i + 1, opacity: 1, visible: defaults[id].visible !== false, locked: false, isDefault: true }; });
    var byId = {}; incoming.forEach(function (o) { byId[o.id] = o; });
    base.forEach(function (o) { if (byId[o.id]) Object.assign(o, byId[o.id], { el: $(o.id), isDefault: true }); });
    objects = base.concat(incoming.filter(function (o) { return ids.indexOf(o.id) < 0; }).map(function (o) { o.el = null; o.isDefault = false; return o; }));
    z = objects.reduce(function (n, o) { return Math.max(n, o.z || 0); }, 10); all();
  }
  window.LoveStudioCanvas = {
    getDocument: function () { return { version: 2, objects: objects.map(clean) }; },
    replaceDocument: replaceDocument,
    refresh: all
  };
})();
