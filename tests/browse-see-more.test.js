const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');

test('long message cards offer an inline accessible See more control', () => {
  assert.match(app, /function messagePreview\(m\)/);
  assert.match(app, /text\.length <= 220/);
  assert.match(app, /class="see-more" aria-expanded="false"/);
  assert.match(app, /more\.textContent = expanded \? 'Show less' : 'See more'/);
  assert.match(app, /copy\.classList\.toggle\('expanded'\)/);
});

test('expanded message copy reveals the full text without changing card layout', () => {
  assert.match(css, /\.message-copy\.expanded \.clip\{display:block;-webkit-line-clamp:unset;overflow:visible\}/);
  assert.match(css, /\.message-copy \.see-more\{[^}]*cursor:pointer/);
});
