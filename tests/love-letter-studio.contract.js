const fs = require('fs');
const assert = require('assert');
const html = fs.readFileSync('love-create.html', 'utf8');
const canvas = fs.readFileSync('love-studio-canvas.js', 'utf8');

assert(html.includes('id="quickTemplates"'), 'template library is missing');
assert(html.includes('class="asset-library"'), 'accessory library is missing');
assert(html.includes('data-asset-sticker="💗"') && html.includes('data-asset-sticker="🦋"'), 'sticker accessories are missing');
assert(html.includes('data-canvas-action="add-image"'), 'image tool is missing');
assert(html.includes('data-canvas-action="duplicate"') && html.includes('data-canvas-action="rotate-right"'), 'object editing controls are missing');
assert(canvas.includes('function addStickerAsset') && canvas.includes('data-asset-sticker'), 'accessories are not connected to the canvas');
assert(canvas.includes('function duplicate') && canvas.includes('function rotate'), 'canvas manipulation actions are missing');
assert(canvas.includes('canvas-object') && canvas.includes('pointerdown'), 'canvas objects are not interactive');
console.log('love-letter studio contract: 8/8 passed');
