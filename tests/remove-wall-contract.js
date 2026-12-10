const fs=require('fs');const assert=require('assert');
const app=fs.readFileSync('app.js','utf8'), html=fs.readFileSync('index.html','utf8'), sw=fs.readFileSync('sw.js','utf8'), sitemap=fs.readFileSync('sitemap.xml','utf8');
assert(!html.includes('wall.html')&&!html.includes('Wall of Fame'),'homepage Wall entry remains');
assert(!app.includes('wallBtn')&&!app.includes('wall_list')&&!app.includes('wall_add')&&!app.includes('wall_remove'),'active Wall actions remain');
assert(!sw.includes('wall.html'),'service worker still caches removed route');
assert(!sitemap.includes('/wall.html'),'sitemap still advertises removed route');
assert(!fs.existsSync('wall.html'),'public Wall page still exists');
console.log('remove-wall contract: 5/5 passed');
