const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sql = fs.readFileSync(path.join(root, 'sql', 'reply-upgrade.sql'), 'utf8');

test('Inbox explains that private replies arrive there without a nickname search', () => {
  assert.match(html, /private replies to those messages appear here automatically/i);
  assert.match(html, /no nickname search is needed/i);
  assert.match(html, /public comments stay on browse and are not delivered to anyone.s inbox/i);
  assert.match(html, /data-filter="replied"[^>]*>Replies</i);
});

test('private reply is delivered to the original sender and linked to the original message', () => {
  assert.match(sql, /m\.recipient_auth_id = auth\.uid\(\)/i);
  assert.match(sql, /delivery_type, recipient_auth_id, body, song, artist, art, preview, parent_id/i);
  assert.match(sql, /'direct', s,[\s\S]*p_parent_id/i);
  assert.match(app, /rpc\('send_reply',[\s\S]*p_parent_id: replyParent/i);
});

test('private reply confirmation points the recipient to the sender’s Inbox Replies filter', () => {
  assert.match(app, /They will find it in their Inbox under Replies — no nickname search needed\./);
  assert.match(app, /inboxFilter === 'unread' \? seenIds\.indexOf\(m\.id\) < 0 : !!m\.parent/);
  assert.match(app, /function openInbox\(\)[\s\S]*fetchMsgs\(u\)/);
});

test('public replies use an anonymous comments section and require a claimed account', () => {
  assert.match(app, /id="publicComments"[\s\S]*?id="commentList"/);
  assert.match(app, /if \(canComment\) \{ openComments\(m\.id\); return; \}/);
  assert.match(app, /if \(!profile \|\| !profile\.username\) \{ showCommentClaim\(parentId\); return; \}/);
  assert.match(app, /<b>Anonymous<\/b>/);
  assert.doesNotMatch(app, /Reply publicly with a song/);
});

test('incoming private replies refresh an open Inbox and update its unread badge', () => {
  assert.match(app, /if \(cur === 'mybox'\)[\s\S]*if \(changed\) \{ lastInbox = a; renderInbox\(\); \}/);
  assert.match(app, /else \{ checkInbox\(false\); \}/);
  assert.match(app, /setInterval\(function \(\) \{ if \(!document\.hidden\) checkInbox\(false\); \}, 45000\);/);
});
