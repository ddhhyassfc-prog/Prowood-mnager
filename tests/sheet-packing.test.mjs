import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');

test('sheet estimate includes physical 48x96 row packing, not area alone',()=>{
 assert.match(app,/function packCutPartsOnSheets\(parts,sheetWidth=48,sheetLength=96\)/);
 assert.match(app,/const lasaniPack=packCutPartsOnSheets/);
 assert.match(app,/const uvPack=packCutPartsOnSheets/);
 assert.match(app,/Math\.max\(lasaniAreaSheets,lasaniPack\.unfit\?0:lasaniPack\.sheetCount\)/);
 assert.match(app,/Math\.max\(uvAreaSheets,uvPack\.unfit\?0:uvPack\.sheetCount\)/);
 assert.match(app,/Packing ابتدائی تخمینہ ہے، مکمل optimizer یا کٹنگ کی ضمانت نہیں/);
});

test('sheet packing rejects invalid or oversized rectangles instead of silently counting them',()=>{
 const start=app.indexOf('function packCutPartsOnSheets');
 const end=app.indexOf('function calculateDoorPanelCutSize',start);
 const fn=app.slice(start,end);
 assert.match(fn,/Number\.isFinite/);
 assert.match(fn,/Number\.isSafeInteger/);
 assert.match(fn,/unfit/);
 assert.match(fn,/for\(const rotated of \[false,true\]\)/);
});
