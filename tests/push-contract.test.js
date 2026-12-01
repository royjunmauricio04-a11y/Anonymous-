const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const pushJs = fs.readFileSync(path.join(root, 'push.js'), 'utf8');
const sendJs = fs.readFileSync(path.join(root, 'send.js'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const sql = fs.readFileSync(path.join(root, 'sql', 'push-notifications.sql'), 'utf8');
const fn = fs.readFileSync(path.join(root, 'supabase', 'functions', 'send-push', 'index.ts'), 'utf8');

test('service worker handles web push events and points taps to the inbox', () => {
  assert.match(sw, /addEventListener\('push'/);
  assert.match(sw, /index\.html#inbox/);
});

test('push subscriptions are isolated per account by RLS', () => {
  assert.match(sql, /create table if not exists public\.push_subscriptions/i);
  assert.match(sql, /endpoint text not null unique/i);
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /auth\.uid\(\) = user_id/i);
  assert.match(sql, /grant select, insert, update, delete on public\.push_subscriptions to authenticated/i);
});

test('edge function verifies the sender, respects blocks, and cleans dead endpoints', () => {
  assert.match(fn, /auth\/v1\/user/);
  assert.match(fn, /blocks/);
  assert.match(fn, /404 \|\| res\.status === 410/);
  assert.match(fn, /VAPID_PUBLIC_KEY/);
  assert.match(fn, /aes128gcm/);
});

test('client subscribes only after permission and never reveals the sender', () => {
  assert.match(pushJs, /userVisibleOnly: true/);
  assert.match(pushJs, /Notification\.permission/);
  assert.match(pushJs, /anon-auth/);
  assert.match(sendJs, /AnonPush\.notifyDirect/);
});

test('app settings button registers the push subscription after permission', () => {
  assert.match(appJs, /AnonPush\.subscribe/);
});
