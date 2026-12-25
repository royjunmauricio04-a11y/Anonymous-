const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const sql = fs.readFileSync(path.join(root, 'sql', 'premium-upgrade.sql'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'sql', 'public-premium-90-day-trial.sql'), 'utf8');

test('Premium beta is public and advertises a one-time 3-month trial', () => {
  assert.match(app, /Start your 3-month free trial/);
  assert.doesNotMatch(app, /Premium is paused for public launch/);
  assert.match(app, /one-time free trial has ended/);
});

test('Premium trial eligibility cannot reopen after trial or paid access', () => {
  assert.match(sql, /trial_started_at is null and p\.trial_ends_at is null and p\.premium_until is null/);
  assert.match(sql, /trial_started_at is null and trial_ends_at is null and premium_until is null/);
  assert.match(migration, /value = '90' where key = 'premium_trial_days'/);
  assert.match(migration, /premium_pay_note/);
});
