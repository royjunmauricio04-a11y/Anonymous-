const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('the selected message-card design fills the latest-main opened-message view', () => {
  assert.match(app, /function applyDetailBackground\(cls, style\)/);
  assert.match(app, /applyDetailBackground\(cls, c\)/);
  assert.match(app, /document\.body\.classList\.add\(cls, 'message-view-bg'\)/);
  assert.match(css, /body:has\(#home\)\{background:var\(--bg\)!important/);
  assert.match(css, /body:has\(#home\)\.message-view-bg\{\s*background:var\(--card-bg,var\(--bg\)\)!important/);
  assert.match(css, /body\.message-view-bg main\{background:transparent!important\}/);
  assert.match(css, /#detail\.has-detail-bg \.dstage\.has-style\{background:transparent/);
  assert.match(css, /#detail\.has-detail-bg \.hi/);
});

test('the selected background is cleared on navigation and explained in Customize', () => {
  assert.match(app, /function clearDetailBackground\(\)/);
  assert.match(app, /body\.classList\.remove\('message-view-bg'\)/);
  assert.match(app, /function tab\(t, fromPop\) \{\s*clearDetailBackground\(\)/);
  assert.match(html, /selected message-card background fills the entire opened view/i);
});
