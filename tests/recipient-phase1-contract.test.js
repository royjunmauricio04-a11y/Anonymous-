const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');

test('recipient page uses a clean song card without visible preview badge or progress text', () => {
  assert.match(app, /class="dcard"/);
  assert.match(app, /class="dinfo"/);
  assert.match(app, /class="play' \+ cls/);
  assert.doesNotMatch(app, /class="pv"/);
  assert.doesNotMatch(app, /id="pnote"/);
  assert.match(css, /grid-template-columns:minmax\(104px,128px\) 1fr 58px/);
  assert.match(css, /#detail \.hand\{[^}]*padding:24px 20px 28px[^}]*line-height:1\.5/);
  assert.match(css, /#detail \.dstage\.has-style \.hand\{[^}]*padding:26px 18px 30px[^}]*line-height:1\.5/);
});

test('recipient page keeps automatic 30-second playback and clear next actions', () => {
  assert.match(app, /playAudioSegment\(u, b\.dataset\.start, b\.dataset\.end/);
  assert.match(app, /class="recipient-actions"/);
  assert.match(app, /id="replySong"/);
  assert.match(app, /id="shareCard"/);
  assert.match(css, /\.recipient-actions\{display:grid/);
});
