test('kitchen and wardrobe use the owner-confirmed default box depths without overwriting manual edits',()=>{
 assert.match(html,/id="depth" type="number" min="1" value="12"/);
 assert.match(app,/let lastAutoDepth=12/);
 assert.match(app,/\$\('projectType'\)\.value==='kitchen'\?12:\$\('projectType'\)\.value==='wardrobe'\?18:null/);
 assert.match(app,/addEventListener\('input',\(\)=>\{lastAutoDepth=null;\}\)/);
});
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const spec=readFileSync(new URL('../PRODUCT_SPEC.md',import.meta.url),'utf8');
const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
const workflow=readFileSync(new URL('../.github/workflows/android-apk.yml',import.meta.url),'utf8');
const font=readFileSync(new URL('../fonts/NotoNastaliqUrdu.ttf',import.meta.url));
const nativeOcr=readFileSync(new URL('../native/android/UrduDigitClassifierPlugin.java',import.meta.url),'utf8');
test('hardware catalogue has no fixed item cap and supports add/remove',()=>{
 assert.match(app,/hardwareCatalog\.push\(/);
 assert.match(app,/data-hw-del/);
 assert.doesNotMatch(app,/hardwareCatalog\.length\s*[><=]+\s*100/);
});
test('hardware name, specification, unit, rate and project quantity are editable and persisted',()=>{
 for(const id of ['hwName','hwSpec','hwUnit','hwRate']) assert.ok(html.includes('id="'+id+'"'));
 assert.match(app,/data-hw-field="rate"/);
 assert.match(app,/projectQty/);
 assert.match(app,/saveHardwareCatalog\(\)/);
});
test('selected custom hardware contributes to internal cost and customer list',()=>{
 assert.match(app,/selectedHardwareCost/);
 assert.match(app,/customerRows\.push\(\{name:item\.name/);
 assert.match(app,/function hardwareProjectQty\(item,type=activeProjectType\)/);
 assert.match(app,/hardwareProjectQty\(item\)/);
 assert.match(app,/\[activeProjectType\]:q/);
 assert.match(app,/projectQtyByType:item\.projectQtyByType\|\|\{\[activeProjectType\]:Number\(item\.projectQty\|\|0\)\}/);
 assert.match(app,/loadCustomParts\(\);loadHardwareCatalog\(\);recalculateIfVisible\(\)/);
 assert.match(app,/\[activeProjectType\]:q/);
});
test('backup and restore include hardware catalogue',()=>{
 assert.match(app,/hardwareCatalog,sharedSheetProjects,workshop/);
 assert.match(app,/const rawHardware=d\.hardwareCatalog===undefined\?hardwareCatalog:d\.hardwareCatalog/);
 assert.match(app,/const nextHardware=rawHardware\.map\(x=>\(\{\.\.\.x,projectQtyByType:x\.projectQtyByType\|\|/);
 assert.match(app,/invalid hardware/);
});
test('English bill translates press sheet and drawer cut-list material names',()=>{
 for(const pair of [
  ["'4×8 پریس شیٹ':'4×8 Press Sheet'"],
  ["'دروازہ پینل':'Door Panel'"],
  ["'دراز فرنٹ پینل':'Drawer Front Panel'"],
  ["'دراز باکس سائیڈ':'Drawer Box Side'"],
  ["'دراز باکس آگے/پیچھے':'Drawer Box Front/Back'"],
  ["'دراز باکس تہہ':'Drawer Box Bottom'"]
 ]) assert.ok(app.includes(pair[0]),pair[0]);
});

test('PNG and JPG bill canvas uses selected Urdu RTL or English LTR direction',()=>{
 assert.match(app,/ctx\.direction=lang==='ur'\?'rtl':'ltr'/);
});

test('customer bill excludes prices and shows only material, size and quantity',()=>{
 const start=app.indexOf('async function exportCustomerBill');
 assert.notEqual(start,-1);
 const bill=app.slice(start);
 assert.doesNotMatch(bill,/Unit Rate|فی یونٹ ریٹ|Grand Total|کل رقم|fmtMoney\(billTotal\)|r\.amount/);
 assert.match(bill,/const labels=lang==='ur'\?\['سامان','سائز \/ پیمائش','تعداد'\]:\['Material','Size \/ Measurement','Quantity'\]/);
});
test('timber stock quantity is shown as Lar and bundles with feet conversion in Urdu and English',()=>{
 assert.match(app,/function formatWoodStockQuantity\(count,lang='ur'\)/);
 assert.match(app,/count\+' لر \('\+totalFeet\+' فٹ\)'/);
 assert.match(app,/count\+' Lar \('\+totalFeet\+' ft\)'/);
 assert.match(app,/bundles\*10\)\+' لر \/ '\+totalFeet\+' فٹ\)/);
 assert.match(app,/qtyUr:formatWoodStockQuantity\(wood,'ur'\),qtyEn:formatWoodStockQuantity\(wood,'en'\)/);
});
test('custom hardware quantity uses its selected purchase unit and size specification',()=>{
 assert.match(app,/size:\[item\.spec,item\.category,item\.unit\]\.filter\(Boolean\)\.join\(' · '\),qty:qty\+' '\+item\.unit/);
 assert.ok(html.includes('id="hwSpec"'));
 assert.ok(html.includes('id="hwUnit"'));
});
test('Gola profile remains counted as whole 8-foot stock pieces',()=>{
 assert.match(app,/if\(gola\)customerRows\.push\(\{name:'PVC گولا پروفائل',size:\(settings\.golaLength\|\|8\)\+' ft stock',qty:gola/);
});
test('product scope retains all requested furniture and sketch workflows',()=>{
 for(const phrase of ['wardrobe calculator','bed calculator','door/custom furniture calculator','Sketch/photo import','2D drawing and 3D preview']) assert.ok(spec.toLowerCase().includes(phrase.toLowerCase()),phrase);
});

test('manual custom cut parts flow into cut list and backup/restore',()=>{
 assert.match(app,/function addCustomPart\(/);
 assert.match(app,/customParts\.forEach\(p=>add\(p\.name,Number\(p\.length\),Number\(p\.width\),Number\(p\.qty\)/);
 assert.match(app,/customParts,customPartsByType,hardwareCatalog/);
 assert.match(app,/const restoreProjectType=\$\('projectType'\)\.value/);
 assert.match(app,/const nextParts=d\.customParts===undefined\?\(d\.customPartsByType===undefined\?customParts:\(Array\.isArray\(d\.customPartsByType\[restoreProjectType\]\)\?d\.customPartsByType\[restoreProjectType\]:\[\]\)\):d\.customParts/);
 assert.match(app,/invalid custom parts/);
 for(const id of ['partName','partLength','partWidth','partQty','partThickness','addCustomPart']) assert.ok(html.includes('id="'+id+'"'));
});

test('back press sheet is opt-in and not added to every project by default',()=>{
 assert.match(html,/<select id="back"><option value="0">بیک شامل نہیں<\/option><option value="4">4mm پریس<\/option><option value="5">5mm پریس<\/option><\/select>/);
 assert.match(app,/if\(Number\(\$\('back'\)\.value\)>0\)add\('بیک شیٹ'/);
});

test('body and press sheet estimates are kept separate',()=>{
 assert.match(app,/const lasaniArea=areaFor\(Number\(settings\.lasaniThickness\)\+'mm'\)/);
 assert.match(app,/const uvArea=areaFor\(Number\(settings\.uvThickness\)\+'mm'\)/);
 assert.match(app,/lasaniSheets\*settings\.rateLasani\+uvSheets\*settings\.rateUv/);
 assert.match(app,/const pressArea4=parts\.filter\(p=>p\.t==='4mm'\|\|p\.t==='4mm پریس'\)/);
 assert.match(app,/const pressArea5=parts\.filter\(p=>p\.t==='5mm'\|\|p\.t==='5mm پریس'\)/);
 assert.match(app,/const backSheets=pressSheets4\+pressSheets5/);
 assert.ok(html.includes('id="pressCount"'));
});

test('press back panel is counted once in press sheet area',()=>{
 assert.match(app,/const pressSheets4=pressArea4>0\?Math\.ceil\(\(pressArea4\*1\.18\)\/sheetArea\):0/);
 assert.match(app,/const pressSheets5=pressArea5>0\?Math\.ceil\(\(pressArea5\*1\.18\)\/sheetArea\):0/);
 assert.match(app,/if\(pressSheets4\)customerRows\.push\(\{name:'4×8 پریس شیٹ',size:'48 × 96 in · 4mm',qty:pressSheets4,rate:settings\.ratePress\}\)/);
 assert.match(app,/if\(pressSheets5\)customerRows\.push\(\{name:'4×8 پریس شیٹ',size:'48 × 96 in · 5mm',qty:pressSheets5,rate:settings\.ratePress\}\)/);
});

test('dimension-labelled 2D drawings and a clearly labelled visual 3D preview render after calculation',()=>{
 assert.match(app,/function renderDrawings\(/);
 assert.match(app,/aria-label="2D furniture reference view"/);
 assert.match(app,/aria-label="2D cabinet side elevation"/);
 assert.match(app,/aria-label="Visual 3D furniture reference"/);
 assert.match(app,/صرف بصری حوالہ/);
 assert.ok(html.includes('id="drawingPreview"'));
});

test('manual dimensions remain available as a fallback when sketch recognition is unclear',()=>{
 assert.ok(html.includes('id="dimensionMode"'));
 assert.ok(html.includes('id="sketchAssistPanel" class="hidden"'));
 assert.ok(html.includes('id="markSketchShelves"'));
 assert.ok(html.includes('id="resetSketchMarks"'));
 assert.match(app,/function startSketchShelfMarks\(\)/);
 assert.match(app,/function handleSketchShelfMark\(event\)/);
 assert.match(app,/\$\('shelfPositions'\)\.value=values\.join\(', '\)/);
 assert.match(app,/const inches=\(bottom-y\)\/\(bottom-top\)\*height/);
 assert.match(app,/if\(y<=top\|\|y>=bottom\)/);
 assert.match(css,/\.sketch-preview\.marking\{cursor:crosshair/);
 assert.match(html,/value="manual">سائز خود درج کریں/);
 assert.match(html,/value="sketch">خاکے سے سمجھنے کی کوشش کریں/);
 assert.match(html,/اگر خاکہ واضح نہ ہو یا ہندسے درست نہ پڑھیں تو سائز خود درج کریں/);
 assert.match(app,/dimensionMode'\)\.value==='sketch'&&!sketchSelected/);
 assert.match(app,/dimensionMode'\)\.value==='sketch'&&!\$\('dimensionsConfirmed'\)\.checked/);
 assert.match(app,/\$\('width'\)\.value/);
 assert.match(app,/\$\('shelves'\)\.value/);
 assert.match(app,/dimensionMode'\)\.addEventListener\('change'/);
 assert.match(app,/sketchAssistPanel'\)\.classList\.toggle\('hidden'/);
});
test('sketch can be explicitly removed from the calculator and resets its confirmation',()=>{
 assert.match(html,/id="removeSketch"[^>]*class="secondary hidden"/);
 assert.match(app,/\$\('removeSketch'\)\.addEventListener\('click'/);
 assert.match(app,/\$\('sketchImage'\)\.value='';previewSketch\(null\)/);
 assert.match(app,/remove\.classList\.remove\('hidden'\)/);
 assert.match(app,/remove\.classList\.add\('hidden'\)/);
});

test('OCR candidate numbers can be explicitly assigned to width, height, depth and shelf positions',()=>{
 assert.match(app,/function renderSketchNumberAssignments\(numbers,geometryHints=\[\],candidateDetails=\[\]\)/);
 assert.match(app,/const unique=numbers\.map\(value=>String\(value\)\)/);
 assert.match(app,/function applySketchNumberAssignments\(\)/);
 assert.match(app,/const selectedAssignments=assignments\.map\(/);
 assert.match(app,/const missing=selectedAssignments\.find\(item=>item\.selected===''\)/);
 assert.match(app,/const mappedValues=selectedAssignments\.map\(/);
 assert.match(app,/for\(const item of mappedValues\)\$\(item\.inputId\)\.value=item\.value/);
 assert.match(app,/\$\('shelves'\)\.value=shelfValues\.length/);
 assert.match(app,/\$\('shelfPositions'\)\.value=shelfValues\.join\('، '\)/);
 for(const id of ['sketchNumberAssignments','sketchAssignWidth','sketchAssignHeight','sketchAssignDepth','sketchShelfCandidates','applySketchAssignments']) assert.ok(html.includes('id="'+id+'"'));
 assert.match(html,/کوئی عدد خودکار طور پر کسی پیمائش میں نہیں لگایا جائے گا/);
});
test('sketch preview revokes replaced and cleared object URLs to avoid leaking image memory',()=>{
 assert.match(app,/let sketchObjectUrl=null/);
 assert.match(app,/if\(sketchObjectUrl\)URL\.revokeObjectURL\(sketchObjectUrl\)/);
 assert.match(app,/URL\.revokeObjectURL\(sketchObjectUrl\);sketchObjectUrl=null/);
 assert.match(app,/img\.removeAttribute\('src'\)/);
 assert.match(app,/img\.classList\.add\('hidden'\);[\s\S]*?\$\('dimensionsConfirmed'\)\.checked=false/);
});

test('sketch image preview requires manual dimension confirmation',()=>{
 assert.match(app,/function previewSketch\(/);
 assert.match(app,/dimensionMode'\)\.value==='sketch'&&!\$\('dimensionsConfirmed'\)\.checked/);
 assert.ok(html.includes('id="sketchImage"'));
 assert.ok(html.includes('id="sketchPreview"'));
 assert.ok(html.includes('id="dimensionsConfirmed"'));
 assert.match(html,/ہاتھ سے لکھے اعداد کی درستگی ہر تصویر پر ثابت نہیں/);
});

test('all literal app DOM references exist in the HTML',()=>{
 const refs=[...app.matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1]);
 const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
 const missing=[...new Set(refs.filter(id=>!ids.has(id)))];
 assert.deepEqual(missing,[]);
});

test('Patti hinge and timber estimates follow the confirmed door-height rules',()=>{
 assert.match(app,/doors\*2\*doorHeight/);
 assert.match(app,/doorHeight===24\?Math\.ceil\(doors\/3\)/);
 assert.match(app,/doorHeight>24\?doors:0/);
 assert.match(app,/hingeRuleUnconfirmed/);
});
test('Gola stock estimate uses explicitly entered total profile length, not cabinet width alone',()=>{
 assert.match(app,/golaRunInches\/\(\(Number\(settings\.golaLength\)\|\|8\)\*12\)/);
 assert.ok(html.includes('id="golaRunInches"'));
 assert.match(app,/گولا شامل ہے تو اس کی کل لمبائی/);
});

test('customer bill canvas logo does not overlap the centered workshop title',()=>{
 assert.match(app,/ctx\.drawImage\(logo,45,8,70,52\)/);
});

test('custom Lasani and UV parts are estimated and priced as separate sheet materials',()=>{
 assert.match(app,/const lasaniSheets=Math\.max\(lasaniAreaSheets,lasaniPack\.unfit\?0:lasaniPack\.sheetCount\)/);
 assert.match(app,/const uvSheets=Math\.max\(uvAreaSheets,uvPack\.unfit\?0:uvPack\.sheetCount\)/);
 assert.match(app,/4×8 لسانی شیٹ/);
 assert.match(app,/4×8 UV شیٹ/);
});

test('English customer bills translate separate Lasani and UV sheet names',()=>{
 assert.match(app,/4×8 لسانی شیٹ':'4×8 Lasani Sheet'/);
 assert.match(app,/4×8 UV شیٹ':'4×8 UV Sheet'/);
});

test('saving rates/settings and adding hardware refresh visible estimates',()=>{
 assert.match(app,/function saveSettings\(\)\{[\s\S]*?recalculateIfVisible\(\);\}/);
 assert.match(app,/function saveRates\(\)\{[\s\S]*?recalculateIfVisible\(\);\}/);
 assert.match(app,/function addHardware\(\)\{[\s\S]*?recalculateIfVisible\(\);\}/);
});
test('shelf-door timber is included only from an explicitly entered length',()=>{
 assert.ok(html.includes('id="shelfDoorWoodInches"'));
 assert.match(app,/const extraShelfWoodInches=projectType==='kitchen'\?Number\(\$\('shelfDoorWoodInches'\)\.value\|\|0\):0/);
 assert.match(app,/extraShelfWoodInches<0\|\|extraShelfWoodInches>10000/);
 assert.match(app,/const wood=Math\.ceil\(\(pattiWoodInches\+extraShelfWoodInches\+timberFrameInches\)\/\(\(Number\(settings\.woodLength\)\|\|10\)\*12\)\)/);
});

test('door cut sizes use selected hinge deductions while drawer fronts remain manual',()=>{
 for(const id of ['doorPanelWidth','drawerFrontWidth','drawerFrontHeight']) assert.ok(html.includes('id="'+id+'"'));
 assert.match(app,/calculateDoorPanelCutSize\(\{hinge:\$\('hinge'\)\.value,overallWidth:w,doorCount:doors,enteredPanelWidth:doorPanelWidth,rawHeight:doorHeight\}\)/);
 assert.match(app,/add\('دروازہ پینل',doorCut\.width,doorCut\.height,doors\)/);
 assert.match(app,/if\(drawerFrontWidth>0\)\{[\s\S]*?add\('دراز فرنٹ پینل',drawerFrontWidth,drawerFrontHeight,drawers\)/);
 assert.match(app,/دراز فرنٹ کی چوڑائی اور اونچائی دونوں درج کریں/);
 assert.match(app,/گیپ یا اوورلے خود سے فرض نہیں کیا گیا/);
});

test('drawer internal box parts are cut only from all three manually entered dimensions',()=>{
 for(const id of ['drawerBoxWidth','drawerBoxDepth','drawerBoxHeight','drawerBottomThickness']) assert.ok(html.includes('id="'+id+'"'));
 assert.match(app,/drawerBoxRaw\[i\]!==''&&\(!Number\.isFinite\(v\)\|\|v<=0\)/);
 assert.match(app,/drawerBoxDims\.some\(v=>v!==0\)&&drawerBoxDims\.some\(v=>v===0\)/);
 assert.match(app,/add\('دراز باکس سائیڈ',drawerBoxDepth,drawerBoxHeight,drawers\*2\)/);
 assert.match(app,/add\('دراز باکس آگے\/پیچھے',drawerBoxWidth,drawerBoxHeight,drawers\*2\)/);
 assert.match(app,/add\('دراز باکس تہہ',drawerBoxWidth,drawerBoxDepth,drawers,Number\(\$\('drawerBottomThickness'\)\.value\)\+'mm'\)/);
 assert.match(app,/دراز باکس کے پارٹس صرف آپ کے درج کردہ اندرونی سائز سے بنائے گئے ہیں/);
});


test('customer bill retains owner and contact details when workshop name is blank',()=>{
 assert.match(app,/const workshopDetails=\[/);
 assert.match(app,/workshop\.showOwner!==false&&workshop\.ownerName/);
 assert.match(app,/workshop\.showPhone!==false&&workshop\.workshopPhone/);
 assert.match(app,/workshopDetails\.map\(escapeHtml\)\.join\('<br>'\)/);
 assert.match(app,/workshopDetails\.join\(' \| '\)/);
 assert.doesNotMatch(app,/workshopLines\.slice\(1\)/);
});



test('bundled Noto Nastaliq Urdu font is used offline in the app and customer bill exports',()=>{
 assert.ok(css.includes("@font-face{font-family:'Noto Nastaliq Urdu';src:url('./fonts/NotoNastaliqUrdu.ttf')"));
 assert.ok(sw.includes('wood-work-pro-v3'));
 assert.ok(sw.includes('./fonts/NotoNastaliqUrdu.ttf'));
 assert.ok(sw.includes('./fonts/OFL.txt'));
 assert.ok(font.length>500000);
 assert.ok(app.includes("urduFontUrl=new URL('./fonts/NotoNastaliqUrdu.ttf'"));
 assert.ok(app.includes("document.fonts.load("));
 assert.ok(app.includes("const billFont=lang==='ur'"));
});

test('sheet and stock settings reject zero, negative and non-finite values before saving',()=>{
 assert.match(app,/function saveSettings\(\)\{[\s\S]*?Number\.isFinite\(v\)[\s\S]*?isRate\?v<0:v<=0/);
 assert.match(app,/سیٹنگز محفوظ ہوگئیں/);
 assert.match(app,/const sheetArea=Number\(settings\.sheetWidth\)\*Number\(settings\.sheetLength\);[\s\S]*?if\(!Number\.isFinite\(sheetArea\)\|\|sheetArea<=0/);
 assert.match(html,/<label>شیٹ چوڑائی<input id="sheetWidth" type="number" value="48">/);
 assert.match(html,/<label>شیٹ لمبائی<input id="sheetLength" type="number" value="96">/);
});

test('shelf, door and drawer counts reject negative, fractional and non-finite quantities',()=>{
 assert.match(app,/s=projectType==='kitchen'\?Number\(\$\('shelves'\)\.value\):0,doors=projectType==='kitchen'\?Number\(\$\('doors'\)\.value\):0,drawers=projectType==='kitchen'\?Number\(\$\('drawers'\)\.value\):0/);
 assert.match(app,/if\(projectType==='kitchen'&&\[s,doors,drawers\]\.some\(v=>!Number\.isSafeInteger\(v\)\|\|v<0\)\)/);
 assert.match(app,/شیلف، دروازوں اور درازوں کی تعداد صفر یا مثبت مکمل عدد میں درج کریں/);
 assert.doesNotMatch(app,/Math\.max\(0,Math\.floor\(Number\(\$\('shelves'\)/);
});

test('optional door drawer-front and drawer-box dimensions reject negative values',()=>{
 assert.match(app,/if\(\[doorPanelWidth,drawerFrontWidth,drawerFrontHeight\]\.some\(v=>!Number\.isFinite\(v\)\|\|v<0\|\|v>240\)\)/);
 assert.match(app,/drawerBoxRaw\[i\]!==''&&\(!Number\.isFinite\(v\)\|\|v<=0\)/);
 assert.match(app,/دراز باکس کی چوڑائی، گہرائی اور اونچائی تینوں درج کریں/);
});


test('custom cut part quantities reject fractions and non-positive values without flooring',()=>{
 assert.match(app,/qty=Number\(\$\('partQty'\)\.value\)/);
 assert.match(app,/!Number\.isSafeInteger\(qty\)\|\|qty<1/);
 assert.doesNotMatch(app,/qty=Math\.floor\(Number\(\$\('partQty'\)/);
});

test('saved custom cut parts are validated before entering the cut list',()=>{
 assert.match(app,/customParts\.some\(p=>!p\|\|typeof p\.name!=='string'/);
 assert.match(app,/Number\.isSafeInteger\(Number\(p\.qty\)\)/);
 assert.match(app,/\['16','17','4','5'\]\.includes\(String\(p\.thickness\)\)/);
});

test('material rates reject invalid values instead of silently converting them to zero',()=>{
 assert.match(app,/function saveRates\(\)\{[\s\S]*?!Number\.isFinite\(value\)\|\|value<0/);
 assert.doesNotMatch(app,/settings\[k\]=Math\.max\(0,Number\(\$\(k\)\.value\)\|\|0\)/);
});

test('hardware project quantities and edited rates reject invalid negative or non-finite values',()=>{
 assert.match(app,/if\(!hardwareCatalog\[i\]\|\|!Number\.isFinite\(q\)\|\|q<0\)/);
 assert.match(app,/if\(!Number\.isFinite\(value\)\|\|value<0\)/);
});


test('custom part names and cut-list cells are escaped before HTML rendering',()=>{
 assert.match(app,/parts\.map\(p=>'<tr><td>'\+escapeHtml\(p\.name\)/);
 assert.match(app,/escapeHtml\(p\.size\).*escapeHtml\(p\.q\).*escapeHtml\(p\.t\)/);
});


test('Gola length rejects negative and non-finite values even when Gola is not selected',()=>{
 assert.match(app,/const golaRunInches=Number\(\$\('golaRunInches'\)\.value\|\|0\)/);
 assert.match(app,/if\(!Number\.isFinite\(golaRunInches\)\|\|golaRunInches<0\)/);
 assert.doesNotMatch(app,/Math\.max\(0,Number\(\$\('golaRunInches'\)/);
});

test('saved custom part dimensions and quantities are escaped in the saved-items list',()=>{
 assert.match(app,/escapeHtml\(p\.length\).*escapeHtml\(p\.width\).*escapeHtml\(p\.qty\)/);
});


test('backup restore validates every catalog and setting before mutating app state',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 const restore=app.slice(i,j);
 assert.match(restore,/invalid setting/);
 assert.match(restore,/invalid custom materials/);
 assert.match(restore,/invalid custom parts/);
 assert.match(restore,/const restoreProjectType=\$\('projectType'\)\.value/);
 assert.match(restore,/d\.customParts===undefined\?\(d\.customPartsByType===undefined\?customParts:\(Array\.isArray\(d\.customPartsByType\[restoreProjectType\]\)\?d\.customPartsByType\[restoreProjectType\]:\[\]\)\):d\.customParts/);
 assert.match(restore,/invalid hardware/);
 assert.match(restore,/const nextSettings=/);
 assert.match(restore,/if\(!isValidSettings\(nextSettings\)\)throw new Error\('invalid settings'\)/);
 assert.match(restore,/settings=nextSettings;custom=nextCustom;customPartsByType=nextPartsByType;activeProjectType=\$\('projectType'\)\.value;customParts=Array\.isArray\(customPartsByType\[activeProjectType\]\)/);
 assert.match(restore,/کوئی تبدیلی محفوظ نہیں کی گئی/);
 assert.doesNotMatch(restore,/settings=\{\.\.\.defaults,\.\.\.d\.settings\}/);
 assert.match(restore,/if\(!isValidCustomPartsByType\(nextPartsByType\)\)throw new Error\('invalid project custom parts'\)/);
});


test('Android APK build copies bundled Urdu font and rebuilds when font assets change',()=>{
 assert.match(workflow,/fonts\/\*\*/);
 assert.match(workflow,/cp -R fonts www\/fonts/);
 assert.match(workflow,/cp -R fonts www\/fonts[\s\S]*npx cap add android/);
 assert.match(workflow,/assets\/public\/fonts\/NotoNastaliqUrdu\.ttf/);
 assert.match(workflow,/assets\/public\/fonts\/OFL\.txt/);
});

test('tall cabinet middle support is not guessed and remains manually configurable',()=>{
 assert.doesNotMatch(app,/if\(type==='tall'\)add\('درمیانی سپورٹ'/);
 assert.match(app,/ٹال کیبنٹ کی درمیانی سپورٹ ڈیزائن کے مطابق ہوتی ہے؛ اسے خودکار فرض نہیں کیا گیا/);
 assert.match(app,/function addCustomPart\(/);
});

test('workshop logo accepts only PNG, JPEG or WebP and enforces the size limit',()=>{
 assert.match(app,/\['image\/png','image\/jpeg','image\/webp'\]\.includes\(file\.type\)/);
 assert.match(app,/file\.size>1200000/);
 assert.match(html,/accept="image\/png,image\/jpeg,image\/webp"/);
});

test('custom material rate catalogue clearly states it is not automatically costed or billed',()=>{
 assert.match(html,/اضافی میٹریل نام اور ریٹ کی محفوظ فہرست ہے/);
 assert.match(html,/خودکار لاگت یا کسٹمر بل میں شامل نہیں ہوگا/);
 assert.match(html,/پروجیکٹ کی مقدار اور بل کے لیے ہارڈویئر فہرست استعمال کریں/);
});

test('corrupted or wrong-shaped local storage falls back safely instead of crashing app startup',()=>{
 assert.match(app,/function readStored\(key,fallback,validate\)/);
 assert.match(app,/try\{[\s\S]*JSON\.parse\(raw\)[\s\S]*catch\{return fallback;\}/);
 assert.match(app,/readStored\('ww_settings',\{\},isValidSettings\)/);
 assert.match(app,/const isValidSettings=value=>isRecord\(value\)&&Object\.entries\(value\)\.every/);
 assert.ok(app.includes("readStored('ww_custom',[],value=>Array.isArray(value)&&value.every(isValidCustomMaterial))"),'ww_custom');
 assert.ok(app.includes("readStored('ww_custom_parts',[],value=>Array.isArray(value)&&value.every(isValidCustomPart))"),'ww_custom_parts');
 assert.ok(app.includes("readStored('ww_custom_parts_by_type',{},isValidCustomPartsByType)"),'ww_custom_parts_by_type');
 assert.match(app,/readStored\('ww_hardware_catalog',\[\],value=>Array\.isArray\(value\)&&value\.every\(isValidHardwareItem\)\)/);
 assert.match(app,/readStored\('ww_workshop',\{\},isRecord\)/);
 assert.doesNotMatch(app,/JSON\.parse\(localStorage\.getItem\('ww_/);
});


test('drawer-box dimensions reject nonnumeric, partial and out-of-range entries without coercing invalid text to zero',()=>{
 assert.match(app,/const drawerBoxRaw=\['drawerBoxWidth','drawerBoxDepth','drawerBoxHeight'\]\.map\(id=>\$\(id\)\.value\.trim\(\)\)/);
 assert.match(app,/drawerBoxRaw\[i\]!==''&&\(!Number\.isFinite\(v\)\|\|v<=0\)/);
 assert.match(app,/drawerBoxDims\.some\(v=>v!==0\)&&drawerBoxDims\.some\(v=>v===0\)/);
 assert.match(app,/drawerBoxDims\.some\(v=>v>240\)/);
 assert.doesNotMatch(app,/const drawerBoxWidth=Number\(\$\('drawerBoxWidth'\)\.value\)\|\|0/);
});


test('workshop owner can choose which contact fields appear on customer bills',()=>{
 for(const id of ['showOwner','showPhone','showEmail','showAddress']) assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(app,/showOwner:\$\('showOwner'\)\.checked/);
 assert.match(app,/showPhone:\$\('showPhone'\)\.checked/);
 assert.match(app,/workshop\.showEmail!==false\?workshop\.workshopEmail/);
 assert.match(app,/workshop\.showAddress!==false\?workshop\.workshopAddress/);
 assert.match(app,/workshop\.showOwner!==false&&workshop\.ownerName/);
 assert.match(app,/workshop\.showPhone!==false&&workshop\.workshopPhone/);
});


test('hardware categories can be selected from suggestions or entered freely',()=>{
 assert.match(html,/id="hwCategory" list="hwCategories"/);
 assert.match(html,/id="hwCategories"/);
 assert.match(app,/category=\$\('hwCategory'\)\.value\.trim\(\)\|\|'دیگر'/);
});

test('saved custom hardware categories remain editable without reverting to built-in options',()=>{
 assert.match(app,/list="savedHwCategories" value="\x27\+escapeHtml\(x\.category\|\|\x27دیگر\x27\)\+\x27" data-hw-field="category"/);
 assert.match(app,/id="savedHwCategories"/);
 assert.doesNotMatch(app,/data-hw-field="category" data-hw-idx="\x27\+i\+\x27"><option/);
});

test('hardware category suggestions use one shared datalist for the catalogue',()=>{
 const catalog=app.slice(app.indexOf('function loadHardwareCatalog'),app.indexOf('function addHardware'));
 assert.equal((catalog.match(/id="savedHwCategories"/g)||[]).length,1);
 assert.match(catalog,/list="savedHwCategories"/);
});


test('hardware catalogue actually adds and renders more than 100 user-defined items',()=>{
 const start=app.indexOf('function addHardware(){');
 const end=app.indexOf('function escapeHtml',start);
 assert.ok(start>=0&&end>start);
 const source=app.slice(start,end);
 const fields={hwName:{value:''},hwCategory:{value:'اپنی کیٹیگری'},hwUnit:{value:'عدد'},hwRate:{value:'12'},hwSpec:{value:'ٹیسٹ سائز'}};
 const context={hardwareCatalog:[],activeProjectType:'kitchen',$(id){return fields[id]},saveHardwareCatalog(){},loadHardwareCatalog(){},toast(){},recalculateIfVisible(){}};
 runInNewContext(source,context);
 for(let i=0;i<150;i++){fields.hwName.value='آئٹم '+i;context.addHardware();}
 assert.equal(context.hardwareCatalog.length,150);
 assert.equal(context.hardwareCatalog[149].category,'اپنی کیٹیگری');
 const renderStart=app.indexOf('function loadHardwareCatalog(){');
 const renderEnd=app.indexOf('function addHardware(){',renderStart);
 const host={innerHTML:''};
 const renderContext={hardwareCatalog:context.hardwareCatalog,activeProjectType:'kitchen',hardwareProjectQty(item){return Number(item.projectQtyByType?.kitchen??item.projectQty??0)},escapeHtml(value){return String(value)},$(){return host}};
 runInNewContext(app.slice(renderStart,renderEnd),renderContext);
 renderContext.loadHardwareCatalog();
 assert.equal((host.innerHTML.match(/data-hw-idx=/g)||[]).length,150*5);
 assert.equal((host.innerHTML.match(/id="savedHwCategories"/g)||[]).length,1);
});

test('wardrobe, bed, door and custom furniture use only explicitly entered cut parts',()=>{
 assert.match(html,/id="projectType"><option value="kitchen">کچن<\/option><option value="wardrobe">الماری<\/option><option value="bed">بیڈ<\/option><option value="door">دروازہ<\/option><option value="ironingStand">استری اسٹینڈ<\/option><option value="custom">دیگر فرنیچر<\/option>/);
 assert.match(app,/const projectType=\$\('projectType'\)\.value/);
 const start=app.indexOf("if(projectType==='kitchen'){");
 const end=app.indexOf("const sheetArea=",start);
 const block=app.slice(start,end);
 assert.ok(start>=0&&end>start);
 assert.match(block,/add\('سائیڈ پینل',h,d,2\)/);
 assert.match(block,/else if\(!customParts\.length\)/);
 assert.match(html,/مجموعی سائز سے پارٹس خودکار فرض نہیں کیے جائیں گے/);
});

test('non-kitchen projects do not require kitchen dimensions or inherit kitchen door and drawer counts',()=>{
 assert.match(app,/s=projectType==='kitchen'\?Number\(\$\('shelves'\)\.value\):0,doors=projectType==='kitchen'\?Number\(\$\('doors'\)\.value\):0,drawers=projectType==='kitchen'\?Number\(\$\('drawers'\)\.value\):0,doorHeight=projectType==='kitchen'\?Number\(\$\('doorHeight'\)\.value\):0/);
 assert.ok(app.includes("if([w,h,d].some(v=>!Number.isFinite(v)||v<=0||v>240))"));
 assert.match(app,/if\(projectType==='kitchen'&&\[s,doors,drawers\]/);
});

test('non-kitchen furniture does not display a misleading kitchen cabinet preview',()=>{
 assert.match(app,/renderDrawings\(w,h,d,projectType==='kitchen'\?doors:0,projectType==='kitchen'\?s:0,projectType(?:,shelfPositions)?\)/);
 assert.match(app,/صرف حوالہ جاتی خاکہ ہے؛ کٹنگ لسٹ میں صرف آپ کے درج کردہ کسٹم پارٹس شامل ہیں/);
 assert.match(app,/صرف حوالہ جاتی خاکہ ہے؛ کٹنگ لسٹ میں صرف آپ کے درج کردہ کسٹم پارٹس شامل ہیں/);
});

test('selected furniture type is visible in calculator heading and customer bill title',()=>{
 assert.match(html,/<h2 id="calculatorTitle">کچن کیبنٹ کیلکولیٹر<\/h2>/);
 assert.match(app,/projectTitleLabels=\{kitchen:'کچن کیبنٹ کیلکولیٹر',wardrobe:'الماری — کسٹم کٹنگ کیلکولیٹر',bed:'بیڈ — کسٹم کٹنگ کیلکولیٹر',door:'دروازہ — کسٹم کٹنگ کیلکولیٹر'/);
 assert.match(app,/projectLabels=\{kitchen:\{ur:'کچن',en:'Kitchen'\},wardrobe:\{ur:'الماری',en:'Wardrobe'\},bed:\{ur:'بیڈ',en:'Bed'\},door:\{ur:'دروازہ',en:'Door'\}/);
 assert.match(app,/const title=\(lang==='ur'\?'ووڈ ورک پرو — سامان کا بل':'Wood Work Pro — Customer Material List'\)\+' — '\+\(lang==='ur'\?projectLabel\.ur:projectLabel\.en\)/);
});

test('overall dimensions stay visible for all projects while kitchen-specific inputs remain conditional',()=>{
 for(const id of ["width","height","depth"]) assert.match(html,new RegExp('<label>[^]*?id="'+id+'"'));
 for(const id of ["cabinetType","shelves","doors","doorHeight","drawers","doorPanelWidth","drawerFrontWidth","drawerFrontHeight","drawerBoxWidth","drawerBoxDepth","drawerBoxHeight","drawerBottomThickness","back"]) assert.match(html,new RegExp('<label class="kitchen-only">[^]*?id="'+id+'"'));
 assert.match(app,/function updateProjectTypeUI\(\)\{const isKitchen=/);
 assert.match(app,/document\.querySelectorAll\('\.kitchen-only'\)/);
 assert.match(app,/let lastAutoDepth=12;\$\('depth'\)\.addEventListener\('input',\(\)=>\{lastAutoDepth=null;\}\);\$\('projectType'\)\.addEventListener\('change',\(\)=>\{if\(lastAutoDepth!==null\)/);
});

test('custom cut parts can be cleared only after explicit confirmation and persisted empty',()=>{
 assert.match(html,/id="clearCustomParts"/);
 assert.match(app,/function clearCustomParts\(\)\{[\s\S]*?window\.confirm\([\s\S]*?customParts=\[\];saveProjectCustomParts\(\);loadCustomParts\(\);recalculateIfVisible\(\);/);
 assert.match(app,/\$\('clearCustomParts'\)\.addEventListener\('click',clearCustomParts\)/);
});


test('custom cut parts are isolated by project type and survive switching',()=>{
 assert.match(app,/let customPartsByType=readStored\('ww_custom_parts_by_type',\{\},isValidCustomPartsByType\)/);
 assert.match(app,/function saveProjectCustomParts\(\)[\s\S]*?save\('ww_custom_parts_by_type',customPartsByType\)[\s\S]*?save\('ww_custom_parts',customParts\)/);
 assert.match(app,/function switchProjectCustomParts\(\)[\s\S]*?activeProjectType=next;customParts=Array\.isArray\(customPartsByType\[next\]\)\?customPartsByType\[next\]:\[\]/);
 assert.match(app,/\$\('projectType'\)\.addEventListener\('change',\(\)=>\{if\(lastAutoDepth!==null\)[\s\S]*?switchProjectCustomParts\(\);updateProjectTypeUI\(\);\}\)/);
 assert.match(app,/customPartsByType,hardwareCatalog/);
 assert.match(app,/const nextPartsByType=d\.customPartsByType/);
});


test('legacy custom parts migrate safely after storage helper initialization',()=>{
 assert.match(app,/const migrateLegacyParts=!Object\.keys\(customPartsByType\)\.length&&customParts\.length>0/);
 assert.match(app,/if\(migrateLegacyParts\)customPartsByType\[activeProjectType\]=customParts/);
 assert.match(app,/const save=\(key,val\)=>localStorage\.setItem\(key,JSON\.stringify\(val\)\);\nif\(migrateLegacyParts\)save\('ww_custom_parts_by_type',customPartsByType\)/);
});


test('deleting one custom part updates only the active project list',()=>{
 assert.match(app,/customParts\.splice\(Number\(b\.dataset\.partDel\),1\);saveProjectCustomParts\(\);loadCustomParts\(\)/);
});

test('bulk custom cut-part entry validates every row before saving any parts',()=>{
 assert.match(html,/id="bulkPartsInput"/);
 assert.match(html,/id="addBulkParts"/);
 assert.match(app,/function addBulkCustomParts\(\)/);
 assert.ok(app.includes('raw.split(/\\r?\\n/)'));
 assert.ok(app.includes("entry.line.split(/[,،]/)"));
 assert.match(app,/if\(errors\.length\)\{toast\(/);
 assert.match(app,/customParts\.push\(\.\.\.parsed\);saveProjectCustomParts\(\)/);
 assert.match(app,/addBulkParts'\)\.addEventListener\('click',addBulkCustomParts\)/);
});


test('customer image bill reserves space for draft warning before table',()=>{
 assert.match(app,/tableTop=draftLabel\?180:145/);
 assert.match(app,/fillRect\(35,tableTop,w-70,48\)/);
 assert.match(app,/fillText\(v,x\[i\],tableTop\+32\)/);
 assert.match(app,/const y=tableTop\+65\+i\*rowH/);
});


test('backup restore validates workshop fields and logo data before changing app state',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf('loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();',i);
 const restore=app.slice(i,j);
 assert.match(restore,/invalid workshop field/);
 assert.match(restore,/invalid workshop visibility/);
 assert.match(restore,/isValidWorkshopLogo\(d\.workshopLogo\)/);
 assert.match(app,/function isValidWorkshopLogo\(value\)/);
 assert.match(app,/value\.length<=1700000/);
 assert.match(restore,/settings=nextSettings;custom=nextCustom/);
});


test('customer bill PDF PNG and JPG controls invoke their matching exports',()=>{
 assert.match(app, /\$\('billPdf'\)\.addEventListener\('click',\(\)=>exportCustomerBill\('pdf'\)\)/);
 assert.match(app, /\$\('billPng'\)\.addEventListener\('click',\(\)=>exportCustomerBill\('png'\)\)/);
 assert.match(app, /\$\('billJpg'\)\.addEventListener\('click',\(\)=>exportCustomerBill\('jpg'\)\)/);
 assert.match(app, /canvas\.toDataURL\(format==='jpg'\?'image\/jpeg':'image\/png',\.94\)/);
 assert.match(app, /if\(format==='pdf'\)/);
});

test('PNG/JPG customer bills enforce safe canvas dimensions and pixel area before allocation',()=>{
 const i=app.indexOf('function exportCustomerBill');
 const j=app.indexOf('// Build marker',i);
 const bill=app.slice(i,j);
 assert.match(app,/const maxCustomerBillImagePixels=16_777_216/);
 assert.match(bill,/pixelHeight>32767\|\|pixelWidth\*pixelHeight>maxCustomerBillImagePixels/);
 assert.match(bill,/Image bill exceeds the safe canvas size; use PDF for the complete bill/);
 assert.ok(bill.indexOf('pixelWidth*pixelHeight>maxCustomerBillImagePixels')<bill.indexOf("document.createElement('canvas')"));
 assert.ok(bill.indexOf("if(format==='pdf')")<bill.indexOf('pixelHeight>32767'));
 assert.ok(bill.indexOf('canvas.width=pixelWidth;canvas.height=pixelHeight')<bill.indexOf('canvas.getContext'));
 assert.match(bill,/if\(!ctx\)\{toast/);
 assert.ok(bill.indexOf("if(!imageData||imageData==='data:,')")<bill.indexOf("link.click()"));
 assert.match(bill,/imageData==='data:,'/);
});

test('customer bill shows only material name, size and quantity in PDF and image exports',()=>{
 const i=app.indexOf('async function exportCustomerBill');
 const j=app.indexOf('// Build marker',i);
 const bill=app.slice(i,j);
 assert.match(bill,/const labels=lang==='ur'\?\['سامان','سائز \/ پیمائش','تعداد'\]:\['Material','Size \/ Measurement','Quantity'\]/);
 assert.match(bill,/size:lang==='ur'\?r\.size:/);
 assert.match(bill,/qty:lang==='ur'\?\(r\.qtyUr\?\?r\.qty\):\(r\.qtyEn\?\?r\.qty\)/);
 assert.match(bill,/rows\.map\(r=>'<tr><td>'\+escapeHtml\(r\.name\)/);
 assert.doesNotMatch(bill,/فی یونٹ ریٹ|Unit Rate|Grand Total|کل رقم|billTotal|r\.rate|r\.amount/);
 assert.match(bill,/if\(!customerRows\.length\)/);
 assert.match(bill,/draftMissing=!workshop\.workshopName\|\|!workshop\.workshopPhone/);
});

test('shared sheet backup validation accepts real saved parts and rejects malformed dimensions, thicknesses and quantities',()=>{
 assert.match(app,/!!item\.name\.trim\(\)/);
 assert.match(app,/!!p\.name\.trim\(\)/);
 assert.match(app,/!!p\.size\.trim\(\)/);
 const declaration=app.match(/const isValidSharedSheetProjects=([^;]+);/)[1];
 const validator=runInNewContext('('+declaration+')',{isRecord:value=>value!==null&&typeof value==='object'&&!Array.isArray(value)});
 const project=(size,t='16mm',q=1)=>[{name:'کچن',parts:[{name:'سائیڈ',size,t,q}]}];
 for(const [size,t] of [['12 × 48','16mm'],['18 × 96','17mm'],['12.5 × 48.25','4mm پریس'],['12 × 48','5mm پریس'],['12 × 48','4mm'],['12 × 48','5mm'],['12 × 48','لکڑی'],['12 × 48','حوالہ']]){
  assert.equal(validator(project(size,t)),true,'valid saved part rejected: '+size+', '+t);
 }
 for(const [size,t,q] of [['','16mm',1],['abc × 48','16mm',1],['12 × 48','3mm',1],['12 × 48','18mm',1],['12 × 48','16mm پریس',1],['12 × 48','16mm',0],['12 × 48','16mm',1.5]]){
  assert.equal(validator(project(size,t,q)),false,'invalid saved part accepted: '+size+', '+t+', '+q);
 }
});
test('backup includes shared sheet projects and restore validates, persists, and rerenders them',()=>{
 const backup=app.slice(app.indexOf("$('backup').addEventListener"),app.indexOf("$('restore').addEventListener"));
 const restore=app.slice(app.indexOf("$('restore').addEventListener"),app.indexOf('loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();'));
 assert.match(backup,/sharedSheetProjects/);
 assert.match(restore,/const nextSharedSheetProjects=d\.sharedSheetProjects===undefined\?sharedSheetProjects:d\.sharedSheetProjects/);
 assert.match(restore,/isValidSharedSheetProjects\(nextSharedSheetProjects\)/);
 assert.match(restore,/save\('ww_shared_sheet_projects',sharedSheetProjects\)/);
 assert.match(restore,/renderSharedSheetProjects\(\)/);
});

test('backup restore rolls back in-memory state and stored keys if a storage write fails',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf('loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();',i);
 const restore=app.slice(i,j);
 assert.match(restore,/const previous=\{settings,custom,customParts,customPartsByType,activeProjectType,hardwareCatalog,sharedSheetProjects,workshop,workshopLogoData\}/);
 assert.match(restore,/const storageKeys=\['ww_workshop','ww_workshop_logo','ww_settings','ww_custom','ww_custom_parts_by_type','ww_custom_parts','ww_hardware_catalog','ww_shared_sheet_projects'\]/);
 assert.match(restore,/catch\(storageError\)/);
 assert.match(restore,/\(\{settings,custom,customParts,customPartsByType,activeProjectType,hardwareCatalog,sharedSheetProjects,workshop,workshopLogoData\}=previous\)/);
 assert.match(restore,/for\(const key of storageKeys\).*localStorage\.removeItem\(key\).*localStorage\.setItem\(key,value\)/);
 assert.match(restore,/throw storageError/);
});

test('backup restore restores original storage and memory after a mid-restore write failure',()=>{
 const start=app.indexOf(' const previous={settings,custom,customParts,customPartsByType,activeProjectType,hardwareCatalog,sharedSheetProjects,workshop,workshopLogoData}');
 const stop=app.indexOf("e.target.value='';});",start);
 assert.ok(start>=0&&stop>start,'restore transaction block must exist');
 const transaction=app.slice(start,stop);
 const initial={
  settings:{rate:1},custom:[{name:'old'}],customParts:[{name:'oldpart',length:1,width:1,qty:1,thickness:16}],
  customPartsByType:{kitchen:[]},activeProjectType:'kitchen',hardwareCatalog:[{name:'oldhw',rate:1,projectQty:1}],
  hardwareCatalog:[{name:'oldhw',rate:1,projectQty:1}],sharedSheetProjects:[{name:'old project',parts:[]}],workshop:{workshopName:'Old workshop'},workshopLogoData:'old-logo'
 };
 const keys=['ww_workshop','ww_workshop_logo','ww_settings','ww_custom','ww_custom_parts_by_type','ww_custom_parts','ww_hardware_catalog','ww_shared_sheet_projects'];
 const stored=Object.fromEntries(keys.map(k=>[k,'old:'+k]));
 let failed=false;
 const storage={
  getItem(k){return stored[k]??null},
  setItem(k,v){if(k==='ww_hardware_catalog'&&!failed){failed=true;throw new Error('quota')}stored[k]=String(v)},
  removeItem(k){delete stored[k]}
 };
 const messages=[];
 const ctx={...initial,messages,localStorage:storage,d:{workshopLogo:'data:image/png;base64,AAA'},$(){return {value:'kitchen'}},
  save(k,v){storage.setItem(k,JSON.stringify(v))},
  saveProjectCustomParts(){this.customPartsByType[this.activeProjectType]=this.customParts;this.save('ww_custom_parts_by_type',this.customPartsByType);this.save('ww_custom_parts',this.customParts)},
  saveHardwareCatalog(){storage.setItem('ww_hardware_catalog',JSON.stringify(this.hardwareCatalog))},
  loadSettings(){},loadCustom(){},loadCustomParts(){},loadHardwareCatalog(){},loadWorkshop(){},renderSharedSheetProjects(){},toast(message){messages.push(message)},
  e:{target:{value:'file'}}
 };
 const nextSettings={rate:9},nextCustom=[{name:'new'}],nextParts=[{name:'newpart',length:2,width:2,qty:1,thickness:17}],nextPartsByType={kitchen:nextParts},nextHardware=[{name:'newhw',rate:2,projectQty:1}],nextWorkshop={workshopName:'New workshop'};
 Object.assign(ctx,{nextSettings,nextCustom,nextParts,nextPartsByType,nextHardware,nextWorkshop});
 runInNewContext('try {'+transaction,ctx);
 for(const key of keys)assert.equal(stored[key],'old:'+key,'stored key rolled back: '+key);
 assert.deepEqual(ctx.settings,initial.settings);
 assert.deepEqual(ctx.custom,initial.custom);
 assert.deepEqual(ctx.hardwareCatalog,initial.hardwareCatalog);
 assert.deepEqual(ctx.sharedSheetProjects,initial.sharedSheetProjects);
 assert.equal(ctx.workshop.workshopName,'Old workshop');
 assert.ok(['بیک اپ فائل میں غلط یا نامکمل ڈیٹا ہے؛ کوئی تبدیلی محفوظ نہیں کی گئی','بحالی ناکام ہوئی؛ پرانا ڈیٹا مکمل واپس نہ آیا ہو سکتا ہے، براہِ کرم اسٹوریج چیک کریں'].includes(messages.at(-1)));
});

test('backup restore warns if storage rollback itself cannot fully restore old values',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 const restore=app.slice(i,j);
 assert.match(restore,/catch\(rollbackError\)\{restoreRollbackFailed=true;\}/);
 assert.match(restore,/restoreRollbackFailed\?'بحالی ناکام ہوئی؛ پرانا ڈیٹا مکمل واپس نہ آیا ہو سکتا ہے، براہِ کرم اسٹوریج چیک کریں'/);
});


test('optional workshop tax and registration details persist, restore, and appear in customer bills',()=>{
 assert.match(html,/id="taxRegistration"/);
 assert.match(app,/taxRegistration:\$\('taxRegistration'\)\.value\.trim\(\)/);
 assert.match(app,/\['workshopName','ownerName','workshopPhone','workshopEmail','workshopAddress','taxRegistration'\]/);
 assert.match(app,/if\(nextWorkshop\[k\]!==undefined&&typeof nextWorkshop\[k\]!=='string'\)/);
 assert.match(app,/workshop\.taxRegistration\?\(\(lang==='ur'\?'ٹیکس \/ رجسٹریشن: ':'Tax \/ Registration: '\)\+workshop\.taxRegistration\):''/);
});

test('workshop tax field markup uses a real line break, not visible backslash characters',()=>{
 assert.ok(html.includes('</label>\n<label>ٹیکس / رجسٹریشن نمبر'));
 assert.ok(!html.includes('\\n<label>ٹیکس / رجسٹریشن نمبر'));
});


test('customer bill export requires a bill number before generating any format',()=>{
 assert.match(html,/<input id="billNumber"[^>]*required/);
 assert.match(app,/if\(!\$\('billNumber'\)\.value\.trim\(\)\)\{toast\('بل نمبر درج کریں'\);\$\('billNumber'\)\.focus\(\);return\}/);
});


test('customer name is optional while bill number remains required for customer bill export',()=>{
 assert.match(html,/<label>کسٹمر کا نام \(اختیاری\)<input id="customerName"[^>]*>/);
 assert.doesNotMatch(html,/<input id="customerName"[^>]*required/);
 assert.match(html,/<input id="billNumber"[^>]*required/);
 assert.doesNotMatch(app,/if\(!\$\('customerName'\)\.value\.trim\(\)\)/);
 assert.match(app,/if\(!\$\('billNumber'\)\.value\.trim\(\)\)\{toast\('بل نمبر درج کریں'\);\$\('billNumber'\)\.focus\(\);return\}/);
});

test('wood stock combines Patti-hinge allowance with manually entered shelf-door support length',()=>{
 assert.ok(html.includes('id="shelfDoorWoodInches"'));
 assert.match(app,/const extraShelfWoodInches=projectType==='kitchen'\?Number\(\$\('shelfDoorWoodInches'\)\.value\|\|0\):0/);
 assert.match(app,/const pattiWoodInches=\$\('hinge'\)\.value==='patti'&&doors>0&&!timberFrameOnly\?doors\*2\*doorHeight:0/);
 assert.match(app,/const wood=Math\.ceil\(\(pattiWoodInches\+extraShelfWoodInches\+timberFrameInches\)\/\(\(Number\(settings\.woodLength\)\|\|10\)\*12\)\)/);
 assert.match(app,/extraShelfWoodInches<0\|\|extraShelfWoodInches>10000/);
});

test('offline app does not depend on remote fonts or external web assets',()=>{
 assert.doesNotMatch(css,/https:/i);
 assert.doesNotMatch(html,/https:/i);
 assert.match(sw,/NotoNastaliqUrdu\.ttf/);
 assert.match(sw,/caches\.open\(CACHE\)\.then\(c=>c\.addAll\(FILES\)\)/);
});

test('corrupt hardware catalogue entries cannot crash startup or leak invalid quantities',()=>{
 assert.match(app,/const isValidHardwareItem=item=>isRecord\(item\)[\s\S]*?projectQtyByType===undefined/);
 assert.match(app,/readStored\('ww_hardware_catalog',\[\],value=>Array\.isArray\(value\)&&value\.every\(isValidHardwareItem\)\)/);
 const start=app.indexOf('const isValidHardwareItem=');
 const end=app.indexOf("let customerRows",start);
 const source=app.slice(start,end);
 const valid={name:'پیچ',spec:'1 inch',unit:'عدد',rate:2,projectQty:0,projectQtyByType:{kitchen:2}};
 const ctx={isRecord:value=>value!==null&&typeof value==='object'&&!Array.isArray(value),Number,valid};
 const checks=runInNewContext(source.replace(/let hardwareCatalog=readStored\([^;]+;/,'const hardwareCatalog=[];')+'\n[isValidHardwareItem(valid),isValidHardwareItem(null),isValidHardwareItem({name:"bad",rate:-1}),isValidHardwareItem({...valid,projectQtyByType:{other:3}})]',ctx);
 assert.deepEqual(Array.from(checks),[true,false,false,false]);
});


test('corrupt saved custom materials and project cut parts safely fall back instead of crashing startup',()=>{
 assert.match(app,/readStored\('ww_custom',\[\],value=>Array\.isArray\(value\)&&value\.every\(isValidCustomMaterial\)\)/);
 assert.match(app,/readStored\('ww_custom_parts',\[\],value=>Array\.isArray\(value\)&&value\.every\(isValidCustomPart\)\)/);
 assert.match(app,/readStored\('ww_custom_parts_by_type',\{\},isValidCustomPartsByType\)/);
 const start=app.indexOf('const defaults=');
 const end=app.indexOf('let settings=',start);
 const source=app.slice(start,end);
 const storage={
  'ww_custom':'[null,{"name":"bad","rate":-1}]',
  'ww_custom_parts':'[null,{"name":"bad","length":0,"width":2,"qty":1,"thickness":16}]',
  'ww_custom_parts_by_type':'{"kitchen":[null]}'
 };
 const ctx={isRecord:value=>value!==null&&typeof value==='object'&&!Array.isArray(value),Number,Array,Object,localStorage:{getItem:key=>storage[key]??null}};
 const result=runInNewContext(source+
  "({custom:readStored('ww_custom',[],value=>Array.isArray(value)&&value.every(isValidCustomMaterial)),parts:readStored('ww_custom_parts',[],value=>Array.isArray(value)&&value.every(isValidCustomPart)),byType:readStored('ww_custom_parts_by_type',{},isValidCustomPartsByType),validMaterial:isValidCustomMaterial({name:'پروفائل',rate:0}),validPart:isValidCustomPart({name:'سائیڈ',length:30,width:20,qty:2,thickness:16}),validProjectType:isValidCustomPartsByType({kitchen:[{name:'سائیڈ',length:30,width:20,qty:2,thickness:16}]}),invalidProjectType:isValidCustomPartsByType({unknown:[{name:'سائیڈ',length:30,width:20,qty:2,thickness:16}]}),validSettings:isValidSettings({rateLasani:0,sheetWidth:48,woodSize:'1 × 2.5 انچ'}),invalidSettings:isValidSettings({rateLasani:-1}),invalidStock:isValidSettings({sheetWidth:0})})",
  ctx);
 assert.deepEqual(JSON.parse(JSON.stringify(result)),{custom:[],parts:[],byType:{},validMaterial:true,validPart:true,validProjectType:true,invalidProjectType:false,validSettings:true,invalidSettings:false,invalidStock:false});
});


test('material, press, Gola, Patti hinge and drawer estimates match numeric workshop scenarios',()=>{
 const start=app.indexOf('const sheetArea=');
 const end=app.indexOf("$('sheetCount')",start);
 assert.ok(start>=0&&end>start,'stock calculation block must exist');
 const source='(function(){'+app.slice(start,end)+'return {lasaniSheets,uvSheets,pressSheets4,pressSheets5,backSheets,gola,wood,hinge6,hinge7,otherHinges,runners,total};})()';
 const run=(parts,fields,extra={})=>runInNewContext(source,{
  defaults:{rateLasani:6500,rateUv:8500,ratePress:2800,rateGola:1200,rateWood:700,rateHinge6:900,rateHinge7:1100,rateHingeOther:180,rateRunner:1200,sheetWidth:48,sheetLength:96,lasaniThickness:16,uvThickness:17,pressThickness:4,woodLength:10,golaLength:8},
  settings:{rateLasani:6500,rateUv:8500,ratePress:2800,rateGola:1200,rateWood:700,rateHinge6:900,rateHinge7:1100,rateHingeOther:180,rateRunner:1200,sheetWidth:48,sheetLength:96,lasaniThickness:16,uvThickness:17,pressThickness:4,woodLength:10,golaLength:8},
  parts,projectType:'kitchen',doors:4,doorHeight:24,drawers:2,golaRunInches:192,
  hardwareCatalog:[],activeProjectType:'kitchen',hardwareProjectQty:()=>0,customerRows:[],
  $:id=>fields[id]||{value:'',textContent:''},Number,Object,Math,Array,
  ...extra
 });
 const fields={back:{value:'0'},gola:{value:'yes'},shelfDoorWoodInches:{value:'0'},hinge:{value:'patti'}};
 const parts=[
  {name:'Lasani',size:'48 × 48',q:1,t:'16mm'},
  {name:'UV',size:'48 × 48',q:1,t:'17mm'},
  {name:'4mm press',size:'48 × 48',q:1,t:'4mm پریس'},
  {name:'5mm press',size:'48 × 48',q:1,t:'5mm پریس'}
 ];
 const result=run(parts,fields);
 assert.deepEqual(JSON.parse(JSON.stringify(result)),{
  lasaniSheets:1,uvSheets:1,pressSheets4:1,pressSheets5:1,backSheets:2,
  gola:2,wood:2,hinge6:2,hinge7:0,otherHinges:0,runners:2,total:28600
 });
 const tall=run([], {...fields,hinge:{value:'patti'}},{doors:3,doorHeight:30,golaRunInches:0});
 assert.equal(tall.hinge7,3);
 assert.equal(tall.hinge6,0);
 assert.equal(tall.wood,2);
});


test('hardware quantities remain isolated per project and legacy quantities migrate without being copied to every project',()=>{
 const start=app.indexOf('function hardwareProjectQty');
 const end=app.indexOf('function loadCustomParts',start);
 assert.ok(start>=0&&end>start,'hardware project quantity logic must exist');
 const source=app.slice(start,end);
 const catalog=[
  {name:'رنر',rate:100,projectQty:3},
  {name:'ہینڈل',rate:50,projectQty:0,projectQtyByType:{kitchen:4,wardrobe:2}}
 ];
 let saves=0;
 const ctx={activeProjectType:'kitchen',hardwareCatalog:catalog,saveHardwareCatalog(){saves++},Number};
 const result=runInNewContext(source+`
  ({kitchenLegacy:hardwareProjectQty(hardwareCatalog[0],'kitchen'),
    wardrobeLegacy:hardwareProjectQty(hardwareCatalog[0],'wardrobe'),
    kitchenModern:hardwareProjectQty(hardwareCatalog[1],'kitchen'),
    wardrobeModern:hardwareProjectQty(hardwareCatalog[1],'wardrobe'),
    bedModern:hardwareProjectQty(hardwareCatalog[1],'bed'),
    migrated:hardwareCatalog[0].projectQtyByType,
    unchanged:hardwareCatalog[1].projectQtyByType})`,ctx);
 assert.deepEqual(JSON.parse(JSON.stringify(result)),{
  kitchenLegacy:3,wardrobeLegacy:0,kitchenModern:4,wardrobeModern:2,bedModern:0,
  migrated:{kitchen:3},unchanged:{kitchen:4,wardrobe:2}
 });
 assert.equal(saves,1,'legacy migration is persisted once');
});


test('customer PDF export escapes workshop, customer and material text before writing printable HTML',async()=>{
 const start=app.indexOf('async function exportCustomerBill');
 const end=app.indexOf('// Build marker',start);
 assert.ok(start>=0&&end>start,'customer bill export function must exist');
 const source=app.slice(start,end);
 let written='';
 const fields={
  billNumber:{value:'INV-77'},billLanguage:{value:'en'},projectType:{value:'kitchen'},customerName:{value:'<img src=x onerror=alert(1)>'}
 };
 const ctx={
  customerRows:[{name:'<svg onload=alert(1)>',size:'24 × 48 in',qty:2}],
  workshop:{workshopName:'<b>Workshop</b>',workshopPhone:'03000000000',ownerName:'',workshopEmail:'',workshopAddress:'',taxRegistration:'',showOwner:true,showPhone:true,showEmail:true,showAddress:true},
  workshopLogoData:'',
  $(id){return fields[id]||{value:''}},
  escapeHtml(value){return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))},
  window:{confirm(){return true},open(){return {document:{write(value){written=value},close(){}}}}},
  URL,location:{href:'https://example.test/'},Date
 };
 await runInNewContext(source+'; exportCustomerBill("pdf")',ctx);
 assert.ok(written.includes('&lt;b&gt;Workshop&lt;/b&gt;'));
 assert.ok(written.includes('&lt;img src=x onerror=alert(1)&gt;'));
 assert.ok(written.includes('&lt;svg onload=alert(1)&gt;'));
 assert.doesNotMatch(written,/<(?:img|svg|b)\b/i);
});


test('workshop logo data accepts only bounded base64 image data URIs',()=>{
 const i=app.indexOf('function isValidWorkshopLogo');
 const j=app.indexOf('function escapeHtml',i);
 assert.ok(i>=0&&j>i,'workshop logo validator must exist');
 const validator=app.slice(i,j);
 const check=value=>runInNewContext(validator+';isValidWorkshopLogo(value)',{value});
 assert.equal(check('data:image/png;base64,iVBORw0KGgo='),true);
 assert.equal(check('data:image/jpeg;base64,/9j/4AAQSkZJRg=='),true);
 assert.equal(check('data:image/webp;base64,UklGRg=='),true);
 assert.equal(check(''),true);
 assert.equal(check('data:image/png;base64,"><svg onload=alert(1)>'),false);
 assert.equal(check('data:image/svg+xml;base64,PHN2Zz4='),false);
 assert.equal(check('data:image/png;base64,'),false);
 assert.equal(check('data:image/png;base64,abc def'),false);
 assert.equal(check('data:image/png;base64,'+'A'.repeat(1700000)),false);
});


test('Android PDF bill uses the native Capacitor print dialog with browser fallback',()=>{
 assert.match(app,/window\.WoodWorkPrinter&&typeof window\.WoodWorkPrinter\.printHtml==='function'/);
 assert.match(app,/await window\.WoodWorkPrinter\.printHtml\(\{name:'Wood Work Pro - '\+billNo,html:printableHtml\}\)/);
 assert.ok(app.includes("const printableHtml='<!doctype html>"));
  assert.ok(app.includes('</style></head><body><div class=\"head\">'));
 assert.ok(app.includes("<head><meta charset="));
 assert.ok(app.includes("+'</tbody></table></body></html>';"));
 assert.ok(html.includes('<script src="./native-printer.js"></script><script src="./app.js"></script>'));
 assert.match(workflow,/npx esbuild native-printer-entry\.js --bundle --format=iife --outfile=www\/native-printer\.js/);
 assert.match(sw,/native-printer\.js/);
 const entry=readFileSync(new URL('../native-printer-entry.js',import.meta.url),'utf8');
 assert.match(entry,/import \{ Printer \} from '@capgo\/capacitor-printer'/);
 assert.match(entry,/window\.WoodWorkPrinter = Printer/);
});

test('all furniture types require overall dimensions and receive a labelled reference drawing while custom cut sizes stay manual',()=>{
 assert.ok(app.includes("if([w,h,d].some(v=>!Number.isFinite(v)||v<=0||v>240))"));
 assert.ok(app.includes("renderDrawings(w,h,d,projectType==='kitchen'?doors:0,projectType==='kitchen'?s:0,projectType,shelfPositions)"));
 assert.ok(app.includes("صرف حوالہ جاتی خاکہ ہے؛ کٹنگ لسٹ میں صرف آپ کے درج کردہ کسٹم پارٹس شامل ہیں"));
 for(const id of ['width','height','depth']) assert.ok(html.includes('id="'+id+'"'));
 assert.ok(html.includes("مجموعی سائز سے پارٹس خودکار فرض نہیں کیے جائیں گے"));
});

test('non-kitchen reference drawings show distinct visual layouts without inventing cut parts',()=>{
 assert.match(app,/if\(projectType==='wardrobe'\)\{front=frame\+wardrobe;frontTitle='الماری — فرنٹ ریفرنس'/);
 assert.match(app,/else if\(projectType==='bed'\)\{front=bed;frontTitle='بیڈ — اوپر سے ریفرنس'/);
 assert.match(app,/else if\(projectType==='door'\)\{front=door;frontTitle='دروازہ — فرنٹ ریفرنس'/);
 assert.match(app,/else if\(projectType==='custom'\)\{front=custom;frontTitle='کسٹم فرنیچر ریفرنس'/);
 assert.match(app,/اصل پارٹس، جوڑ اور کٹنگ سائز خود درج کریں/);
 assert.match(app,/renderDrawings\(w,h,d,projectType==='kitchen'\?doors:0,projectType==='kitchen'\?s:0,projectType(?:,shelfPositions)?\)/);
});


test('drawer box dimensions remain available to the calculation notes outside the kitchen-only block',()=>{
 const calculateStart=app.indexOf('function calculate(){');
 const calculateEnd=app.indexOf("document.querySelectorAll('.tab')",calculateStart);
 const source=app.slice(calculateStart,calculateEnd);
 assert.match(source,/let drawerBoxWidth=0,drawerBoxDepth=0,drawerBoxHeight=0;/);
 assert.match(source,/\[drawerBoxWidth,drawerBoxDepth,drawerBoxHeight\]=drawerBoxDims;/);
 assert.ok(source.indexOf('let drawerBoxWidth=0')<source.indexOf("if(projectType==='kitchen')"));
 assert.ok(source.indexOf('if(drawerBoxWidth>0&&drawers>0)')>source.indexOf("if(projectType==='kitchen')"));
});

test('bed top-view drawing labels its vertical dimension as depth while other views retain height',()=>{
 assert.match(app,/const frontVerticalDimension=projectType==='bed'\?d:h/);
 assert.match(app,/const frontVerticalLabel=projectType==='bed'\?'گہرائی':'اونچائی'/);
 assert.match(app,/frontVerticalDimension/);
 assert.match(app,/frontLabel\+' · '\+frontVerticalLabel/);
});

 
test('native Urdu OCR rejects oversized crops and invalid probability outputs before inference',()=>{
 assert.match(nativeOcr,/encoded\.length\(\)\s*>\s*2_800_000/);
 assert.match(nativeOcr,/bytes\.length\s*>\s*2\s*\*\s*1024\s*\*\s*1024/);
 assert.match(nativeOcr,/bounds\.inJustDecodeBounds\s*=\s*true/);
 assert.match(nativeOcr,/bounds\.outWidth\s*>\s*2048/);
 assert.match(nativeOcr,/bounds\.outHeight\s*>\s*2048/);
 assert.match(nativeOcr,/pixelCount\s*>\s*4_194_304L/);
 assert.match(nativeOcr,/!Float\.isFinite\(probability\)\s*\|\|\s*probability\s*<\s*0f\s*\|\|\s*probability\s*>\s*1f/);
});
test('on-device OCR extracts dimension numerals only and requires manual assignment and confirmation',()=>{
 assert.match(app,/async function readSketchText\(\)/);
 assert.match(app,/window\.WoodWorkTextRecognition\.detectText\(\{base64Image:originalData\}\)/);
 assert.match(app,/const originalResult=await window\.WoodWorkTextRecognition\.detectText/);
 assert.match(app,/const hasTextOcr=!!\(window\.WoodWorkTextRecognition&&typeof window\.WoodWorkTextRecognition\.detectText==='function'\)/);
 assert.match(app,/let numbers=\[\]/);
 assert.match(app,/if\(hasTextOcr\)\{/);
 assert.match(app,/if\(hasTextOcr\)try\{/);
 assert.match(app,/recognizeUrduDigitsFromSketch\(file\)/);
 assert.match(app,/numbers\.join\(' ، '\)/);
 assert.ok(html.includes('id="readSketchText"'));
 assert.ok(html.includes('id="sketchOcrText"'));
 assert.match(html,/ہر عدد کو خاکے سے ملا کر لمبائی، چوڑائی یا گہرائی خود درج اور تصدیق کریں/);
 const entry=readFileSync(new URL('../native-printer-entry.js',import.meta.url),'utf8');
 assert.match(entry,/import \{ CapacitorPluginMlKitTextRecognition \} from '@pantrist\/capacitor-plugin-ml-kit-text-recognition'/);
 assert.match(entry,/window\.WoodWorkTextRecognition = CapacitorPluginMlKitTextRecognition/);
});

test('product specification records number-only sketch reading, dimension-line cues and honest OCR limits',()=>{
 assert.match(spec,/reading Urdu words, labels, or sentences is not required/);
 assert.match(spec,/Target inputs include handwritten dimension numerals/);
 assert.match(spec,/Current implementation still relies on ML Kit Latin-script recognition/);
 assert.match(spec,/checks line endpoints for paired diagonal strokes that may resemble arrowheads/);
  assert.match(spec,/Reliable component-level association remains unimplemented/);
 assert.match(spec,/heuristic hints require validation on real workshop sketches/);
});

test('sketch OCR retries with an enlarged grayscale high-contrast image when available',()=>{
 assert.match(app,/async function makeEnhancedSketchOcrImage\(file\)/);
 assert.match(app,/context\.filter='grayscale\(1\) contrast\(1\.7\)'/);
 assert.match(app,/const enhancedResult=await window\.WoodWorkTextRecognition\.detectText\(\{base64Image:enhancedData\}\)/);
 assert.match(app,/if\(enhancedNumbers\.length>numbers\.length\)/);
});
test('sketch OCR presents extracted dimension numbers only and normalizes Urdu numerals',()=>{
 assert.match(app,/function extractSketchNumbers\(text\)/);
 assert.match(app,/replace\(\/\[۰-۹٠-٩\]\//);
 assert.match(app,/const hasTextOcr=!!\(window\.WoodWorkTextRecognition&&typeof window\.WoodWorkTextRecognition\.detectText==='function'\)/);
 assert.match(app,/let numbers=\[\]/);
 assert.match(app,/if\(hasTextOcr\)\{/);
 assert.match(app,/if\(hasTextOcr\)try\{/);
 assert.match(app,/recognizeUrduDigitsFromSketch\(file\)/);
 assert.match(app,/numbers\.join\(' ، '\)/);
 assert.match(html,/خاکے سے ملنے والے ہندسے/);
 assert.match(html,/لمبائی، چوڑائی یا گہرائی خود درج اور تصدیق کریں/);
});
test('Urdu, Arabic-Indic and Western dimension numerals normalize to plain numbers',()=>{
 const normalize=app.match(/function normalizeNumeralDigits\(value\)\{[\s\S]*?\n\}/)[0];
 const declaration=app.match(/function extractSketchNumbers\(text\)\{[\s\S]*?\n\}/)[0];
 const scope=runInNewContext('(()=>{'+normalize+';return {extract:'+declaration+'}})()');
 assert.deepEqual(Array.from(scope.extract('سائز ۱۲۳، ٤٥، 67.5 انچ')),['123','45','67.5']);
});
test('door cut-size helper applies only the selected hinge deduction',()=>{
 const declaration=app.match(/function calculateDoorPanelCutSize\([\s\S]*?\n\}/);
 assert.ok(declaration,'door size helper must exist');
 const calculateDoor=runInNewContext('('+declaration[0]+')');
 assert.deepEqual(JSON.parse(JSON.stringify(calculateDoor({hinge:'patti',overallWidth:60,doorCount:3,rawHeight:72}))),{width:56/3,height:69});
 assert.deepEqual(JSON.parse(JSON.stringify(calculateDoor({hinge:'3d',overallWidth:60,doorCount:3,rawHeight:72}))),{width:19.75,height:71.75});
 assert.deepEqual(JSON.parse(JSON.stringify(calculateDoor({hinge:'3d',overallWidth:60,doorCount:3,enteredPanelWidth:20,rawHeight:72}))),{width:19.75,height:71.75});
 assert.deepEqual(JSON.parse(JSON.stringify(calculateDoor({hinge:'2d',overallWidth:60,doorCount:3,rawHeight:72}))),{width:20,height:72});
 assert.equal(calculateDoor({hinge:'patti',overallWidth:4,doorCount:2,rawHeight:2}),null);
});
test('number-only sketch workflow and owner-provided dimension examples are documented without overstating OCR',()=>{
 for(const phrase of ['reading Urdu words, labels, or sentences is not required','Handwritten numeral accuracy is not yet proven','three 16 × 96-inch pieces','three 16 × 60-inch pieces','total 4-inch frame allowance','subtract 3 inches','subtract 1/4 inch']) assert.ok(spec.includes(phrase),phrase);
});


test('manual shelf positions are validated in inches from the cabinet bottom and support Urdu separators',()=>{
 const declaration=app.match(/function parseShelfPositions\(raw,count,height\)\{[\s\S]*?\n\}/);
 assert.ok(declaration,'shelf position parser must exist');
 const normalize=app.match(/function normalizeNumeralDigits\(value\)\{[\s\S]*?\n\}/)[0];
 const parse=runInNewContext('(()=>{'+normalize+';return '+declaration[0]+'})()');
 assert.deepEqual(Array.from(parse('8، 24، 16',3,30)),[8,16,24]);
 assert.deepEqual(Array.from(parse('',3,30)),[]);
 assert.equal(parse('8، 16',3,30),null);
 assert.equal(parse('8، 16، 30',3,30),null);
 assert.equal(parse('8، 8، 16',3,30),null);
});
test('kitchen shelf drawing uses owner-entered shelf heights when supplied and keeps equal spacing as fallback',()=>{
 assert.match(app,/shelfPositions\[i\]\/h/);
 assert.match(app,/270-frontH\*\(shelfPositions\[i\]\/h\)/);
 assert.match(html,/id="shelfPositions"/);
 assert.match(app,/parseShelfPositions\(\$\('shelfPositions'\)\.value,s,h\)/);
});


test('sketch OCR normalizes Western, Urdu and Arabic-Indic digits into usable dimensions',()=>{
 const normalize=app.match(/function normalizeNumeralDigits\(value\)\{[\s\S]*?\n\}/)[0];
 const extract=app.match(/function extractSketchNumbers\(text\)\{[\s\S]*?\n\}/)[0];
 const scope=runInNewContext('(()=>{'+normalize+';return {extract:'+extract+'}})()');
 assert.deepEqual(Array.from(scope.extract('123، ۱۲۳، ١٢٣، 16.5')),['123','123','123','16.5']);
});
test('manual shelf positions accept Urdu and Arabic-Indic numerals as well as Western digits',()=>{
 const normalize=app.match(/function normalizeNumeralDigits\(value\)\{[\s\S]*?\n\}/)[0];
 const declaration=app.match(/function parseShelfPositions\(raw,count,height\)\{[\s\S]*?\n\}/)[0];
 const scope=runInNewContext('(()=>{'+normalize+';return {parse:'+declaration+'}})()');
 assert.deepEqual(Array.from(scope.parse('۸، ١٦، 24',3,30)),[8,16,24]);
});


test('changing cabinet height or shelf count cancels an in-progress sketch marking session',()=>{
 assert.match(app,/const cancelSketchMarkOnDimensionChange=\(\)=>\{if\(sketchMarkState\.active\)resetSketchShelfMarks\(/);
 assert.match(app,/\$\('height'\)\.addEventListener\('input',cancelSketchMarkOnDimensionChange\)/);
 assert.match(app,/\$\('shelves'\)\.addEventListener\('input',cancelSketchMarkOnDimensionChange\)/);
});


test('sketch shelf marking uses pointer input and suppresses touch scrolling only while marking',()=>{
 assert.match(app,/addEventListener\('pointerdown',event=>\{if\(sketchMarkState\.active\)\{event\.preventDefault\(\);handleSketchShelfMark\(event\);\}\}\)/);
 assert.match(css,/\.sketch-preview\.marking\{cursor:crosshair;touch-action:none;/);
});


test('wood stock summary uses Lar and bundle quantities instead of generic sticks',()=>{
 assert.ok(app.includes("$('woodCount').textContent=formatWoodStockQuantity(wood)"));
 const start=app.indexOf('function formatWoodStockQuantity');
 const end=app.indexOf('async function exportCustomerBill',start);
 assert.ok(start>=0&&end>start,'wood stock quantity formatter must exist');
 const result=runInNewContext(app.slice(start,end)+String.fromCharCode(10)+
  '[formatWoodStockQuantity(1,"ur"),formatWoodStockQuantity(9,"ur"),formatWoodStockQuantity(10,"ur"),formatWoodStockQuantity(12,"ur"),formatWoodStockQuantity(12,"en")]',
  {settings:{woodLength:10},Number,Math});
 assert.deepEqual(Array.from(result),[
  '1 لر (10 فٹ)','9 لر (90 فٹ)','1 بنڈل (10 لر / 100 فٹ)',
  '1 بنڈل + 2 لر (120 فٹ)','1 bundle + 2 Lar (120 ft)'
 ]);
});


test('kitchen width must exceed both side panel thicknesses before top and bottom cuts',()=>{
 const start=app.indexOf("if(projectType==='kitchen'&&w<=2*panelThickness/25.4)");
 assert.ok(start>=0,'reject impossible kitchen top and bottom panel width');
 assert.ok(app.slice(start,start+260).includes('return}'),'stop calculation when width cannot fit between side panels');
 assert.ok(app.includes("Math.max(1,w-2*thick/25.4)"),'valid top and bottom cuts retain the confirmed between-side deduction');
});

test('sketch OCR uses each ML Kit text element box and safely falls back to the line box',()=>{
 assert.ok(app.includes('function extractSketchNumberCandidates(result)'));
 assert.ok(app.includes('element?.boundingBox||line?.boundingBox||block?.boundingBox'));
 assert.ok(app.includes('for(const target of lineValues)'));
 assert.ok(app.includes('joined!==target'));
 assert.ok(app.includes('function suggestSketchDimensionAssociations(candidates,lines,imageWidth,imageHeight)'));
 const normalizeStart=app.indexOf('function normalizeNumeralDigits');
 const normalizeEnd=app.indexOf('function extractSketchNumbers',normalizeStart);
 const candidateStart=app.indexOf('function extractSketchNumberCandidates');
 const candidateEnd=app.indexOf('function suggestSketchDimensionAssociations',candidateStart);
 const sandbox={};
 runInNewContext(app.slice(normalizeStart,candidateStart)+app.slice(candidateStart,candidateEnd)+';this.extract=extractSketchNumberCandidates;',sandbox);
 const detected=sandbox.extract({blocks:[{lines:[
  {text:'١٦',boundingBox:{left:1,top:1,right:90,bottom:20},elements:[{text:'١٦',boundingBox:{left:10,top:2,right:22,bottom:18}},{text:'18',boundingBox:{left:60,top:2,right:75,bottom:18}}]},
  {text:'٣٠',boundingBox:{left:4,top:40,right:20,bottom:60},elements:[]}
 ]}]});
 assert.equal(JSON.stringify(detected),JSON.stringify([
  {value:'16',box:{left:10,top:2,right:22,bottom:18}},
  {value:'18',box:{left:60,top:2,right:75,bottom:18}},
  {value:'30',box:{left:4,top:40,right:20,bottom:60}}
 ]));
 const splitDigits=sandbox.extract({blocks:[{lines:[{
  text:'۱۲۳',boundingBox:{left:8,top:80,right:44,bottom:100},
  elements:[{text:'۱',boundingBox:{left:8,top:80,right:18,bottom:100}},{text:'۲',boundingBox:{left:20,top:80,right:30,bottom:100}},{text:'۳',boundingBox:{left:32,top:80,right:44,bottom:100}}]
 }]}]});
 assert.equal(JSON.stringify(splitDigits),JSON.stringify([{value:'123',box:{left:8,top:80,right:44,bottom:100}}]));
});
test('sketch geometry only suggests nearby horizontal or vertical dimension meaning and never assigns it',()=>{
 assert.match(app,/افقی لکیر قریب: ممکنہ چوڑائی یا گہرائی/);
 assert.match(app,/عمودی لکیر قریب: ممکنہ اونچائی یا شیلف/);
 assert.match(app,/ہر پیمائش خود دیکھ کر منتخب کریں/);
 assert.match(app,/قریب پیمائشی لکیر نہیں ملی؛ خود منتخب کریں/);
});
test('sketch line geometry uses original photo and remains optional when detection fails',()=>{
 assert.match(app,/detectSketchLineGeometry\(file\)/);
 assert.match(app,/catch\(geometryError\).*Manual number assignment remains available/);
 assert.match(app,/suggestSketchDimensionAssociations\(positioned,detected\.lines\.map\(line=>/);
});

test('sketch geometry returns a consistent empty result when canvas pixel access is unavailable',()=>{
  assert.match(app,/if\(!context\)return \{lines:\[\],arrowheads:\[\],width:image\.naturalWidth,height:image\.naturalHeight\}/);
});
test('sketch geometry compares OCR boxes and detected lines in normalized image coordinates',()=>{
 assert.match(app,/const cx=\(\(box\.left\+box\.right\)\/2\)\/Math\.max\(1,imageWidth\),cy=\(\(box\.top\+box\.bottom\)\/2\)\/Math\.max\(1,imageHeight\)/);
 assert.match(app,/return \{lines:detectedLines,arrowheads,width:image\.naturalWidth,height:image\.naturalHeight\}/);
 assert.match(app,/suggestSketchDimensionAssociations\(positioned,detected\.lines\.map\(line=>/);
});

test('sketch geometry checks both ends of detected dimension lines for paired diagonal arrowhead strokes',()=>{
 assert.match(app,/const hasArrowArm=\(x,y,dx,dy\)=>/);
 assert.match(app,/const arrowheads=\[\]/);
 assert.match(app,/arms\)arrowheads\.push/);
 assert.match(app,/دونوں سروں پر ممکنہ تیر نما نشان ملے/);
 assert.match(app,/arrowheads:detected\.arrowheads\.filter/);
});
test('sketch dimension-line association uses the detected stroke span rather than the entire photo width',()=>{
 assert.match(app,/start:line\.crossStart\/width,end:line\.crossEnd\/width/);
 assert.match(app,/start:line\.crossStart\/height,end:line\.crossEnd\/height/);
 assert.match(app,/const within=horizontal\?cx>=line\.start&&cx<=line\.end:cy>=line\.start&&cy<=line\.end/);
});

test('kitchen side-panel width validation uses selected material thickness before calculation',()=>{
 const start=app.indexOf('function calculate(){');
 const end=app.indexOf('const thick=mat===',start);
 const head=app.slice(start,end);
 assert.match(head,/panelThickness=mat==='lasani'\?Number\(settings\.lasaniThickness\):Number\(settings\.uvThickness\)/);
 assert.match(head,/w<=2\*panelThickness\/25\.4/);
 assert.doesNotMatch(head,/w<=2\*thick\/25\.4/);
});

test('timber-only lower kitchen frame supports automatic equal bays and owner-entered unequal bay widths',()=>{
 assert.ok(html.includes('id="woodFrameOnly"'));
 assert.ok(html.includes('id="woodFrameSections"'));
 assert.ok(html.includes('id="woodFrameWidths"'));
 assert.match(app,/\$\('woodFrameWidthsWrap'\)\.classList\.toggle\('hidden',!isLower\|\|!\$\('woodFrameOnly'\)\.checked\)/);
 assert.match(app,/const woodFrameOnly=\$\('cabinetType'\)\.value==='lower'&&\$\('woodFrameOnly'\)\.checked/);
 assert.match(app,/parseWoodFrameBayWidths\(\$\('woodFrameWidths'\)\.value,woodFrameSections,w\)/);
 assert.match(app,/add\('لکڑی چوکھٹا — اوپر\/نیچے',w,2,2,'لکڑی'\)/);
 assert.match(app,/const timberFrameInches=.*2\*w\+/);
 assert.match(app,/چوکھٹے کا حصہ /);
 const normalize=app.match(/function normalizeNumeralDigits\(value\)\{[\s\S]*?\n\}/)[0];
 const parser=app.match(/function parseWoodFrameBayWidths\(raw,count,totalWidth\)\{[\s\S]*?\n\}/)[0];
 const parse=runInNewContext('(()=>{'+normalize+';return '+parser+'})()');
 assert.deepEqual(Array.from(parse('16، 18، 15',3,49)),[16,18,15]);
 assert.deepEqual(Array.from(parse('',3,48)),[16,16,16]);
 assert.equal(parse('16، 18، 14',3,49),null);
 assert.equal(parse('16، 18',3,49),null);
});


test('ironing stand is a separate project type with its own Urdu/English bill label and visual reference',()=>{
 assert.ok(html.includes('<option value="ironingStand">استری اسٹینڈ</option>'));
 assert.ok(app.includes("ironingStand:'استری اسٹینڈ — کسٹم کٹنگ کیلکولیٹر'"));
 assert.ok(app.includes("ironingStand:{ur:'استری اسٹینڈ',en:'Ironing Stand'}"));
 assert.ok(app.includes("projectType==='ironingStand'"));
 assert.ok(app.includes("const projectTypes=['kitchen','wardrobe','bed','door','ironingStand','custom']"));
});

test('ironing stand preview is not shown as a cabinet and warns against inferred construction sizes',()=>{
 assert.match(app,/if\(projectType==='ironingStand'\)side='<path/);
 assert.match(app,/projectType==='ironingStand'\?'<polygon points="65,95/);
 assert.ok(app.includes('فولڈنگ جوڑ، ٹانگوں کی لمبائی، لکڑی/پائپ'));
});


test('shared sheet plan reuses 18-inch wardrobe strips with the remaining 12-inch kitchen strip',()=>{
 const pack=app.match(/function packCutPartsOnSheets\(parts,sheetWidth=48,sheetLength=96\)\{[\s\S]*?\n\}/)[0];
 const shared=app.match(/function calculateSharedSheetPlan\(projects,sheetWidth=48,sheetLength=96\)\{[\s\S]*?\n\}/)[0];
 const run=runInNewContext('(()=>{'+pack+';'+shared+';return calculateSharedSheetPlan([{name:"Wardrobe",parts:[{name:"side A",size:"18 × 96",q:1,t:"16mm"},{name:"side B",size:"18 × 96",q:1,t:"16mm"}]},{name:"Kitchen",parts:[{name:"box",size:"12 × 96",q:1,t:"16mm"}]}])})()');
 assert.equal(run.totalSheets,1);
 assert.equal(run.materials[0].partCount,3);
 assert.equal(run.materials[0].sheetCount,1);
 assert.equal(run.unfit,false);
});

test('shared sheet plan fits three 16×60 pieces plus a rotated 30×48 remainder on one 48×96 sheet',()=>{
 const pack=app.match(/function packCutPartsOnSheets\(parts,sheetWidth=48,sheetLength=96\)\{[\s\S]*?\n\}/)[0];
 const shared=app.match(/function calculateSharedSheetPlan\(projects,sheetWidth=48,sheetLength=96\)\{[\s\S]*?\n\}/)[0];
 const plan=runInNewContext('(()=>{'+pack+';'+shared+';return calculateSharedSheetPlan([{name:"Wardrobe",parts:[{name:"side A",size:"16 × 60",q:3,t:"16mm"},{name:"remainder",size:"30 × 48",q:1,t:"16mm"}]}])})()');
 assert.equal(plan.totalSheets,1);
 assert.equal(plan.unfit,false);
 assert.equal(plan.materials[0].partCount,4);
 assert.deepEqual(Array.from(plan.materials[0].layout[0].rows,row=>row.length),[60,30]);
 assert.deepEqual(Array.from(plan.materials[0].layout[0].rows,row=>row.usedWidth),[48,48]);
});
 
test('shared sheet plan never mixes different material thicknesses',()=>{
 const pack=app.match(/function packCutPartsOnSheets\(parts,sheetWidth=48,sheetLength=96\)\{[\s\S]*?\n\}/)[0];
 const shared=app.match(/function calculateSharedSheetPlan\(projects,sheetWidth=48,sheetLength=96\)\{[\s\S]*?\n\}/)[0];
 const run=runInNewContext('(()=>{'+pack+';'+shared+';return calculateSharedSheetPlan([{name:"Lasani",parts:[{name:"A",size:"18 × 96",q:1,t:"16mm"}]},{name:"UV",parts:[{name:"B",size:"18 × 96",q:1,t:"17mm"}]}])})()');
 assert.equal(run.totalSheets,2);
 assert.deepEqual(Array.from(run.materials,m=>m.thickness),['16mm','17mm']);
});

test('door panel deductions follow selected hinge only and reject non-positive cuts',()=>{
 const declaration=app.match(/function calculateDoorPanelCutSize\(\{hinge,overallWidth,doorCount,enteredPanelWidth=0,rawHeight\}\)\{[\s\S]*?\n\}/)[0];
 const calc=runInNewContext('('+declaration+')');
 assert.deepEqual(JSON.parse(JSON.stringify(calc({hinge:'patti',overallWidth:60,doorCount:3,rawHeight:30}))),{width:18.666666666666668,height:27});
 assert.deepEqual(JSON.parse(JSON.stringify(calc({hinge:'3d',overallWidth:60,doorCount:3,rawHeight:30}))),{width:19.75,height:29.75});
 assert.deepEqual(JSON.parse(JSON.stringify(calc({hinge:'2d',overallWidth:60,doorCount:3,rawHeight:30}))),{width:20,height:30});
 assert.equal(calc({hinge:'patti',overallWidth:6,doorCount:3,enteredPanelWidth:1,rawHeight:2}),null);
});


test('shared sheet summary exposes row width usage and leftover width for workshop verification',()=>{
 const pack=app.match(/function packCutPartsOnSheets\(parts,sheetWidth=48,sheetLength=96\)\{[\s\S]*?\n\}/)[0];
 const shared=app.match(/function calculateSharedSheetPlan\(projects,sheetWidth=48,sheetLength=96\)\{[\s\S]*?\n\}/)[0];
 const plan=runInNewContext('(()=>{'+pack+';'+shared+';return calculateSharedSheetPlan([{name:"الماری",parts:[{name:"سائیڈ 1",size:"18 × 96",q:1,t:"16mm"},{name:"سائیڈ 2",size:"18 × 96",q:1,t:"16mm"}]},{name:"کچن",parts:[{name:"باکس",size:"12 × 96",q:1,t:"16mm"}]}])})()');
 assert.equal(plan.sheetWidth,48);
 assert.equal(plan.sheetLength,96);
 assert.equal(plan.materials[0].layout[0].rows[0].usedWidth,48);
 assert.equal(plan.materials[0].layout[0].rows[0].remainingWidth,0);
 assert.match(app,/row\.usedWidth\+'\/'\+plan\.sheetWidth/);
});



test('shared sheet project removal rejects invalid indexes and preserves the other projects',()=>{
 const declaration=app.match(/function removeSharedSheetProject\(index\)\{[\s\S]*?\n\}/)[0];
 const harness=runInNewContext('(()=>{let sharedSheetProjects=[{name:"Wardrobe"},{name:"Kitchen"},{name:"Bed"}];let saved=null,rendered=0,notices=0;const save=(key,value)=>{saved={key,value:[...value]}};const renderSharedSheetProjects=()=>rendered++;const toast=()=>notices++;'+declaration+';return {removeSharedSheetProject,getProjects:()=>sharedSheetProjects,getSaved:()=>saved,getRendered:()=>rendered,getNotices:()=>notices}})()');
 assert.equal(harness.removeSharedSheetProject(-1),false);
 assert.equal(harness.removeSharedSheetProject(3),false);
 assert.equal(harness.removeSharedSheetProject(1.5),false);
 assert.deepEqual(JSON.parse(JSON.stringify(harness.getProjects().map(p=>p.name))),['Wardrobe','Kitchen','Bed']);
 assert.equal(harness.getSaved(),null);
 assert.equal(harness.removeSharedSheetProject(1),true);
 assert.deepEqual(JSON.parse(JSON.stringify(harness.getProjects().map(p=>p.name))),['Wardrobe','Bed']);
 assert.equal(harness.getSaved().key,'ww_shared_sheet_projects');
 assert.deepEqual(JSON.parse(JSON.stringify(harness.getSaved().value.map(p=>p.name))),['Wardrobe','Bed']);
 assert.equal(harness.getRendered(),1);
 assert.equal(harness.getNotices(),1);
 assert.equal(harness.removeSharedSheetProject(1),true);
 assert.deepEqual(JSON.parse(JSON.stringify(harness.getProjects().map(p=>p.name))),['Wardrobe']);
 assert.equal(harness.getRendered(),2);
});
test('shared sheet projects expose a delegated per-project removal action in the rendered rows',()=>{
 assert.match(app,/data-shared-del=/);
 assert.match(app,/event\.target\.closest\('\[data-shared-del\]'\)/);
 assert.match(app,/removeSharedSheetProject\(Number\(button\.dataset\.sharedDel\)\)/);
});


function makeCustomerBillExportHarness({
 rowCount=1,contextAvailable=true,dataUrl='data:image/png;base64,AAAA',
 billNumber='TEST-001',customerName='Test Customer',workshopName='Test Workshop',
 workshopPhone='03000000000',confirmDraft=true,printer=null,popupAvailable=true,
 billLanguage='en',projectType='kitchen',rows=null
}={}){
 const values={billLanguage,projectType,billNumber,customerName};
 let canvasCreations=0,anchorClicks=0,dataUrlCalls=0,focusedField='';
 let canvas=null,printHtml='',writtenHtml='',popupOpened=false;
 const messages=[],textCalls=[],dataUrlTypes=[],downloads=[];
 const ctx={
  scale(...args){},fillRect(...args){},fillText(...args){textCalls.push(args);}
 };
 const document={
  fonts:{load:async()=>{}},
  createElement(tag){
   if(tag==='canvas'){
    canvasCreations++;
    canvas={width:0,height:0,getContext:()=>contextAvailable?ctx:null,toDataURL:(type,quality)=>{dataUrlCalls++;dataUrlTypes.push({type,quality});return dataUrl;}};
    return canvas;
   }
   if(tag==='a')return {download:'',href:'',click(){anchorClicks++;downloads.push({download:this.download,href:this.href});}};
   throw new Error('Unexpected element: '+tag);
  }
 };
 const window={
  confirm:()=>confirmDraft,
  open:()=>{popupOpened=true;if(!popupAvailable)return null;return {document:{write(html){writtenHtml=html;},close(){}}};}
 };
 if(printer)window.WoodWorkPrinter=printer;
 const env={
  $:id=>({value:values[id]??'',focus(){focusedField=id;}}),
  maxCustomerBillImagePixels:16_777_216,
  customerRows:rows||Array.from({length:rowCount},(_,i)=>({name:'Material '+i,size:'16 × 60 in',qty:1})),
  workshop:{workshopName,workshopPhone,showOwner:false,showPhone:true,showEmail:false,showAddress:false},
  workshopLogoData:'',document,window,toast:message=>messages.push(message),
  escapeHtml:value=>String(value),location:{href:'https://example.invalid/'},URL
 };
 const fnStart=app.indexOf('async function exportCustomerBill');
 const fnEnd=app.indexOf('// Build marker',fnStart);
 assert.ok(fnStart>=0&&fnEnd>fnStart,'customer bill export function must exist');
 const exportCustomerBill=runInNewContext('('+app.slice(fnStart,fnEnd).trim().replace(/;\\s*$/,'')+')',env);
 return {
  exportCustomerBill,messages,textCalls,dataUrlTypes,downloads,
  get canvasCreations(){return canvasCreations;},get anchorClicks(){return anchorClicks;},
  get dataUrlCalls(){return dataUrlCalls;},get canvas(){return canvas;},
  get focusedField(){return focusedField;},get printHtml(){return printHtml;},
  set printHtml(value){printHtml=value;},get writtenHtml(){return writtenHtml;},
  get popupOpened(){return popupOpened;}
 };
}

test('customer bill image export stops oversized bills before allocating a canvas',async()=>{
 const harness=makeCustomerBillExportHarness({rowCount:200});
 await harness.exportCustomerBill('png');
 assert.equal(harness.canvasCreations,0);
 assert.equal(harness.anchorClicks,0);
 assert.ok(harness.messages.some(message=>message.includes('safe canvas size')));
});

test('customer bill image export reports a missing 2D canvas context without downloading',async()=>{
 const harness=makeCustomerBillExportHarness({contextAvailable:false});
 await harness.exportCustomerBill('jpg');
 assert.equal(harness.canvasCreations,1);
 assert.equal(harness.dataUrlCalls,0);
 assert.equal(harness.anchorClicks,0);
 assert.ok(harness.messages.some(message=>message.includes('could not be prepared')));
});

test('customer bill image export rejects an empty canvas data URI before clicking download',async()=>{
 const harness=makeCustomerBillExportHarness({dataUrl:'data:,'});
 await harness.exportCustomerBill('png');
 assert.equal(harness.canvasCreations,1);
 assert.equal(harness.dataUrlCalls,1);
 assert.equal(harness.anchorClicks,0);
 assert.ok(harness.messages.some(message=>message.includes('Image export failed')));
});


test('customer bill PNG export uses PNG encoding and a matching filename',async()=>{
 const h=makeCustomerBillExportHarness();
 await h.exportCustomerBill('png');
 assert.equal(h.dataUrlTypes[0].type,'image/png');
 assert.equal(h.downloads[0].download,'wood-work-pro-customer-bill.png');
 assert.equal(h.anchorClicks,1);
});

test('customer bill JPG export uses JPEG encoding and the configured quality',async()=>{
 const h=makeCustomerBillExportHarness();
 await h.exportCustomerBill('jpg');
 assert.deepEqual(h.dataUrlTypes[0],{type:'image/jpeg',quality:0.94});
 assert.equal(h.downloads[0].download,'wood-work-pro-customer-bill.jpg');
 assert.equal(h.anchorClicks,1);
});

test('customer bill export refuses an empty materials list before creating output',async()=>{
 const h=makeCustomerBillExportHarness({rows:[]});
 await h.exportCustomerBill('png');
 assert.equal(h.canvasCreations,0);
 assert.equal(h.anchorClicks,0);
 assert.ok(h.messages.some(message=>message.includes('پہلے حساب کریں')));
});

test('customer bill export requires a bill number and focuses its field',async()=>{
 const h=makeCustomerBillExportHarness({billNumber:'  '});
 await h.exportCustomerBill('jpg');
 assert.equal(h.focusedField,'billNumber');
 assert.equal(h.canvasCreations,0);
 assert.equal(h.anchorClicks,0);
});

test('customer bill export honors cancellation of a missing-workshop draft',async()=>{
 const h=makeCustomerBillExportHarness({workshopName:'',confirmDraft:false});
 await h.exportCustomerBill('png');
 assert.equal(h.canvasCreations,0);
 assert.equal(h.anchorClicks,0);
});

test('customer bill draft image clearly labels missing workshop details',async()=>{
 const h=makeCustomerBillExportHarness({workshopName:'',confirmDraft:true});
 await h.exportCustomerBill('png');
 assert.ok(h.textCalls.some(call=>String(call[0]).includes('DRAFT BILL')));
 assert.equal(h.anchorClicks,1);
});

test('customer bill PDF uses the native print service without allocating an image canvas',async()=>{
 let captured='';
 const h=makeCustomerBillExportHarness({printer:{printHtml:async payload=>{captured=payload.html;}}});
 await h.exportCustomerBill('pdf');
 assert.ok(captured.includes('<th>Material</th>'));
 assert.ok(captured.includes('<th>Size / Measurement</th>'));
 assert.ok(captured.includes('<th>Quantity</th>'));
 assert.doesNotMatch(captured,/Unit Price|Rate|Grand Total|Amount Due/);
 assert.equal(h.canvasCreations,0);
 assert.equal(h.anchorClicks,0);
});

test('customer bill PDF reports native print service failure without falling through',async()=>{
 const h=makeCustomerBillExportHarness({printer:{printHtml:async()=>{throw new Error('printer unavailable');}}});
 await h.exportCustomerBill('pdf');
 assert.ok(h.messages.some(message=>message.includes('PDF print service unavailable')));
 assert.equal(h.canvasCreations,0);
 assert.equal(h.popupOpened,false);
});

test('customer bill PDF reports a blocked browser print popup',async()=>{
 const h=makeCustomerBillExportHarness({popupAvailable:false});
 await h.exportCustomerBill('pdf');
 assert.ok(h.messages.some(message=>message.includes('پاپ اپ کی اجازت دیں')));
 assert.equal(h.popupOpened,true);
 assert.equal(h.canvasCreations,0);
});

test('customer bill browser PDF fallback creates a printable measurement-only table',async()=>{
 const h=makeCustomerBillExportHarness();
 await h.exportCustomerBill('pdf');
 assert.match(h.writtenHtml,/<html lang="en" dir="ltr">/);
 assert.match(h.writtenHtml,/Material 0/);
 assert.match(h.writtenHtml,/16 × 60 in/);
 assert.match(h.writtenHtml,/Quantity/);
 assert.doesNotMatch(h.writtenHtml,/Unit Price|Rate|Grand Total|Amount Due/);
 assert.equal(h.canvasCreations,0);
});

test('customer bill image table draws material name, measurement and quantity',async()=>{
 const h=makeCustomerBillExportHarness({rows:[{name:'Side Panel',size:'18 × 96 in',qty:2}]});
 await h.exportCustomerBill('png');
 const drawn=h.textCalls.map(call=>String(call[0]));
 assert.ok(drawn.includes('Side Panel'));
 assert.ok(drawn.includes('18 × 96 in'));
 assert.ok(drawn.includes('2'));
});

test('customer bill image canvas dimensions are scaled consistently',async()=>{
 const h=makeCustomerBillExportHarness();
 await h.exportCustomerBill('png');
 assert.equal(h.canvas.width,2200);
 assert.equal(h.canvas.height,666);
});

test('customer bill Urdu PDF output declares RTL document direction',async()=>{
 let captured='';
 const h=makeCustomerBillExportHarness({billLanguage:'ur',printer:{printHtml:async payload=>{captured=payload.html;}}});
 await h.exportCustomerBill('pdf');
 assert.match(captured,/<html lang="ur" dir="rtl">/);
 assert.match(captured,/سامان/);
 assert.ok(captured.includes('سائز / پیمائش'));
 assert.match(captured,/تعداد/);
});


function makeBackupExportHarness(overrides={}) {
 const state={
  settings:{sheetWidth:48,rateLasani:1200},
  custom:[{name:'PVC',rate:30}],
  customParts:[{name:'Shelf',length:30,width:12,qty:2,thickness:16}],
  customPartsByType:{kitchen:[{name:'Shelf',length:30,width:12,qty:2,thickness:16}]},
  hardwareCatalog:[{name:'Runner',rate:250}],
  sharedSheetProjects:[{id:'k1',name:'Kitchen'}],
  workshop:{workshopName:'Test Workshop'},
  workshopLogoData:'data:image/png;base64,AAAA',
  ...overrides
 };
 let handler,blobOptions,blobText,downloadName,objectUrl,revokeUrl,clicked=false;
 const anchor={click(){clicked=true;}};
 const context={
  ...state,
  Blob:class {constructor(parts,options){blobText=parts.join('');blobOptions=options;}},
  URL:{createObjectURL(blob){objectUrl='blob:backup-test';return objectUrl;},revokeObjectURL(url){revokeUrl=url;}},
  document:{createElement(tag){assert.equal(tag,'a');return anchor;}},
  $(){return {addEventListener(event,fn){assert.equal(event,'click');handler=fn;}}},
 };
 const start=app.indexOf("$('backup').addEventListener");
 const end=app.indexOf("$('restore').addEventListener",start);
 assert.ok(start>=0&&end>start,'backup click handler must exist');
 runInNewContext(app.slice(start,end),context);
 handler();
 return {state,get blobOptions(){return blobOptions;},get blobText(){return blobText;},get downloadName(){return downloadName;},get objectUrl(){return objectUrl;},get revokeUrl(){return revokeUrl;},get clicked(){return clicked;},anchor};
}

test('backup export registers a click handler on the visible backup control',()=>{
 const i=app.indexOf("$('backup').addEventListener");
 assert.ok(i>=0);
 assert.match(app.slice(i,i+100),/addEventListener\('click'/);
});
test('backup export creates a JSON blob with the correct MIME type',()=>{
 const h=makeBackupExportHarness();
 assert.equal(h.blobOptions.type,'application/json');
});
test('backup export serializes valid parseable JSON',()=>{
 const h=makeBackupExportHarness();
 assert.doesNotThrow(()=>JSON.parse(h.blobText));
});
test('backup export includes every supported top-level data collection',()=>{
 const h=makeBackupExportHarness();
 const d=JSON.parse(h.blobText);
 for(const key of ['settings','custom','customParts','customPartsByType','hardwareCatalog','sharedSheetProjects','workshop','workshopLogo']) assert.ok(Object.hasOwn(d,key),key);
});
test('backup export preserves user sheet settings without changing units',()=>{
 const h=makeBackupExportHarness({settings:{sheetWidth:48,sheetHeight:96,depth:18}});
 assert.deepEqual(JSON.parse(h.blobText).settings,{sheetWidth:48,sheetHeight:96,depth:18});
});
test('backup export preserves custom material names and rates',()=>{
 const custom=[{name:'PVC Gola',rate:125},{name:'Edge Band',rate:4.5}];
 const h=makeBackupExportHarness({custom});
 assert.deepEqual(JSON.parse(h.blobText).custom,custom);
});
test('backup export preserves custom cut parts and their thickness values',()=>{
 const customParts=[{name:'Door',length:72,width:18,qty:2,thickness:16}];
 const h=makeBackupExportHarness({customParts});
 assert.deepEqual(JSON.parse(h.blobText).customParts,customParts);
});
test('backup export preserves project-specific custom parts',()=>{
 const customPartsByType={kitchen:[{name:'Side',length:30,width:12,qty:2,thickness:16}],wardrobe:[{name:'Shelf',length:36,width:18,qty:3,thickness:16}]};
 const h=makeBackupExportHarness({customPartsByType});
 assert.deepEqual(JSON.parse(h.blobText).customPartsByType,customPartsByType);
});
test('backup export preserves hardware catalogue and shared sheet projects',()=>{
 const hardwareCatalog=[{name:'Soft close runner',rate:450,projectQtyByType:{kitchen:2}}];
 const sharedSheetProjects=[{id:'p1',name:'Wardrobe',parts:[{length:18,width:96,qty:2,thickness:16}]}];
 const h=makeBackupExportHarness({hardwareCatalog,sharedSheetProjects});
 const d=JSON.parse(h.blobText);
 assert.deepEqual(d.hardwareCatalog,hardwareCatalog);
 assert.deepEqual(d.sharedSheetProjects,sharedSheetProjects);
});
test('backup export preserves workshop details and its logo data URL',()=>{
 const workshop={workshopName:'Al Noor Wood Works',workshopPhone:'03000000000'};
 const workshopLogo='data:image/webp;base64,BBBB';
 const h=makeBackupExportHarness({workshop,workshopLogoData:workshopLogo});
 const d=JSON.parse(h.blobText);
 assert.deepEqual(d.workshop,workshop);
 assert.equal(d.workshopLogo,workshopLogo);
});
test('backup export formats JSON for readable manual inspection',()=>{
 const h=makeBackupExportHarness();
 assert.ok(h.blobText.includes('\n  "settings"'));
});
test('backup export clicks the download anchor and revokes its temporary object URL',()=>{
 const h=makeBackupExportHarness();
 assert.equal(h.clicked,true);
 assert.equal(h.anchor.href,'blob:backup-test');
 assert.equal(h.revokeUrl,'blob:backup-test');
});


test('backup export assigns the expected JSON filename before downloading',()=>{
 const h=makeBackupExportHarness();
 assert.equal(h.anchor.download,'wood-work-pro-backup.json');
});
test('backup restore ignores an empty file selection without parsing or mutating state',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 const restore=app.slice(i,j);
 assert.match(restore,/const f=e\.target\.files\[0\];if\(!f\)return/);
 assert.ok(restore.indexOf('if(!f)return')<restore.indexOf('JSON.parse'));
});
test('backup restore parses file text as JSON inside the guarded error path',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 const restore=app.slice(i,j);
 assert.match(restore,/try\{\s*const d=JSON\.parse\(await f\.text\(\)\)/);
 assert.match(restore,/catch\{toast\(/);
});
test('backup restore rejects arrays and primitive JSON roots',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 assert.match(app.slice(i,j),/!d\|\|typeof d!=='object'\|\|Array\.isArray\(d\)/);
});
test('backup restore retains current custom materials when importing a legacy backup without them',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 assert.match(app.slice(i,j),/d\.custom===undefined\?custom:d\.custom/);
});
test('backup restore retains current hardware catalogue when importing a legacy backup without it',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 assert.match(app.slice(i,j),/d\.hardwareCatalog===undefined\?hardwareCatalog:d\.hardwareCatalog/);
});
test('backup restore retains existing workshop details when legacy backup omits workshop',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 assert.match(app.slice(i,j),/d\.workshop===undefined\?workshop:d\.workshop/);
});
test('backup restore validates the entire payload before changing in-memory application state',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 const restore=app.slice(i,j);
 const firstMutation=restore.indexOf('settings=nextSettings;');
 for(const validation of ['invalid settings','invalid custom materials','invalid project custom parts','invalid custom parts','invalid hardware','invalid shared sheet projects','invalid workshop','invalid logo']) {
  assert.ok(restore.indexOf(validation)>=0,validation+' validation exists');
  assert.ok(restore.indexOf(validation)<firstMutation,validation+' runs before mutation');
 }
});
test('backup restore removes a previous workshop logo when the backup contains an empty logo string',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 assert.match(app.slice(i,j),/if\(workshopLogoData\)localStorage\.setItem\('ww_workshop_logo',workshopLogoData\);else localStorage\.removeItem\('ww_workshop_logo'\)/);
});
test('backup restore reloads all visible settings and catalogues after successful persistence',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 const restore=app.slice(i,j);
 assert.match(restore,/loadSettings\(\);loadCustom\(\);loadCustomParts\(\);loadHardwareCatalog\(\);loadWorkshop\(\);renderSharedSheetProjects\(\);toast\('بیک اپ بحال ہوگیا'\)/);
});
test('backup restore reports success only after all storage writes and rerender operations',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 const restore=app.slice(i,j);
 assert.ok(restore.indexOf("save('ww_shared_sheet_projects',sharedSheetProjects)")<restore.indexOf("toast('بیک اپ بحال ہوگیا')"));
});
test('backup restore always clears the file input after handled success or failure',()=>{
 const i=app.indexOf("$('restore').addEventListener");
 const j=app.indexOf("loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();",i);
 assert.match(app.slice(i,j),/\}e\.target\.value='';\}\);/);
});


function makeReadStoredHarness(rawValue,{getError=null,validator=value=>true}={}) {
 const calls=[];
 const storage={getItem(key){calls.push(key);if(getError)throw getError;return rawValue;}};
 const start=app.indexOf('function readStored(key,fallback,validate)');
 const end=app.indexOf('\nlet settings=',start);
 assert.ok(start>=0&&end>start,'readStored implementation must exist');
 const fn=runInNewContext('('+app.slice(start,end).trim()+')',{localStorage:storage});
 return {read:(key,fallback,customValidator=validator)=>fn(key,fallback,customValidator),calls};
}
test('readStored returns the exact fallback when a storage key is absent',()=>{
 const fallback={safe:true};const h=makeReadStoredHarness(null);
 assert.equal(h.read('missing',fallback),fallback);
});
test('readStored parses and returns valid stored JSON objects',()=>{
 const value={rateLasani:6500,sheetWidth:48};const h=makeReadStoredHarness(JSON.stringify(value));
 assert.equal(JSON.stringify(h.read('settings',{},v=>v.sheetWidth===48)),JSON.stringify(value));
});
test('readStored returns fallback when parsed JSON fails validation',()=>{
 const fallback=[];const h=makeReadStoredHarness('{"wrong":true}',{validator:Array.isArray});
 assert.equal(h.read('custom',fallback,Array.isArray),fallback);
});
test('readStored returns fallback for malformed JSON without throwing',()=>{
 const fallback={};const h=makeReadStoredHarness('{broken');
 assert.equal(h.read('settings',fallback),fallback);
});
test('readStored returns fallback when localStorage getItem throws',()=>{
 const fallback=[];const h=makeReadStoredHarness(null,{getError:new Error('storage disabled')});
 assert.equal(h.read('custom',fallback),fallback);
});
test('readStored returns fallback when the supplied validator throws',()=>{
 const fallback={};const h=makeReadStoredHarness('{"ok":true}',{validator(){throw new Error('validator failure');}});
 assert.equal(h.read('settings',fallback),fallback);
});
test('readStored preserves valid zero values rather than treating them as missing',()=>{
 const h=makeReadStoredHarness('0');
 assert.equal(h.read('rate',-1,value=>value===0),0);
});
test('readStored preserves valid false boolean values',()=>{
 const h=makeReadStoredHarness('false');
 assert.equal(h.read('flag',true,value=>value===false),false);
});
test('readStored reads only the requested key and does not mutate storage',()=>{
 const h=makeReadStoredHarness('[]');
 h.read('ww_custom',[],Array.isArray);
 assert.deepEqual(h.calls,['ww_custom']);
});
test('readStored rejects JSON null when validator requires a record',()=>{
 const h=makeReadStoredHarness('null',{validator:value=>value!==null&&typeof value==='object'&&!Array.isArray(value)});
 const fallback={};assert.equal(h.read('workshop',fallback),fallback);
});


function evaluateAppValidator(name,extra={}) {
 const patterns={
  isValidSettings:/const isValidSettings=([^;]+);/,
  isValidCustomMaterial:/const isValidCustomMaterial=([^;]+);/,
  isValidCustomPart:/const isValidCustomPart=([^;]+);/,
  isValidCustomPartsByType:/const isValidCustomPartsByType=([^;]+);/,
  isValidHardwareItem:/const isValidHardwareItem=([^;]+);/,
  isValidSharedSheetProjects:/const isValidSharedSheetProjects=([^;]+);/
 };
 const match=app.match(patterns[name]);assert.ok(match,'validator source exists: '+name);
 const declarations=app.slice(0,app.indexOf(match[0]));
 const setup=declarations.match(/const defaults=\{[^;]+;[\s\S]*?const projectTypes=\[[^;]+;/);
 const sharedRecord='const isRecord=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);';
 const fn=runInNewContext('('+match[1]+')',{...extra,isRecord:extra.isRecord||((v)=>v!==null&&typeof v==='object'&&!Array.isArray(v)),defaults:extra.defaults||{},projectTypes:extra.projectTypes||['kitchen','wardrobe','bed','door','ironingStand','custom']});
 return fn;
}
test('settings validator ignores unknown future keys but checks known numeric settings',()=>{
 const validate=evaluateAppValidator('isValidSettings',{defaults:{rateLasani:1,sheetWidth:48,woodSize:'wood'}});
 assert.equal(validate({futureSetting:'v2',rateLasani:0}),true);
 assert.equal(validate({futureSetting:'v2',rateLasani:-1}),false);
});
test('settings validator rejects zero stock dimensions while allowing zero rates',()=>{
 const validate=evaluateAppValidator('isValidSettings',{defaults:{rateLasani:1,sheetWidth:48}});
 assert.equal(validate({rateLasani:0,sheetWidth:48}),true);
 assert.equal(validate({rateLasani:0,sheetWidth:0}),false);
});
test('custom material validator rejects blank names and negative rates',()=>{
 const validate=evaluateAppValidator('isValidCustomMaterial');
 assert.equal(validate({name:'   ',rate:0}),false);
 assert.equal(validate({name:'لامینیشن',rate:-0.01}),false);
 assert.equal(validate({name:'لامینیشن',rate:0}),true);
});
test('custom part validator accepts the 240-inch boundary and rejects larger panels',()=>{
 const validate=evaluateAppValidator('isValidCustomPart');
 assert.equal(validate({name:'سائیڈ',length:240,width:240,qty:1,thickness:16}),true);
 assert.equal(validate({name:'سائیڈ',length:240.01,width:20,qty:1,thickness:16}),false);
});
test('custom part validator requires positive safe integer quantities',()=>{
 const validate=evaluateAppValidator('isValidCustomPart');
 for(const qty of [0,-1,1.5,Number.MAX_SAFE_INTEGER+1])assert.equal(validate({name:'دروازہ',length:30,width:20,qty,thickness:16}),false);
 assert.equal(validate({name:'دروازہ',length:30,width:20,qty:2,thickness:16}),true);
});
test('custom part validator rejects unsupported thickness values',()=>{
 const validate=evaluateAppValidator('isValidCustomPart');
 for(const thickness of [3,6,18,'16mm',''])assert.equal(validate({name:'شیلف',length:30,width:20,qty:1,thickness}),false);
});
test('project custom-parts validator accepts each supported project type',()=>{
 const validate=evaluateAppValidator('isValidCustomPartsByType',{isValidCustomPart:evaluateAppValidator('isValidCustomPart')});
 const part={name:'شیلف',length:30,width:20,qty:1,thickness:16};
 for(const type of ['kitchen','wardrobe','bed','door','ironingStand','custom'])assert.equal(validate({[type]:[part]}),true,type);
});
test('project custom-parts validator rejects unknown project types and non-array entries',()=>{
 const validate=evaluateAppValidator('isValidCustomPartsByType');
 const part={name:'شیلف',length:30,width:20,qty:1,thickness:16};
 assert.equal(validate({unknown:[part]}),false);
 assert.equal(validate({kitchen:part}),false);
});
test('hardware validator accepts zero rate and rejects negative project quantities',()=>{
 const validate=evaluateAppValidator('isValidHardwareItem');
 const base={name:'ہینڈل',spec:'6 inch',unit:'عدد',rate:0,projectQty:0};
 assert.equal(validate(base),true);
 assert.equal(validate({...base,projectQty:-1}),false);
});
test('hardware validator rejects project quantity entries for unknown project types',()=>{
 const validate=evaluateAppValidator('isValidHardwareItem');
 const base={name:'رنر',spec:'soft close',unit:'جوڑا',rate:100,projectQty:1};
 assert.equal(validate({...base,projectQtyByType:{kitchen:2}}),true);
 assert.equal(validate({...base,projectQtyByType:{unknown:2}}),false);
});


test('shared sheet validator accepts all documented material thickness labels',()=>{
 const validate=evaluateAppValidator('isValidSharedSheetProjects');
 const labels=['16mm','17mm','4mm','5mm','4mm پریس','5mm پریس','لکڑی','حوالہ'];
 for(const t of labels)assert.equal(validate([{name:'Project',parts:[{name:'Panel',size:'16 × 96',t,q:1}]}]),true,t);
});
test('shared sheet validator rejects unrecognized material labels',()=>{
 const validate=evaluateAppValidator('isValidSharedSheetProjects');
 assert.equal(validate([{name:'Project',parts:[{name:'Panel',size:'16 × 96',t:'18mm',q:1}]}]),false);
});
test('shared sheet validator accepts decimal dimensions and whitespace around multiplication sign',()=>{
 const validate=evaluateAppValidator('isValidSharedSheetProjects');
 assert.equal(validate([{name:'Project',parts:[{name:'Panel',size:' 16.5 ×  95.25 ',t:'16mm',q:2}]}]),true);
});
test('shared sheet validator rejects malformed or non-positive panel dimensions',()=>{
 const validate=evaluateAppValidator('isValidSharedSheetProjects');
 for(const size of ['16x96','0 × 96','16 × 0','-1 × 96','16 × 96 × 2',''])assert.equal(validate([{name:'Project',parts:[{name:'Panel',size,t:'16mm',q:1}]}]),false,size);
});
test('shared sheet validator requires positive safe integer quantities',()=>{
 const validate=evaluateAppValidator('isValidSharedSheetProjects');
 for(const q of [0,-1,1.5,Number.MAX_SAFE_INTEGER+1])assert.equal(validate([{name:'Project',parts:[{name:'Panel',size:'16 × 96',t:'16mm',q}]}]),false,String(q));
 assert.equal(validate([{name:'Project',parts:[{name:'Panel',size:'16 × 96',t:'16mm',q:3}]}]),true);
});
test('shared sheet validator rejects blank project and panel names',()=>{
 const validate=evaluateAppValidator('isValidSharedSheetProjects');
 assert.equal(validate([{name:' ',parts:[]}]),false);
 assert.equal(validate([{name:'Project',parts:[{name:' ',size:'16 × 96',t:'16mm',q:1}]}]),false);
});
test('shared sheet validator rejects missing part arrays and non-record entries',()=>{
 const validate=evaluateAppValidator('isValidSharedSheetProjects');
 assert.equal(validate([{name:'Project'}]),false);
 assert.equal(validate([{name:'Project',parts:[null]}]),false);
 assert.equal(validate([null]),false);
});
test('shared sheet validator accepts an empty project list',()=>{
 const validate=evaluateAppValidator('isValidSharedSheetProjects');
 assert.equal(validate([]),true);
});
test('custom part validator rejects non-record values and missing names',()=>{
 const validate=evaluateAppValidator('isValidCustomPart');
 for(const part of [null,[],{},'panel'])assert.equal(validate(part),false);
});
test('custom material validator accepts trimmed non-empty labels with numeric zero rate',()=>{
 const validate=evaluateAppValidator('isValidCustomMaterial');
 assert.equal(validate({name:'  PVC gola  ',rate:'0'}),true);
});


test('sheet packer parses multiplication signs with optional surrounding whitespace',()=>{
 const pack=app.match(/function packCutPartsOnSheets\\(parts,sheetWidth=48,sheetLength=96\\)\\{[\\s\\S]*?\\n\\}/)[0];
 const run=runInNewContext('(()=>{'+pack+';return packCutPartsOnSheets([{size:"16×96",q:1},{size:" 16.5  ×  96 ",q:1}])})()');
 assert.equal(run.unfit,0);assert.equal(run.sheetCount,2);
});
test('sheet packer rejects zero and negative dimensions instead of allocating sheets',()=>{
 const pack=app.match(/function packCutPartsOnSheets\\(parts,sheetWidth=48,sheetLength=96\\)\\{[\\s\\S]*?\\n\\}/)[0];
 const run=runInNewContext('(()=>{'+pack+';return packCutPartsOnSheets([{size:"0 × 96",q:1},{size:"-2 × 48",q:1}])})()');
 assert.equal(run.unfit,2);assert.equal(run.sheetCount,0);
});
test('sheet packer reports pieces larger than the sheet as unfit',()=>{
 const pack=app.match(/function packCutPartsOnSheets\\(parts,sheetWidth=48,sheetLength=96\\)\\{[\\s\\S]*?\\n\\}/)[0];
 const run=runInNewContext('(()=>{'+pack+';return packCutPartsOnSheets([{size:"49 × 97",q:1}])})()');
 assert.equal(run.unfit,1);assert.equal(run.sheetCount,0);
});
test('sheet packer expands each valid quantity into separately placed pieces',()=>{
 const pack=app.match(/function packCutPartsOnSheets\\(parts,sheetWidth=48,sheetLength=96\\)\\{[\\s\\S]*?\\n\\}/)[0];
 const run=runInNewContext('(()=>{'+pack+';return packCutPartsOnSheets([{size:"48 × 96",q:3}])})()');
 assert.equal(run.unfit,0);assert.equal(run.sheetCount,3);
});
test('sheet packer rejects fractional and unsafe quantities',()=>{
 const pack=app.match(/function packCutPartsOnSheets\\(parts,sheetWidth=48,sheetLength=96\\)\\{[\\s\\S]*?\\n\\}/)[0];
 for(const q of [0,1.5,Number.MAX_SAFE_INTEGER+1]){
  const run=runInNewContext('(()=>{'+pack+';return packCutPartsOnSheets([{size:"16 × 96",q:'+q+'}])})()');
  assert.equal(run.unfit,1);assert.equal(run.sheetCount,0);
 }
});
test('shared sheet planner keeps different board thicknesses in separate sheet groups',()=>{
 const pack=app.match(/function packCutPartsOnSheets\\(parts,sheetWidth=48,sheetLength=96\\)\\{[\\s\\S]*?\\n\\}/)[0];
 const shared=app.match(/function calculateSharedSheetPlan\\(projects,sheetWidth=48,sheetLength=96\\)\\{[\\s\\S]*?\\n\\}/)[0];
 const plan=runInNewContext('(()=>{'+pack+';'+shared+';return calculateSharedSheetPlan([{name:"A",parts:[{name:"P",size:"18 × 96",q:1,t:"16mm"}]},{name:"B",parts:[{name:"P",size:"18 × 96",q:1,t:"17mm"}]}])})()');
 assert.deepEqual(Array.from(plan.materials,x=>x.thickness),['16mm','17mm']);assert.equal(plan.totalSheets,2);
});
test('shared sheet planner reports unfit parts without claiming a valid sheet count',()=>{
 const pack=app.match(/function packCutPartsOnSheets\\(parts,sheetWidth=48,sheetLength=96\\)\\{[\\s\\S]*?\\n\\}/)[0];
 const shared=app.match(/function calculateSharedSheetPlan\\(projects,sheetWidth=48,sheetLength=96\\)\\{[\\s\\S]*?\\n\\}/)[0];
 const plan=runInNewContext('(()=>{'+pack+';'+shared+';return calculateSharedSheetPlan([{name:"Oversize",parts:[{name:"P",size:"50 × 100",q:1,t:"16mm"}]}])})()');
 assert.equal(plan.unfit,true);assert.equal(plan.materials[0].sheetCount,null);
});
test('shared sheet planner excludes non-board reference materials from sheet estimates',()=>{
 const pack=app.match(/function packCutPartsOnSheets\\(parts,sheetWidth=48,sheetLength=96\\)\\{[\\s\\S]*?\\n\\}/)[0];
 const shared=app.match(/function calculateSharedSheetPlan\\(projects,sheetWidth=48,sheetLength=96\\)\\{[\\s\\S]*?\\n\\}/)[0];
 const plan=runInNewContext('(()=>{'+pack+';'+shared+';return calculateSharedSheetPlan([{name:"A",parts:[{name:"Timber",size:"16 × 96",q:2,t:"لکڑی"},{name:"Panel",size:"16 × 96",q:1,t:"16mm"}]}])})()');
 assert.equal(plan.materials.length,1);assert.equal(plan.materials[0].partCount,1);
});
