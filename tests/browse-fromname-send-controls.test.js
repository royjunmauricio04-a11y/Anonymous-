const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const send = fs.readFileSync(path.join(root, 'send.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'sql', 'from-name-upgrade.sql'), 'utf8');

test('Browse stays gated until a recipient nickname is searched', () => {
  assert.match(index, /placeholder="Search a nickname to find posts"/);
  assert.match(app, /if \(!feedQ\) \{ showBrowseSearchPrompt\(\); return; \}/);
  assert.match(app, /fetchMsgs\('', null, q, 'name'\)/);
  assert.match(app, /fetchMsgs\('', last\.ts, q, 'name'\)/);
  assert.match(app, /searchField === 'name' \? '&to_name=ilike\.'/);
});

test('Submit supports an optional public From hint and sends it separately', () => {
  assert.match(index, /id="fromWrap"/);
  assert.match(index, /id="from" maxlength="40"/);
  assert.match(app, /payload\.p_from_name = m\.type === 'public' \? \(m\.fromName \|\| null\) : null/);
  assert.match(app, /fromName: direct \? '' : fromName/);
  assert.ok(app.includes("m.fromName ? esc(m.fromName) : '???'"));
  assert.match(migration, /p_from_name text default null/);
  assert.ok(migration.includes("case when p_type = 'public' then nullif(btrim(coalesce(p_from_name, '')), '') else null end"));
});

test('send.html advanced controls have dedicated polished mobile-friendly styling', () => {
  assert.match(send, /class="lp-style"/);
  assert.match(send, /id="styleBtn"/);
  assert.match(send, /id="picBtn"/);
  assert.match(send, /id="voiceBtn"/);
  assert.match(css, /\.lp-style \.btn\.full\{[^}]*min-height:50px/);
  assert.match(css, /\.lp-style #picBtn:active,\.lp-style #voiceBtn:active/);
  assert.match(css, /\.lp-send\{[^}]*min-height:58px/);
});
