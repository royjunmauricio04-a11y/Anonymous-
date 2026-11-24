const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const root = path.join(__dirname, '..');
const templates = require(path.join(root, 'love-studio-templates.js'));
const creator = fs.readFileSync(path.join(root, 'love-create.html'), 'utf8');
const runtime = fs.readFileSync(path.join(root, 'love-studio-runtime.js'), 'utf8');
const canvas = fs.readFileSync(path.join(root, 'love-studio-canvas.js'), 'utf8');
const recipient = fs.readFileSync(path.join(root, 'love-recipient-document.js'), 'utf8');
const reader = fs.readFileSync(path.join(root, 'love.html'), 'utf8');

test('template catalog contains six complete, data-driven semantic page layouts', () => {
  assert.deepEqual(templates.templates.map((t) => t.id), ['romantic', 'minimal', 'scrapbook', 'polaroid', 'journal', 'cinematic']);
  const required = ['title', 'recipient', 'message', 'signature', 'meta', 'image'];
  for (const template of templates.templates) {
    assert.ok(/^#[0-9a-f]{6}$/i.test(template.background), `${template.id} background should be a safe color`);
    for (const role of required) assert.ok(template.objects.some((o) => o.role === role), `${template.id} is missing ${role}`);
    for (const object of template.objects.filter((o) => ['title', 'recipient', 'message', 'signature', 'meta'].includes(o.role))) {
      assert.ok(object.x - (object.w || 0) / 2 >= 0, `${template.id} ${object.role} clips past the left page edge`);
      assert.ok(object.x + (object.w || 0) / 2 <= 100, `${template.id} ${object.role} clips past the right page edge`);
    }
    assert.ok(template.objects.some((o) => o.role === 'decoration'), `${template.id} needs composition accents`);
  }
});

test('switching layouts preserves all content and page media/timing while remapping semantic roles', () => {
  const page = {
    id: 'page-1', template: '', background: '#ffeef1', duration: 12, transition: 'slide',
    audio: { url: 'https://example.test/song.mp3', title: 'Song', volume: 40 },
    objects: [
      { id: 'pvTitle', type: 'text', text: 'A title', x: 50, y: 14 },
      { id: 'pvTo', type: 'text', text: 'For Jo', x: 50, y: 28 },
      { id: 'pvMsg', type: 'text', text: 'A long handwritten note', x: 50, y: 51 },
      { id: 'pvFrom', type: 'text', text: 'From Alex', x: 50, y: 77 },
      { id: 'pvMeta', type: 'text', text: 'A song', x: 50, y: 92 },
      { id: 'photo-1', type: 'image', role: 'image', url: 'https://example.test/photo.jpg', text: '', x: 25, y: 40, w: 30, h: 20 },
      { id: 'sticker-1', type: 'sticker', role: 'sticker', text: '🌷', x: 85, y: 20, w: 12, h: 10 },
      { id: 'custom-text', type: 'text', role: 'custom', text: 'My added note', x: 72, y: 56, w: 18, h: 8 },
    ],
  };
  const switched = templates.apply(page, 'polaroid');
  const byId = Object.fromEntries(switched.objects.map((o) => [o.id, o]));
  for (const [id, text] of [['pvTitle', 'A title'], ['pvTo', 'For Jo'], ['pvMsg', 'A long handwritten note'], ['pvFrom', 'From Alex'], ['pvMeta', 'A song'], ['custom-text', 'My added note']]) assert.equal(byId[id].text, text);
  assert.equal(byId['photo-1'].url, 'https://example.test/photo.jpg');
  assert.equal(byId['sticker-1'].text, '🌷');
  assert.equal(byId.pvTitle.y, templates.get('polaroid').objects.find((o) => o.role === 'title').y);
  assert.equal(switched.template, 'polaroid');
  assert.equal(switched.duration, 12);
  assert.equal(switched.transition, 'slide');
  assert.deepEqual(switched.audio, page.audio);
  assert.equal(switched.background, templates.get('polaroid').background);
});

test('template switching keeps explicit object styling and replaces only its own generated layout accents', () => {
  const page = { template: 'romantic', objects: [
    { id: 'pvTitle', type: 'text', text: 'Custom color title', role: 'title', color: '#123456', styleCustomized: true },
    { id: 'user-sticker', type: 'sticker', role: 'sticker', text: '💜' },
    { id: 'tpl-romantic-heart', type: 'shape', role: 'decoration', templateOwned: true, color: '#e9a6b2' },
  ] };
  const once = templates.apply(page, 'journal');
  const twice = templates.apply(once, 'cinematic');
  assert.equal(twice.objects.find((o) => o.id === 'pvTitle').color, '#123456');
  assert.equal(twice.objects.find((o) => o.id === 'pvTitle').text, 'Custom color title');
  assert.equal(twice.objects.find((o) => o.id === 'user-sticker').text, '💜');
  const generated = twice.objects.filter((o) => o.templateOwned);
  assert.equal(generated.length, templates.get('cinematic').objects.filter((o) => o.role === 'decoration').length);
  assert.ok(generated.every((o) => o.id.startsWith('tpl-cinematic-')));
});

test('Design sheet exposes the template picker and per-page template undo with version-compatible persistence', () => {
  assert.match(creator, /id="templatePicker"/);
  assert.match(creator, /id="undoTemplate"/);
  assert.match(creator, /src="love-studio-templates\.js"/);
  assert.match(runtime, /function applyTemplate\(id\)/);
  assert.match(runtime, /function undoTemplate\(\)/);
  assert.match(runtime, /templateUndoStack/);
  assert.match(runtime, /template: ''/);
  assert.match(canvas, /role: roles\[id\]/);
  assert.match(canvas, /fontFamily/);
  assert.match(runtime, /version: 3/);
  assert.match(runtime, /JSON\.stringify\(state\)/);
});

test('recipient renderer matches layout typography while validating CSS values and retaining legacy scalar flow', () => {
  assert.match(recipient, /function extraTextStyle\(o\)/);
  assert.match(recipient, /function fontFamily\(v\)/);
  assert.match(recipient, /function fontSize\(v\)/);
  assert.match(recipient, /function num\(v, fallback, min, max\)/);
  assert.match(recipient, /Array\.isArray\(p\.objects\)/);
  assert.match(recipient, /esc\(o\.text \|\| ''\)/);
  assert.match(recipient, /\^https:/);
  assert.match(reader, /LoveRecipientDocument\.render\(d\.document\)/);
  assert.match(reader, /recipient-document:not\(\[hidden\]\)\{display:block\}/);
  assert.match(reader, /playAnim\(d\.animation\)/);
});
