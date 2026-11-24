const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'wall.html'), 'utf8');
const script = html.match(/<script>\s*([\s\S]*?)<\/script>/);
assert.ok(script, 'wall page should include its renderer script');

function render(rows) {
  const wall = { innerHTML: '' };
  const context = {
    window: { APP_CONFIG: { SUPABASE_URL: 'https://example.test', SUPABASE_KEY: 'test-key' } },
    document: { getElementById: () => wall },
    fetch: () => Promise.resolve({ json: () => Promise.resolve(rows) }),
    Date,
    Intl,
    isFinite,
    Promise,
  };
  vm.runInNewContext(script[1], context);
  return new Promise((resolve) => setImmediate(() => resolve(wall.innerHTML)));
}

test('Wall of Fame posts show a localized date, time, and year alongside relative age', async () => {
  const date = '2026-11-24T08:08:00Z';
  const markup = await render([
    { created_at: date, body: 'A public post' },
    { created_at: 'not-a-date', body: 'A legacy post without a valid date' },
  ]);
  const expected = new Intl.DateTimeFormat(undefined, {
    year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(date));
  assert.ok(markup.includes(`<time datetime="2026-11-24T08:08:00.000Z">${expected}</time>`));
  assert.match(markup, /<span class="wago">(?:just now|\d+[mhd] ago)<\/span>/);
  assert.equal((markup.match(/<time\b/g) || []).length, 1, 'invalid timestamps remain blank');
  assert.match(html, /\.wfoot\{[^}]*flex-wrap:wrap/);
});
