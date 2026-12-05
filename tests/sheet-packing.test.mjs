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

test('row packing produces a repeatable physical sheet count for mixed cabinet panels',()=>{
 const vmSource=app.slice(app.indexOf('function packCutPartsOnSheets'),app.indexOf('function calculateDoorPanelCutSize'));
 const pack=(parts)=>Function(vmSource+';return packCutPartsOnSheets;')()(parts);
 const result=pack([
  {name:'side',size:'16 × 60',q:3},
  {name:'shelf',size:'30 × 48',q:1}
 ]);
 assert.equal(result.unfit,0);
 assert.equal(result.sheetCount,1);
});

test('row packing reports a panel that cannot fit either sheet orientation',()=>{
 const vmSource=app.slice(app.indexOf('function packCutPartsOnSheets'),app.indexOf('function calculateDoorPanelCutSize'));
 const pack=Function(vmSource+';return packCutPartsOnSheets;')();
 const result=pack([{name:'oversize',size:'49 × 97',q:1}]);
 assert.equal(result.unfit,1);
});

test('shared sheet planner reuses two 18-inch wardrobe strips and one 12-inch kitchen strip',()=>{
 const source=app.slice(app.indexOf('function packCutPartsOnSheets'),app.indexOf('function calculateDoorPanelCutSize'));
 const pack=Function(source+';return {packCutPartsOnSheets,calculateSharedSheetPlan};')();
 const plan=pack.calculateSharedSheetPlan([
  {name:'الماری',parts:[{name:'الماری سائیڈ',size:'18 × 96',q:2,t:'16mm'}]},
  {name:'کچن',parts:[{name:'کچن باکس',size:'12 × 96',q:1,t:'16mm'}]}
 ]);
 assert.equal(plan.unfit,false);
 assert.equal(plan.totalSheets,1);
 assert.equal(plan.materials[0].sheetCount,1);
});

test('shared sheet planner keeps different board thicknesses separate',()=>{
 const source=app.slice(app.indexOf('function packCutPartsOnSheets'),app.indexOf('function calculateDoorPanelCutSize'));
 const plan=Function(source+';return calculateSharedSheetPlan;')()([
  {name:'الماری',parts:[{name:'سائیڈ',size:'18 × 96',q:2,t:'16mm'}]},
  {name:'کچن',parts:[{name:'باڈی',size:'12 × 96',q:1,t:'17mm'}]}
 ]);
 assert.equal(plan.materials.length,2);
 assert.equal(plan.totalSheets,2);
});

test('shared sheet planner rejects invalid part dimensions and quantities',()=>{
 const source=app.slice(app.indexOf('function packCutPartsOnSheets'),app.indexOf('function calculateDoorPanelCutSize'));
 const pack=Function(source+';return packCutPartsOnSheets;')();
 const result=pack([{name:'bad-size',size:'0 × 96',q:1},{name:'bad-qty',size:'12 × 96',q:0}]);
 assert.equal(result.unfit,2);
 assert.equal(result.sheetCount,0);
});
