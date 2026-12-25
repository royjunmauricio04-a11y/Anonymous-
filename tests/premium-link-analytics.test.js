const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const send = fs.readFileSync(path.join(root, 'send.js'), 'utf8');
const sql = fs.readFileSync(path.join(root, 'sql', 'premium-link-analytics.sql'), 'utf8');
const privacy = fs.readFileSync(path.join(root, 'privacy.html'), 'utf8');

test('analytics sends only explicit platform, phone brand, and coarse region hints', () => {
  assert.match(send, /function analyticsSource\(\)/);
  assert.match(send, /tiktok\|instagram\|facebook\|messenger\|youtube\|direct/);
  assert.match(send, /function phoneBrand\(\)/);
  assert.match(send, /function regionHint\(\)/);
  assert.match(send, /document\.referrer/);
  assert.match(send, /return 'direct'/);
  assert.match(send, /p_phone_brand: phoneBrand\(\)/);
  assert.match(send, /p_region_hint: regionHint\(\)/);
  assert.doesNotMatch(send, /geolocation|getCurrentPosition|ipify|ipapi/);
});

test('Premium view rendering exposes only coarse analytics metadata', () => {
  assert.match(app, /Premium details are approximate hints, not identity or exact location/);
  assert.match(app, /function viewMetaLabel\(m\)/);
  assert.match(app, /m\.phone_brand/);
  assert.match(app, /m\.region_hint/);
  assert.match(app, /data-view-toggle/);
  assert.match(app, /View details/);
  assert.match(app, /function platformLink\(username, platform\)/);
  assert.match(app, /data-premium-upsell/);
  assert.match(app, /Premium is required to see the platform/);
  assert.match(app, /likely repeat visit/);
  assert.match(app, /repeat_count/);
  assert.doesNotMatch(app, /view rows grouped per day/);
  assert.match(app, /never who they are/);
});

test('analytics SQL is owner-scoped and rejects identity-level data', () => {
  assert.match(sql, /add column if not exists source text/);
  assert.match(sql, /add column if not exists phone_brand text/);
  assert.match(sql, /add column if not exists region_hint text/);
  assert.match(sql, /create or replace function public\.record_link_view\([\s\S]*p_source text default null[\s\S]*p_phone_brand text default null[\s\S]*p_region_hint text default null/);
  assert.match(sql, /public\._is_premium\(auth\.uid\(\)\)/);
  assert.match(sql, /'repeat_count'/);
  assert.match(sql, /q\.viewer_key is not null/);
  assert.match(sql, /select l\.owner_id, l\.viewer_key/);
  assert.match(sql, /limit \(case when public\._is_premium\(auth\.uid\(\)\) then 50 else 5 end\)/);
  assert.doesNotMatch(sql, /inet|user_agent|gps|latitude|longitude|phone_model/i);
});

test('privacy policy discloses coarse analytics and sender anonymity', () => {
  assert.match(privacy, /broad phone brand family/);
  assert.match(privacy, /raw IP addresses, GPS, exact location, phone model/);
  assert.match(privacy, /never connects a link view to the identity of an anonymous sender/);
});
