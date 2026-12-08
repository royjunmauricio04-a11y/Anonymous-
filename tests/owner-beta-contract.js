const fs=require('fs');const assert=require('assert');
const app=fs.readFileSync('app.js','utf8'), html=fs.readFileSync('index.html','utf8'), love=fs.readFileSync('love-create.html','utf8'), cfg=fs.readFileSync('config.js','utf8');
assert(cfg.includes('OWNER_USERNAMES: ["Dreamy"]'),'owner account must be Dreamy');
assert(app.includes('if (!ownerBetaVisible()) { c.hidden = true; return; }'),'premium must be hidden from public users');
assert(!app.includes('Tired of ads already?'),'public premium promo must be removed');
assert(html.includes('Love Letter Creator <em class="beta-tag">BETA</em>'),'main Love Letter label missing');
assert(love.includes('PRIVATE BETA'),'creator beta label missing');
console.log('owner-beta contract: 5/5 passed');
