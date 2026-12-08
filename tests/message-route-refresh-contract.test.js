const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

test('opened messages persist through refresh with a URL route', () => {
  assert.match(app, /function messageRouteId\(\)/);
  assert.match(app, /function messageRouteHash\(id\)/);
  assert.match(app, /history\.pushState\(\{ t: 'detail', messageId: String\(id\) \}, '', messageRouteHash\(id\)\)/);
  assert.match(app, /function restoreMessageRoute\(\)/);
  assert.match(app, /fetchMsgs\('', null, id, 'id'\)/);
  assert.match(app, /fetchMsgs\(profile\.username, null, id, 'id'\)/);
  assert.match(app, /history\.replaceState\(\{ t: 'home' \}, '', location\.pathname \+ location\.search\)/);
  assert.match(app, /openD\(found\.id\)/);
});

test('boot restores the route without changing private link behavior', () => {
  assert.match(app, /function enterHome\(\)/);
  assert.match(app, /setGateMode\('name'\); enterHome\(\);/);
  assert.match(app, /enterHome\(\)\.then\(function \(\) \{ checkInbox\(false\); loadPremium\(\); \}\)/);
  assert.match(app, /function isDirectLink\(\) \{ return \/\(\?:\^#\|&\)to=\//);
});
