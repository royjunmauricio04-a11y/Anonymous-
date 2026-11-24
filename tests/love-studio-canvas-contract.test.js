const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'love-create.html'), 'utf8');
const canvas = fs.readFileSync(path.join(__dirname, '..', 'love-studio-canvas.js'), 'utf8');

test('Phase 2 Love Letter canvas exposes object tools and an accessible inspector', () => {
  for (const action of ['add-text', 'add-shape', 'add-sticker', 'add-image', 'add-frame', 'duplicate', 'delete', 'front', 'back', 'center', 'toggle-visibility', 'rotate-left', 'rotate-right', 'lock']) {
    assert.match(html, new RegExp(`data-canvas-action="${action}"`), `missing canvas action ${action}`);
  }
  assert.match(html, /id="canvasInspector" hidden/);
  assert.match(html, /id="canvasStatus" role="status" aria-live="polite"/);
  assert.match(html, /id="pvFrame"/);
  assert.match(html, /id="canvasShapeStyle"/);
  assert.match(html, /src="love-studio-canvas\.js"/);
});

test('Phase 2 canvas supports touch gestures, keyboard movement, and object transforms', () => {
  assert.match(canvas, /pointerdown/);
  assert.match(canvas, /pointermove/);
  assert.match(canvas, /data-handle/);
  assert.match(canvas, /mode === 'rotate'/);
  assert.match(canvas, /ArrowLeft/);
  assert.match(canvas, /ArrowRight/);
  assert.match(canvas, /ArrowUp/);
  assert.match(canvas, /ArrowDown/);
  assert.match(canvas, /o\.z/);
  assert.match(canvas, /canvasImage/);
  assert.match(canvas, /shapeStyle/);
  assert.match(canvas, /style: 'ring'/);
  assert.match(canvas, /\^https:/);
});

test('Phase 2 canvas persistence is account-scoped, expiring, and versioned', () => {
  assert.match(canvas, /anon-love-canvas-v2:/);
  assert.match(canvas, /14 \* 24 \* 60 \* 60 \* 1000/);
  assert.match(canvas, /version: 2/);
  assert.match(canvas, /s\.user\.id/);
  assert.match(canvas, /love-studio:canvas-change/);
});
