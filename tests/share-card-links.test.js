const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

test('shared message cards include a deep link in the Web Share payload', () => {
  assert.match(app, /function messageShareUrl\(m\)/);
  assert.match(app, /text: 'Open this anonymous message: ' \+ url, url: url/);
  assert.match(app, /sharePostBlob\(blob, 'anonymous-note\.png', m\)/);
  assert.match(app, /text: 'Open my Anonymous link: ' \+ link, url: link/);
  assert.match(app, /shareStory\(profile\.username, l, profile && profile\.avatar, \$\('shareBtn'\)\)/);
  assert.match(app, /Story, My Day, Feed, and other post targets/);
});

test('exported long messages are resized instead of truncated with an ellipsis', () => {
  assert.match(app, /Keep the complete message in the exported card/);
  assert.match(app, /size = 28/);
  assert.doesNotMatch(app, /lines = lines\.slice\(0, cap\)/);
});
