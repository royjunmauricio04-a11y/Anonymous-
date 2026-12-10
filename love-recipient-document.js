/* Love Letter Studio Phase 6 recipient renderer for optional v3 documents. */
(function () {
  'use strict';
  var active = 0, pages = [], audio = null, timer = null;
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function num(v, fallback, min, max) { var n = Number(v); return isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback; }
  function color(v, fallback) { return /^#[0-9a-f]{6}$/i.test(v || '') ? v : fallback; }
  function fontFamily(v) { return /^(Georgia, serif|Arial, sans-serif|cursive|sans-serif)$/i.test(v || '') ? v : ''; }
  function fontSize(v) { return /^(\d+(?:\.\d+)?)(cqw|px|rem|em)$/.test(v || '') ? v : ''; }
  function extraTextStyle(o) { var s = '', family = fontFamily(o.fontFamily), size = fontSize(o.fontSize), weight = /^(400|500|600|700|800)$/.test(String(o.fontWeight || '')) ? o.fontWeight : '', align = /^(left|center|right|justify)$/.test(o.textAlign || '') ? o.textAlign : '', spacing = /^-?\d+(?:\.\d+)?(?:em|px)$/.test(o.letterSpacing || '') ? o.letterSpacing : ''; if (family) s += 'font-family:' + family + ';'; if (size) s += 'font-size:' + size + ';'; if (weight) s += 'font-weight:' + weight + ';'; if (align) s += 'text-align:' + align + ';'; if (spacing) s += 'letter-spacing:' + spacing + ';'; return s; }
  function reduceMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function stopAudio() { if (audio) { audio.pause(); audio = null; } clearTimeout(timer); }
  function playAudio(p) { stopAudio(); if (!p.audio || !/^https:\/\//i.test(p.audio.url)) return; audio = new Audio(p.audio.url); audio.loop = true; audio.volume = Math.max(0, Math.min(1, (p.audio.volume == null ? 65 : p.audio.volume) / 100)); audio.play().catch(function () {}); }
  function objectHtml(o) {
    var style = 'left:' + num(o.x, 50, 0, 100) + '%;top:' + num(o.y, 50, 0, 100) + '%;width:' + num(o.w, 40, 1, 100) + '%;height:' + num(o.h, 12, 1, 100) + '%;z-index:' + Math.round(num(o.z, 1, 0, 10000)) + ';opacity:' + (o.visible === false ? 0 : num(o.opacity, 1, 0, 1)) + ';transform:translate(-50%,-50%) rotate(' + num(o.rotation, 0, -360, 360) + 'deg);';
    style += extraTextStyle(o);
    if (o.type === 'image' && /^https:\/\//i.test(o.url || '')) return '<div class="recipient-object recipient-image" style="' + style + '"><img src="' + esc(o.url) + '" alt=""></div>';
    if (o.type === 'shape') { var shapeStyle = /^(fill|ring|dashed|underline)$/.test(o.style || '') ? o.style : 'fill', shapeColor = color(o.color, '#E5334B'); if (shapeStyle === 'ring') style += 'background:transparent;border:clamp(3px,1cqw,9px) solid ' + shapeColor + ';border-radius:48% 52% 50% 46%;box-shadow:8px 4px 0 -2px ' + shapeColor + ',-5px -3px 0 -3px ' + shapeColor + ';color:' + shapeColor + ';'; else if (shapeStyle === 'dashed') style += 'background:transparent;border:clamp(2px,.7cqw,6px) dashed ' + shapeColor + ';border-radius:20px;color:' + shapeColor + ';'; else if (shapeStyle === 'underline') style += 'background:transparent;border-bottom:clamp(3px,.9cqw,7px) solid ' + shapeColor + ';color:' + shapeColor + ';'; else style += 'background:' + shapeColor + ';'; return '<div class="recipient-object recipient-shape" style="' + style + '"></div>'; }
    if (o.type === 'sticker') return '<div class="recipient-object recipient-sticker" style="' + style + 'color:' + color(o.color, '#E5334B') + '">' + esc(o.text || '💗') + '</div>';
    return '<div class="recipient-object recipient-text" style="' + style + 'color:' + color(o.color, '#3a2a2e') + '">' + esc(o.text || '') + '</div>';
  }
  function show(i) {
    active = Math.max(0, Math.min(pages.length - 1, i)); var p = pages[active], box = $('recipientDocument'); if (!box || !p) return;
    [].forEach.call(box.querySelectorAll('.recipient-page'), function (el, n) { el.hidden = n !== active; el.classList.remove('recipient-page-play'); });
    var current = box.querySelector('.recipient-page[data-page="' + active + '"]'); if (current) { current.style.background = color(p.background, '#ffeef1'); current.dataset.transition = /^(fade|slide|zoom|none)$/.test(p.transition || '') ? p.transition : 'fade'; void current.offsetWidth; if (!reduceMotion() && p.transition !== 'none') current.classList.add('recipient-page-play'); }
    [].forEach.call(box.querySelectorAll('[data-recipient-page]'), function (b) { b.setAttribute('aria-current', +b.dataset.recipientPage === active ? 'page' : 'false'); });
    playAudio(p); clearTimeout(timer); if (pages.length > 1) timer = setTimeout(function () { show((active + 1) % pages.length); }, Math.max(1, +p.duration || 6) * 1000);
  }
  function render(doc) {
    if (!doc || !Array.isArray(doc.pages) || !doc.pages.length) return false;
    pages = doc.pages; var box = $('recipientDocument'); if (!box) return false; box.hidden = false; active = 0;
    box.innerHTML = '<div class="recipient-page-tabs" role="tablist" aria-label="Letter pages">' + pages.map(function (p, i) { return '<button type="button" data-recipient-page="' + i + '" aria-current="' + (i === 0 ? 'page' : 'false') + '">' + esc(p.name || ('Page ' + (i + 1))) + '</button>'; }).join('') + '</div>' + pages.map(function (p, i) { var t = /^(romantic|minimal|scrapbook|polaroid|journal|cinematic)$/.test(p.template || '') ? p.template : 'legacy', code = window.LoveSafeCode ? window.LoveSafeCode.clean(p.customCode || '') : '', content = code ? '' : (Array.isArray(p.objects) ? p.objects : []).filter(function (o) { return o && o.visible !== false; }).map(objectHtml).join(''); return '<section class="recipient-page" data-template="' + t + '" data-page="' + i + '" role="tabpanel"' + (i ? ' hidden' : '') + '>' + content + '</section>'; }).join('');
    pages.forEach(function (p, i) {
      var code = window.LoveSafeCode ? window.LoveSafeCode.clean(p.customCode || '') : '', target = box.querySelector('.recipient-page[data-page="' + i + '"]');
      if (code && target) window.LoveSafeCode.mount(target, code, 'recipient-code-frame', 'AI-generated Love Letter page');
    });
    box.onclick = function (e) { var b = e.target.closest('[data-recipient-page]'); if (b) show(+b.dataset.recipientPage); };
    show(0); return true;
  }
  window.LoveRecipientDocument = { render: render, stop: stopAudio };
})();
