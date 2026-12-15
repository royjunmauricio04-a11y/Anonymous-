const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const helperSource = fs.readFileSync(path.join(root, 'love-safe-code.js'), 'utf8');

function sandboxHelper() {
  const window = {};
  const rootElement = {
    frames: [],
    flags: {},
    classList: { toggle(name, value) { rootElement.flags[name] = value; } },
    querySelectorAll() { return rootElement.frames.filter(frame => !frame.removed); },
    appendChild(frame) { rootElement.frames.push(frame); return frame; }
  };
  const document = {
    createElement(tag) {
      return {
        tagName: tag,
        attrs: {},
        setAttribute(name, value) { this.attrs[name] = value; },
        remove() { this.removed = true; }
      };
    }
  };
  vm.runInNewContext(helperSource, { window, document });
  return { helper: window.LoveSafeCode, rootElement };
}

test('imported code is capped at 20,000 characters', () => {
  const { helper } = sandboxHelper();
  assert.equal(helper.clean('x'.repeat(20000)).length, 20000);
  assert.equal(helper.clean('x'.repeat(20001)), '');
  assert.equal(helper.clean(null), '');
});

test('iframe uses an opaque-origin sandbox and blocks network and remote-resource access', () => {
  const { helper, rootElement } = sandboxHelper();
  const frame = helper.mount(rootElement, '<h1>Letter</h1><script>window.parentSecret="no"</script>');
  assert.ok(frame);
  assert.equal(frame.attrs.sandbox, 'allow-scripts');
  assert.doesNotMatch(frame.attrs.sandbox, /allow-same-origin/);
  assert.equal(frame.attrs.referrerpolicy, 'no-referrer');
  assert.match(frame.srcdoc, /default-src 'none'/);
  assert.match(frame.srcdoc, /connect-src 'none'/);
  assert.match(frame.srcdoc, /frame-src 'none'/);
  assert.match(frame.srcdoc, /script-src 'unsafe-inline'/);
  assert.doesNotMatch(frame.srcdoc, /(?:img-src|media-src|font-src|style-src|script-src)[^;]*https:/);
  assert.equal(rootElement.frames.length, 1);
});

test('Studio preview replaces frames and removes imported code cleanly', () => {
  const { helper, rootElement } = sandboxHelper();
  assert.equal(helper.renderStudio(rootElement, '<main>First</main>'), true);
  const firstFrame = rootElement.frames[0];
  assert.equal(rootElement.flags['has-custom-code'], true);
  assert.equal(helper.renderStudio(rootElement, '<main>Second</main>'), true);
  assert.equal(firstFrame.removed, true);
  assert.equal(rootElement.querySelectorAll().length, 1);
  assert.match(rootElement.querySelectorAll()[0].srcdoc, /Second/);
  assert.equal(helper.renderStudio(rootElement, ''), false);
  assert.equal(rootElement.flags['has-custom-code'], false);
  assert.equal(rootElement.querySelectorAll().length, 0);
});

test('latest canvas-first Studio saves code per page and recipient rendering keeps it inside the sandbox', () => {
  const studio = fs.readFileSync(path.join(root, 'love-create.html'), 'utf8');
  const runtime = fs.readFileSync(path.join(root, 'love-studio-runtime.js'), 'utf8');
  const recipient = fs.readFileSync(path.join(root, 'love-recipient-document.js'), 'utf8');
  const published = fs.readFileSync(path.join(root, 'love.html'), 'utf8');
  assert.match(studio, /data-open-sheet="code"[^>]*>.*?AI code/s);
  assert.match(studio, /data-sheet="code"/);
  assert.match(studio, /src="love-safe-code\.js"><\/script>\s*<script src="love-studio-runtime\.js">/);
  assert.match(runtime, /customCode: ''/);
  assert.match(runtime, /window\.LoveSafeCode\.renderStudio\(surface, p\.customCode\)/);
  assert.match(runtime, /p\.customCode = code/);
  assert.match(runtime, /applyCustomCode\(false\)/);
  assert.match(recipient, /window\.LoveSafeCode\.mount\(target, code, 'recipient-code-frame'/);
  assert.match(recipient, /content = code \? ''/);
  assert.ok(published.indexOf('src="love-safe-code.js"') < published.indexOf('src="love-recipient-document.js"'));
  assert.match(published, /recipient-code-frame/);
});

test('full imported websites receive CSP before project code and stay in an opaque-origin iframe', () => {
  const { helper, rootElement } = sandboxHelper();
  const source = '<!doctype html><html><script>window.parentSecret="no"</script><head><title>Site</title></head><body></body></html>';
  const frame = helper.mountWebsite(rootElement, source);
  assert.ok(frame);
  assert.equal(frame.attrs.sandbox, 'allow-scripts');
  assert.doesNotMatch(frame.attrs.sandbox, /allow-same-origin|allow-top-navigation/);
  assert.equal(frame.attrs.referrerpolicy, 'no-referrer');
  assert.ok(frame.srcdoc.indexOf('Content-Security-Policy') < frame.srcdoc.indexOf('window.parentSecret'));
  assert.match(frame.srcdoc, /connect-src 'none'/);
  assert.match(frame.srcdoc, /frame-src 'none'/);
  assert.match(frame.srcdoc, /form-action 'none'/);
  assert.match(frame.srcdoc, /<title>Site<\/title>/);
});

test('website payload size is bounded independently from the legacy letter snippet cap', () => {
  const { helper } = sandboxHelper();
  assert.equal(helper.clean('<p>' + 'x'.repeat(20001) + '</p>'), '');
  assert.equal(helper.cleanWebsite('x'.repeat(helper.MAX_WEBSITE_LENGTH)).length, helper.MAX_WEBSITE_LENGTH);
  assert.equal(helper.cleanWebsite('x'.repeat(helper.MAX_WEBSITE_LENGTH + 1)), '');
});
