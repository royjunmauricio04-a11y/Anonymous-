const fs = require('fs');
const assert = require('assert');
const html = fs.readFileSync('love.html', 'utf8');
const renderer = fs.readFileSync('love-recipient-document.js', 'utf8');

assert(html.includes('has-recipient-document'), 'recipient web shell class is missing');
assert(html.includes('body.has-recipient-document .recipient-page{'), 'recipient page must have a responsive web layout');
assert(html.includes('min-height:100vh'), 'recipient page must fill the viewport');
assert(html.includes('aspect-ratio:auto'), 'recipient page must not be locked to a fixed A4/16:9 document ratio');
assert(html.includes("classList.toggle('has-recipient-document',hasDocument)"), 'document mode must be selected only for published studio documents');
assert(renderer.includes('recipient-page') && renderer.includes('data-page'), 'recipient document renderer must preserve page-based web content');
console.log('love-recipient web contract: 6/6 passed');
