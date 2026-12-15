const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'love-code-import.js'), 'utf8');
function importer() {
  const window = {};
  vm.runInNewContext(source, { window, unescape, encodeURIComponent, String, Array, Object, RegExp, Error, Number });
  return window.LoveCodeImport;
}

test('bundles one HTML entry and inlines its uploaded CSS, JavaScript, and image assets', () => {
  const helper = importer();
  const result = helper.bundle([
    { path: 'project/index.html', size: 120, text: '<!doctype html><html><head><link rel="stylesheet" href="css/site.css"></head><body><img src="img/heart.png"><script src="js/site.js"></script></body></html>' },
    { path: 'project/css/site.css', size: 70, text: 'body{background:#fff} .hero{background-image:url("../img/heart.png")}' },
    { path: 'project/js/site.js', size: 32, text: 'document.title="Love";' },
    { path: 'project/img/heart.png', size: 20, dataUrl: 'data:image/png;base64,QUJD' }
  ]);
  assert.equal(result.entry, 'project/index.html');
  assert.equal(result.files, 4);
  assert.match(result.html, /<style>body\{background:#fff\}/);
  assert.match(result.html, /<script\s*>document.title="Love";<\/script>/);
  assert.equal((result.html.match(/data:image\/png;base64,QUJD/g) || []).length, 2);
});

test('rejects missing or multiple HTML entries and oversized project imports', () => {
  const helper = importer();
  assert.throws(() => helper.bundle([{ path: 'main.js', size: 2, text: 'ok' }]), /Include one \.html file/);
  assert.throws(() => helper.bundle([{ path: 'index.html', size: 1, text: '<p/>' }, { path: 'about.html', size: 1, text: '<p/>' }]), /one HTML entry page/);
  assert.throws(() => helper.bundle(Array.from({ length: helper.MAX_FILES + 1 }, (_, i) => ({ path: i + '.txt', size: 1, text: 'x' }))), /no more than/);
  assert.throws(() => helper.bundle([{ path: 'index.html', size: helper.MAX_SOURCE_BYTES + 1, text: '<p>too large</p>' }]), /1\.5 MB import limit/);
});

test('leaves remote resources untouched for the sandbox CSP to block', () => {
  const helper = importer();
  const result = helper.bundle([{ path: 'index.html', size: 90, text: '<link rel="stylesheet" href="https://example.com/app.css"><img src="https://example.com/remote.png"><script src="https://example.com/app.js"></script>' }]);
  assert.match(result.html, /https:\/\/example\.com\/app\.css/);
  assert.match(result.html, /https:\/\/example\.com\/remote\.png/);
  assert.match(result.html, /https:\/\/example\.com\/app\.js/);
});
