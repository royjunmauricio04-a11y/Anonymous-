/* Love Letter Studio Phase 6 recipient renderer for optional v3 documents. */
(function () {
  'use strict';
  var active = 0, pages = [], audio = null, timer = null;
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function reduceMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function stopAudio() { if (audio) { audio.pause(); audio = null; } clearTimeout(timer); }
  function playAudio(p) { stopAudio(); if (!p.audio || !/^https:\/\//i.test(p.audio.url)) return; audio = new Audio(p.audio.url); audio.loop = true; audio.volume = Math.max(0, Math.min(1, (p.audio.volume == null ? 65 : p.audio.volume) / 100)); audio.play().catch(function () {}); }
  function objectHtml(o) {
    var style = 'left:' + (+o.x || 50) + '%;top:' + (+o.y || 50) + '%;width:' + (+o.w || 40) + '%;height:' + (+o.h || 12) + '%;z-index:' + (+o.z || 1) + ';opacity:' + (o.visible === false ? 0 : o.opacity == null ? 1 : o.opacity) + ';transform:translate(-50%,-50%) rotate(' + (+o.rotation || 0) + 'deg);';
    if (o.type === 'image' && /^https:\/\//i.test(o.url || '')) return '<div class="recipient-object recipient-image" style="' + style + '"><img src="' + esc(o.url) + '" alt=""></div>';
    if (o.type === 'shape') { var shapeStyle = o.style || 'fill', color = esc(o.color || '#E5334B'); if (shapeStyle === 'ring') style += 'background:transparent;border:clamp(3px,1cqw,9px) solid ' + color + ';border-radius:48% 52% 50% 46%;box-shadow:8px 4px 0 -2px ' + color + ',-5px -3px 0 -3px ' + color + ';color:' + color + ';'; else if (shapeStyle === 'dashed') style += 'background:transparent;border:clamp(2px,.7cqw,6px) dashed ' + color + ';border-radius:20px;color:' + color + ';'; else if (shapeStyle === 'underline') style += 'background:transparent;border-bottom:clamp(3px,.9cqw,7px) solid ' + color + ';color:' + color + ';'; else style += 'background:' + color + ';'; return '<div class="recipient-object recipient-shape" style="' + style + '"></div>'; }
    if (o.type === 'sticker') return '<div class="recipient-object recipient-sticker" style="' + style + 'color:' + esc(o.color || '#E5334B') + '">' + esc(o.text || '💗') + '</div>';
    return '<div class="recipient-object recipient-text" style="' + style + 'color:' + esc(o.color || 'inherit') + '">' + esc(o.text || '') + '</div>';
  }
  function show(i) {
    active = Math.max(0, Math.min(pages.length - 1, i)); var p = pages[active], box = $('recipientDocument'); if (!box || !p) return;
    [].forEach.call(box.querySelectorAll('.recipient-page'), function (el, n) { el.hidden = n !== active; el.classList.remove('recipient-page-play'); });
    var current = box.querySelector('.recipient-page[data-page="' + active + '"]'); if (current) { current.style.background = p.background || ''; current.dataset.transition = p.transition || 'fade'; void current.offsetWidth; if (!reduceMotion() && p.transition !== 'none') current.classList.add('recipient-page-play'); }
    [].forEach.call(box.querySelectorAll('[data-recipient-page]'), function (b) { b.setAttribute('aria-current', +b.dataset.recipientPage === active ? 'page' : 'false'); });
    playAudio(p); clearTimeout(timer); if (pages.length > 1) timer = setTimeout(function () { show((active + 1) % pages.length); }, Math.max(1, +p.duration || 6) * 1000);
  }
  function render(doc) {
    if (!doc || !Array.isArray(doc.pages) || !doc.pages.length) return false;
    pages = doc.pages; var box = $('recipientDocument'); if (!box) return false; box.hidden = false; active = 0;
    box.innerHTML = '<div class="recipient-page-tabs" role="tablist" aria-label="Letter pages">' + pages.map(function (p, i) { return '<button type="button" data-recipient-page="' + i + '" aria-current="' + (i === 0 ? 'page' : 'false') + '">' + esc(p.name || ('Page ' + (i + 1))) + '</button>'; }).join('') + '</div>' + pages.map(function (p, i) { return '<section class="recipient-page" data-page="' + i + '" role="tabpanel"' + (i ? ' hidden' : '') + '>' + (p.objects || []).filter(function (o) { return o.visible !== false; }).map(objectHtml).join('') + '</section>'; }).join('');
    box.onclick = function (e) { var b = e.target.closest('[data-recipient-page]'); if (b) show(+b.dataset.recipientPage); };
    show(0); return true;
  }
  window.LoveRecipientDocument = { render: render, stop: stopAudio };
})();
