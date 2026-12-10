/* Love Letter code import: untrusted HTML runs only in an opaque-origin sandboxed iframe. */
(function (w) {
  'use strict';
  var MAX_CODE_LENGTH = 20000;
  var POLICY = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: blob:; media-src data: blob:; font-src data:; style-src \'unsafe-inline\' data:; script-src \'unsafe-inline\'; connect-src \'none\'; frame-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">';
  function clean(code) { return typeof code === 'string' && code.length <= MAX_CODE_LENGTH ? code : ''; }
  function documentFor(code) {
    return '<!doctype html><html><head><meta charset="utf-8">' + POLICY +
      '<style>html,body{width:100%;height:100%;margin:0;overflow:hidden}*{box-sizing:border-box}</style>' +
      '</head><body>' + clean(code) + '</body></html>';
  }
  function removeFrames(root) {
    if (!root) return;
    [].forEach.call(root.querySelectorAll('iframe[data-love-safe-frame]'), function (frame) { frame.remove(); });
  }
  function mount(root, code, className, title) {
    var html = clean(code);
    if (!root || !html.trim()) return null;
    var frame = document.createElement('iframe');
    frame.className = className || 'love-safe-code-frame';
    frame.title = title || 'AI-generated Love Letter preview';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.setAttribute('loading', 'lazy');
    frame.setAttribute('data-love-safe-frame', '1');
    frame.srcdoc = documentFor(html);
    root.appendChild(frame);
    return frame;
  }
  function renderStudio(root, code) {
    var html = clean(code);
    removeFrames(root);
    if (!root) return false;
    root.classList.toggle('has-custom-code', !!html.trim());
    if (!html.trim()) return false;
    return !!mount(root, html, 'love-studio-code-frame', 'Sandboxed AI-generated Love Letter preview');
  }
  w.LoveSafeCode = { MAX_CODE_LENGTH: MAX_CODE_LENGTH, clean: clean, mount: mount, renderStudio: renderStudio };
})(window);
