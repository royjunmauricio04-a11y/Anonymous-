const fs = require('fs');
const assert = require('assert');
const html = fs.readFileSync('love-create.html', 'utf8');
const templates = fs.readFileSync('love-studio-templates.js', 'utf8');
const runtime = fs.readFileSync('love-studio-runtime.js', 'utf8');

assert(html.includes('How this works'), 'creator flow guide is missing');
assert(html.includes('build directly on the canvas') && html.includes('Drag, resize, rotate'), 'canvas-first explanation is missing');
assert(html.includes('ready-made coded layout'), 'template explanation is missing');
assert(html.includes('Publish creates a private recipient link'), 'publish flow explanation is missing');
assert(html.includes('id="templatePicker"') && html.includes('id="anims"') && html.includes('id="songPresets"'), 'design, animation, and music controls must remain visible');
assert(templates.includes('var templates = [') && templates.includes("id: 'romantic'") && templates.includes("id: 'cinematic'"), 'ready-made coded templates are missing');
assert(runtime.includes('function applyTemplate') && runtime.includes('templates.apply'), 'template application must remain data-driven');
console.log('love-letter flow contract: 7/7 passed');
