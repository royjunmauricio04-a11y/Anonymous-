/* Bundle a small static project into one HTML document for sandboxed preview and publishing. */
(function (w) {
  'use strict';
  var MAX_FILES = 24;
  var MAX_SOURCE_BYTES = 1572864;
  var MAX_HTML_BYTES = 2097152;
  function byteLength(value) { try { return unescape(encodeURIComponent(String(value))).length; } catch (e) { return Infinity; } }
  function normalize(path) {
    var value = String(path || '').trim().replace(/\\/g, '/');
    try { value = decodeURIComponent(value); } catch (e) {}
    value = value.split(/[?#]/, 1)[0].replace(/^\/+/, '');
    var parts = [];
    value.split('/').forEach(function (part) {
      if (!part || part === '.') return;
      if (part === '..') { if (parts.length) parts.pop(); return; }
      parts.push(part);
    });
    return parts.join('/');
  }
  function escapeRawText(value, tag) {
    var re = new RegExp('</' + tag, 'gi');
    return String(value || '').replace(re, '<\\/' + tag);
  }
  function isExternal(ref) { return /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(String(ref || '').trim()); }
  function bundle(files) {
    if (!Array.isArray(files) || !files.length) throw new Error('Choose an HTML file and any local CSS, JavaScript, or assets.');
    if (files.length > MAX_FILES) throw new Error('Select no more than ' + MAX_FILES + ' files at once.');
    var sourceBytes = files.reduce(function (sum, file) { return sum + Math.max(0, Number(file.size) || byteLength(file.text || file.dataUrl || '')); }, 0);
    if (sourceBytes > MAX_SOURCE_BYTES) throw new Error('The selected files exceed the 1.5 MB import limit.');
    var entries = [], htmlEntries = [];
    files.forEach(function (file) {
      var path = normalize(file.path || file.name);
      if (!path) throw new Error('A selected file has an invalid path.');
      var ext = path.split('.').pop().toLowerCase();
      var entry = { path: path, ext: ext, text: typeof file.text === 'string' ? file.text : '', dataUrl: typeof file.dataUrl === 'string' ? file.dataUrl : '' };
      if (ext === 'html' || ext === 'htm') htmlEntries.push(entry);
      entries.push(entry);
    });
    if (!htmlEntries.length) throw new Error('Include one .html file (or paste a complete HTML page instead).');
    if (htmlEntries.length > 1) throw new Error('This beta imports one HTML entry page at a time. Choose index.html and its CSS, JavaScript, and assets.');
    var entryPage = htmlEntries[0];
    var byPath = Object.create(null), byName = Object.create(null);
    entries.forEach(function (entry) {
      byPath[entry.path] = entry;
      var name = entry.path.split('/').pop().toLowerCase();
      (byName[name] || (byName[name] = [])).push(entry);
    });
    function resolve(ref, basePath) {
      var raw = String(ref || '').trim();
      if (!raw || isExternal(raw)) return null;
      var decoded = raw.split(/[?#]/, 1)[0];
      var dir = String(basePath || '').split('/').slice(0, -1).join('/');
      var candidates = [normalize((dir ? dir + '/' : '') + decoded), normalize(decoded)];
      for (var i = 0; i < candidates.length; i++) if (candidates[i] && byPath[candidates[i]]) return byPath[candidates[i]];
      var basename = normalize(decoded).split('/').pop().toLowerCase();
      return basename && byName[basename] && byName[basename].length === 1 ? byName[basename][0] : null;
    }
    function cssAssets(css, basePath) {
      return String(css || '').replace(/url\(\s*(["']?)(.*?)\1\s*\)/gi, function (whole, quote, ref) {
        var asset = resolve(ref, basePath);
        return asset && asset.dataUrl ? 'url("' + asset.dataUrl.replace(/"/g, '%22') + '")' : whole;
      });
    }
    function inlineCssFile(cssEntry) { return '<style>' + escapeRawText(cssAssets(cssEntry.text, cssEntry.path), 'style') + '</style>'; }
    var html = entryPage.text;
    if (!html) throw new Error('Could not read the HTML file.');
    html = html.replace(/<link\b([^>]*?)\bhref=(["'])([^"']+)\2([^>]*)>/gi, function (whole, before, quote, href, after) {
      var asset = resolve(href, entryPage.path);
      if (!asset || asset.ext !== 'css' || typeof asset.text !== 'string') return whole;
      return inlineCssFile(asset);
    });
    html = html.replace(/<script\b([^>]*?)\bsrc=(["'])([^"']+)\2([^>]*)>\s*<\/script\s*>/gi, function (whole, before, quote, src, after) {
      var asset = resolve(src, entryPage.path);
      if (!asset || asset.ext !== 'js' || typeof asset.text !== 'string') return whole;
      return '<script' + before + after + '>' + escapeRawText(asset.text, 'script') + '</script>';
    });
    html = html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi, function (whole, attrs, css) {
      return '<style' + attrs + '>' + escapeRawText(cssAssets(css, entryPage.path), 'style') + '</style>';
    });
    html = html.replace(/\b(src|poster|href)=(["'])([^"']+)\2/gi, function (whole, attr, quote, ref) {
      var asset = resolve(ref, entryPage.path);
      if (!asset || !asset.dataUrl || asset.ext === 'html' || asset.ext === 'htm' || asset.ext === 'css' || asset.ext === 'js') return whole;
      return attr + '=' + quote + asset.dataUrl + quote;
    });
    if (byteLength(html) > MAX_HTML_BYTES) throw new Error('The bundled website exceeds the 2 MB publish limit. Reduce the image/assets and try again.');
    return { html: html, entry: entryPage.path, files: entries.length, bytes: byteLength(html) };
  }
  w.LoveCodeImport = { MAX_FILES: MAX_FILES, MAX_SOURCE_BYTES: MAX_SOURCE_BYTES, MAX_HTML_BYTES: MAX_HTML_BYTES, bundle: bundle };
})(window);
