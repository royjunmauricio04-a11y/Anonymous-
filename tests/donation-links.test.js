const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const admin = fs.readFileSync(path.join(root, 'admin.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sql = fs.readFileSync(path.join(root, 'sql', 'admin-donation-links.sql'), 'utf8');

test('Admin Controls can configure the supported donation channels without hard-coded payment URLs', () => {
  for (const id of ['donGcash', 'donMaya', 'donPaypal', 'donCustomLabel', 'donCustomUrl', 'donSave']) {
    assert.ok(admin.includes(`id="${id}"`), `Admin should render ${id}`);
  }
  assert.match(admin, /rpcA\('admin_save_donation_links'/);
  assert.match(admin, /validHttps\(value\)/);
  assert.match(admin, /u\.protocol === 'https:'/);
  assert.doesNotMatch(admin, /https:\/\/(?:www\.)?(?:gcash|maya|paypal)\./i);
});

test('Donation writes require the admin guard and only authenticated users can execute them', () => {
  assert.match(sql, /create or replace function public\.admin_save_donation_links\(/i);
  assert.match(sql, /perform public\.assert_admin\(\)/i);
  assert.match(sql, /payment links must be valid HTTPS URLs/i);
  assert.match(sql, /custom channel name is required/i);
  assert.match(sql, /revoke all on function public\.admin_save_donation_links\(text, text, text, text, text\) from public, anon/i);
  assert.match(sql, /grant execute on function public\.admin_save_donation_links\(text, text, text, text, text\) to authenticated/i);
});

test('Public donation lookup exposes only configured channels, and Settings opens safe links externally', () => {
  assert.match(sql, /create or replace function public\.donation_links\(\) returns json/i);
  assert.match(sql, /grant execute on function public\.donation_links\(\) to anon, authenticated/i);
  assert.match(sql, /'gcash_url'/);
  assert.match(sql, /'maya_url'/);
  assert.match(sql, /'paypal_url'/);
  assert.match(sql, /'custom_label'/);
  assert.match(html, /id="stDonateChannels"/);
  assert.match(app, /rpc\('donation_links', \{\}\)/);
  assert.match(app, /GUEST_RPC\s*=\s*\{[^}]*donation_links:\s*1/);
  assert.match(app, /new URL\(String\(c\.url\)\)/);
  assert.match(app, /a\.target = '_blank'; a\.rel = 'noopener noreferrer'/);
  assert.match(app, /a\.href = c\.url/);
  assert.doesNotMatch(app, /https:\/\/(?:www\.)?(?:gcash|maya|paypal)\./i);
});
