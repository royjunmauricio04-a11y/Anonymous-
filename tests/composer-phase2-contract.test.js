const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');

test('recipient title uses a clear song or note context', () => {
  assert.match(app, /var detailTitle = isPublic \? 'A note for ' : 'A song for ';/);
  assert.doesNotMatch(app, /<h2 class="hi">Hello, /);
});

test('public composer keeps optional controls collapsed and hides them for private links', () => {
  assert.match(html, /<details class="advanced-options" id="advancedOptions">/);
  assert.match(html, /<summary>Customize public post <span>Optional<\/span><\/summary>/);
  assert.match(html, /id="fromWrap"/);
  assert.match(html, /id="postOptions"/);
  assert.match(app, /advanced\.hidden = hidden/);
  assert.match(app, /advanced\.open = false/);
  assert.match(css, /\.advanced-options summary/);
  assert.match(css, /\.advanced-options-body/);
});
