/* Shared, data-driven page layouts for the Love Letter Studio. */
(function (root) {
  'use strict';
  var templates = [
    { id: 'romantic', name: 'Romantic', background: '#fff0f3', ink: '#5b2432', accent: '#c74661',
      objects: [
        { role: 'title', x: 50, y: 12, w: 86, h: 9, fontFamily: 'Georgia, serif', fontSize: '7cqw', fontWeight: '700', textAlign: 'center' },
        { role: 'recipient', x: 50, y: 25, w: 82, h: 9, fontFamily: 'Georgia, serif', fontSize: '5.4cqw', fontWeight: '600', textAlign: 'center' },
        { role: 'image', x: 50, y: 41, w: 58, h: 22 },
        { role: 'message', x: 50, y: 57, w: 84, h: 33, fontFamily: 'Georgia, serif', fontSize: '5.1cqw', fontWeight: '400', textAlign: 'center' },
        { role: 'signature', x: 50, y: 82, w: 78, h: 8, fontFamily: 'Georgia, serif', fontSize: '5.4cqw', fontWeight: '600', textAlign: 'center' },
        { role: 'meta', x: 50, y: 94, w: 88, h: 6, fontFamily: 'sans-serif', fontSize: '3cqw', fontWeight: '500', textAlign: 'center' },
        { role: 'decoration', type: 'shape', id: 'tpl-romantic-heart', x: 50, y: 50, w: 91, h: 94, color: '#e9a6b2', style: 'ring', z: 0, opacity: 0.48 }
      ] },
    { id: 'minimal', name: 'Minimal', background: '#fffdf9', ink: '#2d2b2a', accent: '#74645c',
      objects: [
        { role: 'title', x: 50, y: 13, w: 76, h: 9, fontFamily: 'Arial, sans-serif', fontSize: '5.7cqw', fontWeight: '700', textAlign: 'left' },
        { role: 'recipient', x: 50, y: 27, w: 76, h: 8, fontFamily: 'Arial, sans-serif', fontSize: '4.2cqw', fontWeight: '500', textAlign: 'left' },
        { role: 'image', x: 50, y: 42, w: 72, h: 25 },
        { role: 'message', x: 50, y: 59, w: 76, h: 34, fontFamily: 'Arial, sans-serif', fontSize: '4.3cqw', fontWeight: '400', textAlign: 'left' },
        { role: 'signature', x: 50, y: 83, w: 76, h: 8, fontFamily: 'Arial, sans-serif', fontSize: '4.2cqw', fontWeight: '600', textAlign: 'left' },
        { role: 'meta', x: 50, y: 94, w: 76, h: 6, fontFamily: 'Arial, sans-serif', fontSize: '2.7cqw', fontWeight: '400', textAlign: 'left' },
        { role: 'decoration', type: 'shape', id: 'tpl-minimal-rule', x: 17, y: 20, w: 23, h: 1, color: '#b8aaa1', style: 'underline', z: 0, opacity: 0.8 }
      ] },
    { id: 'scrapbook', name: 'Scrapbook', background: '#fff7ed', ink: '#513a2d', accent: '#b45a47',
      objects: [
        { role: 'title', x: 50, y: 13, w: 88, h: 11, fontFamily: 'Georgia, serif', fontSize: '7.4cqw', fontWeight: '700', textAlign: 'center', rotation: -2 },
        { role: 'recipient', x: 50, y: 27, w: 78, h: 8, fontFamily: 'cursive', fontSize: '5.2cqw', fontWeight: '600', textAlign: 'center', rotation: 1 },
        { role: 'image', x: 50, y: 43, w: 63, h: 23, rotation: -2 },
        { role: 'message', x: 50, y: 62, w: 86, h: 30, fontFamily: 'Georgia, serif', fontSize: '4.7cqw', fontWeight: '400', textAlign: 'center', rotation: 1 },
        { role: 'signature', x: 50, y: 83, w: 78, h: 8, fontFamily: 'cursive', fontSize: '5.5cqw', fontWeight: '600', textAlign: 'center', rotation: -2 },
        { role: 'meta', x: 50, y: 94, w: 88, h: 6, fontFamily: 'sans-serif', fontSize: '2.8cqw', fontWeight: '500', textAlign: 'center' },
        { role: 'decoration', type: 'shape', id: 'tpl-scrapbook-note', x: 50, y: 48, w: 88, h: 45, color: '#f5dfbd', style: 'fill', z: 0, opacity: 0.46 },
        { role: 'decoration', type: 'sticker', id: 'tpl-scrapbook-spark', text: '✦', x: 88, y: 11, w: 12, h: 10, color: '#c47e3b', z: 1, opacity: 0.9 }
      ] },
    { id: 'polaroid', name: 'Polaroid', background: '#f3efe9', ink: '#292421', accent: '#775c4b',
      objects: [
        { role: 'title', x: 50, y: 10, w: 86, h: 8, fontFamily: 'Arial, sans-serif', fontSize: '5.8cqw', fontWeight: '700', textAlign: 'center' },
        { role: 'recipient', x: 50, y: 20, w: 82, h: 7, fontFamily: 'Arial, sans-serif', fontSize: '4cqw', fontWeight: '500', textAlign: 'center' },
        { role: 'image', x: 50, y: 43, w: 72, h: 39, rotation: -1 },
        { role: 'message', x: 50, y: 70, w: 82, h: 19, fontFamily: 'cursive', fontSize: '4.6cqw', fontWeight: '400', textAlign: 'center' },
        { role: 'signature', x: 50, y: 87, w: 80, h: 7, fontFamily: 'cursive', fontSize: '4.8cqw', fontWeight: '600', textAlign: 'center' },
        { role: 'meta', x: 50, y: 96, w: 88, h: 5, fontFamily: 'Arial, sans-serif', fontSize: '2.5cqw', fontWeight: '400', textAlign: 'center' },
        { role: 'decoration', type: 'shape', id: 'tpl-polaroid-frame', x: 50, y: 45, w: 80, h: 52, color: '#fffdfa', style: 'fill', z: 1, opacity: 1 },
        { role: 'decoration', type: 'shape', id: 'tpl-polaroid-tape', x: 50, y: 17, w: 24, h: 4, color: '#dfbe9a', style: 'fill', z: 2, rotation: -3, opacity: 0.72 }
      ] },
    { id: 'journal', name: 'Journal', background: '#f5f2e8', ink: '#3d493c', accent: '#68795f',
      objects: [
        { role: 'title', x: 53, y: 12, w: 78, h: 9, fontFamily: 'Georgia, serif', fontSize: '6.5cqw', fontWeight: '700', textAlign: 'left' },
        { role: 'recipient', x: 53, y: 25, w: 78, h: 8, fontFamily: 'Georgia, serif', fontSize: '4.4cqw', fontWeight: '400', textAlign: 'left' },
        { role: 'image', x: 50, y: 42, w: 68, h: 22 },
        { role: 'message', x: 53, y: 59, w: 78, h: 35, fontFamily: 'Georgia, serif', fontSize: '4.6cqw', fontWeight: '400', textAlign: 'left' },
        { role: 'signature', x: 53, y: 84, w: 78, h: 8, fontFamily: 'cursive', fontSize: '5cqw', fontWeight: '600', textAlign: 'left' },
        { role: 'meta', x: 53, y: 95, w: 78, h: 5, fontFamily: 'Georgia, serif', fontSize: '2.8cqw', fontWeight: '400', textAlign: 'left' },
        { role: 'decoration', type: 'shape', id: 'tpl-journal-margin', x: 9, y: 50, w: 1, h: 88, color: '#c98d80', style: 'underline', z: 0, opacity: 0.7 }
      ] },
    { id: 'cinematic', name: 'Cinematic', background: '#191827', ink: '#fff4df', accent: '#d6ad72',
      objects: [
        { role: 'title', x: 50, y: 16, w: 90, h: 12, fontFamily: 'Georgia, serif', fontSize: '7.4cqw', fontWeight: '700', textAlign: 'center', letterSpacing: '.04em' },
        { role: 'recipient', x: 50, y: 31, w: 84, h: 8, fontFamily: 'Arial, sans-serif', fontSize: '4.2cqw', fontWeight: '500', textAlign: 'center', letterSpacing: '.08em' },
        { role: 'image', x: 50, y: 48, w: 78, h: 24 },
        { role: 'message', x: 50, y: 61, w: 86, h: 31, fontFamily: 'Georgia, serif', fontSize: '4.8cqw', fontWeight: '400', textAlign: 'center' },
        { role: 'signature', x: 50, y: 85, w: 78, h: 8, fontFamily: 'Georgia, serif', fontSize: '5cqw', fontWeight: '600', textAlign: 'center' },
        { role: 'meta', x: 50, y: 96, w: 88, h: 5, fontFamily: 'Arial, sans-serif', fontSize: '2.6cqw', fontWeight: '400', textAlign: 'center', letterSpacing: '.1em' },
        { role: 'decoration', type: 'shape', id: 'tpl-cinematic-rule-top', x: 50, y: 7, w: 74, h: 1, color: '#d6ad72', style: 'underline', z: 0, opacity: 0.8 },
        { role: 'decoration', type: 'shape', id: 'tpl-cinematic-rule-bottom', x: 50, y: 91, w: 74, h: 1, color: '#d6ad72', style: 'underline', z: 0, opacity: 0.8 }
      ] }
  ];
  var byId = Object.create(null);
  templates.forEach(function (t) { byId[t.id] = t; });
  var roleById = { pvTitle: 'title', pvTo: 'recipient', pvMsg: 'message', pvFrom: 'signature', pvMeta: 'meta' };
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function roleOf(o) { return o.role || roleById[o.id] || (o.type === 'image' ? 'image' : o.type === 'sticker' ? 'sticker' : 'custom'); }
  function apply(page, id) {
    var template = byId[id] || byId.romantic;
    var next = clone(page || {}), objects = Array.isArray(next.objects) ? next.objects.map(clone) : [];
    var layout = template.objects, decorIds = Object.create(null), imagePreset = null, stickerPreset = null;
    layout.forEach(function (preset) {
      if (preset.role === 'decoration') decorIds[preset.id] = true;
      if (preset.role === 'image') imagePreset = preset;
      if (preset.role === 'sticker') stickerPreset = preset;
    });
    objects = objects.filter(function (o) { return !(o.templateOwned && String(o.id || '').indexOf('tpl-') === 0); });
    var grouped = { image: 0, sticker: 0 };
    objects = objects.map(function (o) {
      var role = roleOf(o), preset = layout.filter(function (x) { return x.role === role; })[0];
      if (!preset && role === 'image') preset = imagePreset;
      if (!preset && role === 'sticker') preset = stickerPreset || { role: 'sticker', x: 87, y: 23, w: 12, h: 10, z: o.z };
      if (!preset || role === 'decoration' || role === 'custom') return o;
      var placement = clone(preset);
      if (role === 'image' || role === 'sticker') {
        var count = grouped[role]++;
        placement.x = Math.max(8, Math.min(92, placement.x + (count % 2 ? 9 : count ? -9 : 0)));
        placement.y = Math.max(8, Math.min(92, placement.y + Math.floor(count / 2) * 10));
      }
      ['x', 'y', 'w', 'h', 'rotation', 'z', 'fontFamily', 'fontSize', 'fontWeight', 'textAlign', 'letterSpacing'].forEach(function (key) {
        if (placement[key] != null) o[key] = placement[key];
      });
      o.role = role;
      if (!o.styleCustomized) {
        if (role === 'decoration') o.color = placement.color || template.accent;
        else if (role === 'title' || role === 'message' || role === 'recipient' || role === 'signature' || role === 'meta') o.color = template.ink;
        else if (role === 'sticker') o.color = template.accent;
        if (placement.style) o.style = placement.style;
      }
      return o;
    });
    layout.forEach(function (preset, index) {
      if (preset.role !== 'decoration') return;
      var item = Object.assign({ id: preset.id || ('tpl-' + template.id + '-' + index), role: 'decoration', templateOwned: true, type: preset.type || 'shape', text: preset.text || '', url: '', color: preset.color || template.accent, style: preset.style || 'fill', x: 50, y: 50, w: 8, h: 8, rotation: 0, z: 0, opacity: 1, visible: true, locked: false, styleCustomized: false }, preset);
      item.role = 'decoration'; item.templateOwned = true; item.color = preset.color || template.accent;
      objects.push(item);
    });
    next.template = template.id; next.background = template.background; next.objects = objects;
    return next;
  }
  var api = { templates: templates, get: function (id) { return byId[id] || null; }, apply: apply, roleOf: roleOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LoveStudioTemplates = api;
})(typeof window !== 'undefined' ? window : globalThis);
