const $=id=>document.getElementById(id);
const maxCustomerBillImagePixels=16_777_216;
const defaults={rateLasani:6500,rateUv:8500,ratePress:2800,rateGola:1200,rateWood:700,rateHinge6:900,rateHinge7:1100,rateHingeOther:180,rateRunner:1200,sheetWidth:48,sheetLength:96,lasaniThickness:16,uvThickness:17,pressThickness:4,woodSize:'1 × 2.5 انچ',woodLength:10,golaLength:8};
const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const isValidSettings=value=>isRecord(value)&&Object.entries(value).every(([key,v])=>!(key in defaults)||(key==='woodSize'?typeof v==='string':Number.isFinite(Number(v))&&(key.startsWith('rate')?Number(v)>=0:Number(v)>0)));
const isValidCustomMaterial=item=>isRecord(item)&&typeof item.name==='string'&&!!item.name.trim()&&Number.isFinite(Number(item.rate))&&Number(item.rate)>=0;
const isValidCustomPart=part=>isRecord(part)&&typeof part.name==='string'&&!!part.name.trim()&&[part.length,part.width].every(value=>Number.isFinite(Number(value))&&Number(value)>0&&Number(value)<=240)&&Number.isSafeInteger(Number(part.qty))&&Number(part.qty)>=1&&['16','17','4','5'].includes(String(part.thickness));
const projectTypes=['kitchen','wardrobe','bed','door','ironingStand','custom'];
const isValidCustomPartsByType=value=>isRecord(value)&&Object.entries(value).every(([type,parts])=>projectTypes.includes(type)&&Array.isArray(parts)&&parts.every(isValidCustomPart));
function readStored(key,fallback,validate){
 try{
  const raw=localStorage.getItem(key);
  if(raw===null)return fallback;
  const value=JSON.parse(raw);
  return validate(value)?value:fallback;
 }catch{return fallback;}
}
let settings={...defaults,...readStored('ww_settings',{},isValidSettings)};
let custom=readStored('ww_custom',[],value=>Array.isArray(value)&&value.every(isValidCustomMaterial));
const isValidHardwareItem=item=>isRecord(item)&&typeof item.name==='string'&&!!item.name.trim()&&typeof (item.spec||'')==='string'&&typeof (item.unit||'')==='string'&&Number.isFinite(Number(item.rate))&&Number(item.rate)>=0&&Number.isFinite(Number(item.projectQty??0))&&Number(item.projectQty??0)>=0&&(item.projectQtyByType===undefined||(isRecord(item.projectQtyByType)&&Object.entries(item.projectQtyByType).every(([type,q])=>['kitchen','wardrobe','bed','door','ironingStand','custom'].includes(type)&&Number.isFinite(Number(q))&&Number(q)>=0)));
let hardwareCatalog=readStored('ww_hardware_catalog',[],value=>Array.isArray(value)&&value.every(isValidHardwareItem));
let customerRows=[];
let lastCalculatedParts=[];
const isValidSharedSheetProjects=value=>Array.isArray(value)&&value.every(item=>isRecord(item)&&typeof item.name==='string'&&!!item.name.trim()&&Array.isArray(item.parts)&&item.parts.every(p=>isRecord(p)&&typeof p.name==='string'&&!!p.name.trim()&&typeof p.size==='string'&&!!p.size.trim()&&/^\s*\d+(?:\.\d+)?\s*×\s*\d+(?:\.\d+)?\s*$/.test(p.size)&&p.size.split('×').length===2&&p.size.split('×').every(d=>Number(d.trim())>0)&&typeof p.t==='string'&&(['16mm','17mm','4mm','5mm','4mm پریس','5mm پریس','لکڑی','حوالہ'].includes(p.t))&&Number.isSafeInteger(Number(p.q))&&Number(p.q)>0));
let sharedSheetProjects=readStored('ww_shared_sheet_projects',[],isValidSharedSheetProjects);
let sketchSelected=false;
let sketchObjectUrl=null;
let sketchMarkState={active:false,step:'idle',top:null,bottom:null,shelves:[]};
let customParts=readStored('ww_custom_parts',[],value=>Array.isArray(value)&&value.every(isValidCustomPart));
let customPartsByType=readStored('ww_custom_parts_by_type',{},isValidCustomPartsByType);
let activeProjectType=$('projectType')?.value||'kitchen';
const migrateLegacyParts=!Object.keys(customPartsByType).length&&customParts.length>0;
if(migrateLegacyParts)customPartsByType[activeProjectType]=customParts;
else customParts=Array.isArray(customPartsByType[activeProjectType])?customPartsByType[activeProjectType]:[];
let workshop=readStored('ww_workshop',{},isRecord);
let workshopLogoData=localStorage.getItem('ww_workshop_logo')||'';
if(!isValidWorkshopLogo(workshopLogoData)){workshopLogoData='';localStorage.removeItem('ww_workshop_logo');}

const save=(key,val)=>localStorage.setItem(key,JSON.stringify(val));
if(migrateLegacyParts)save('ww_custom_parts_by_type',customPartsByType);
const money=n=>'Rs. '+Math.round(n).toLocaleString('en-PK');
function recalculateIfVisible(){if($('results')&&!$('results').classList.contains('hidden'))calculate();}
function toast(s){const t=$('toast');t.textContent=s;t.style.display='block';setTimeout(()=>t.style.display='none',2400)}
function loadSettings(){Object.keys(settings).forEach(k=>{if($(k))$(k).value=settings[k]});}
function loadWorkshop(){
 ['workshopName','ownerName','workshopPhone','workshopEmail','workshopAddress','taxRegistration'].forEach(k=>{if($(k))$(k).value=workshop[k]||''});
 ['showOwner','showPhone','showEmail','showAddress'].forEach(k=>{if($(k))$(k).checked=workshop[k]!==false;});
}
function saveWorkshop(){
 workshop={workshopName:$('workshopName').value.trim(),ownerName:$('ownerName').value.trim(),workshopPhone:$('workshopPhone').value.trim(),workshopEmail:$('workshopEmail').value.trim(),workshopAddress:$('workshopAddress').value.trim(),taxRegistration:$('taxRegistration').value.trim(),showOwner:$('showOwner').checked,showPhone:$('showPhone').checked,showEmail:$('showEmail').checked,showAddress:$('showAddress').checked};
 localStorage.setItem('ww_workshop',JSON.stringify(workshop));
 toast('ورکشاپ کی معلومات محفوظ ہوگئیں');
}
function readWorkshopLogo(file){
 if(!file)return;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)){toast('لوگو صرف PNG، JPG یا WebP تصویر میں منتخب کریں');$('workshopLogo').value='';return;}
 if(file.size>1200000){toast('لوگو کی تصویر 1.2MB سے کم رکھیں');$('workshopLogo').value='';return}
 const reader=new FileReader();
 reader.onload=()=>{workshopLogoData=String(reader.result);localStorage.setItem('ww_workshop_logo',workshopLogoData);toast('لوگو محفوظ ہوگیا')};
 reader.onerror=()=>toast('لوگو محفوظ نہیں ہوسکا');
 reader.readAsDataURL(file);
}

function saveSettings(){
 const candidate={...settings};
 for(const k of Object.keys(defaults)){if($(k))candidate[k]=$(k).type==='number'?Number($(k).value):$(k).value;}
 const numericKeys=Object.keys(defaults).filter(k=>k!=='woodSize');
 for(const k of numericKeys){
  const v=candidate[k];
  const isRate=k.startsWith('rate');
  if(!Number.isFinite(v)||(isRate?v<0:v<=0)){toast(isRate?'ریٹ صفر یا اس سے زیادہ ہونا چاہیے':'شیٹ، موٹائی اور اسٹاک کی مقدار صفر سے زیادہ درست درج کریں');return;}
 }
 settings=candidate;save('ww_settings',settings);toast('سیٹنگز محفوظ ہوگئیں');recalculateIfVisible();
}
function loadCustom(){ $('customList').innerHTML=custom.length?custom.map((x,i)=>'<div class="custom-item"><span>'+escapeHtml(x.name)+' — '+money(x.rate)+'</span><button data-del="'+i+'">حذف</button></div>').join():'<p class="hint">ابھی کوئی اضافی میٹریل نہیں۔</p>'; }
function saveHardwareCatalog(){localStorage.setItem('ww_hardware_catalog',JSON.stringify(hardwareCatalog));}
function hardwareProjectQty(item,type=activeProjectType){return item&&item.projectQtyByType&&typeof item.projectQtyByType==='object'?Number(item.projectQtyByType[type]||0):Number(item?.projectQty||0);}
const migrateHardwareProjectQuantities=hardwareCatalog.some(item=>!item.projectQtyByType);
if(migrateHardwareProjectQuantities){hardwareCatalog=hardwareCatalog.map(item=>({...item,projectQtyByType:item.projectQtyByType||{[activeProjectType]:Number(item.projectQty||0)}}));saveHardwareCatalog();}
function loadCustomParts(){const host=$('customPartsList');host.innerHTML=customParts.length?customParts.map((p,i)=>'<div class="custom-item"><span>'+escapeHtml(p.name)+' — '+escapeHtml(p.length)+' × '+escapeHtml(p.width)+' in × '+escapeHtml(p.qty)+' ('+escapeHtml(p.thickness)+'mm)</span><button type="button" data-part-del="'+i+'">حذف</button></div>').join(''):'<p class="hint">ابھی کوئی اضافی پارٹ شامل نہیں۔</p>';}
function saveProjectCustomParts(){customPartsByType[activeProjectType]=customParts;save('ww_custom_parts_by_type',customPartsByType);save('ww_custom_parts',customParts);}
function switchProjectCustomParts(){const next=$('projectType').value;if(next===activeProjectType)return;saveProjectCustomParts();activeProjectType=next;customParts=Array.isArray(customPartsByType[next])?customPartsByType[next]:[];loadCustomParts();loadHardwareCatalog();recalculateIfVisible();}
function clearCustomParts(){if(!customParts.length){toast('کسٹم پارٹس کی فہرست پہلے ہی خالی ہے');return;}if(!window.confirm('کیا آپ اس پروجیکٹ کی تمام کسٹم کٹنگ آئٹمز حذف کرنا چاہتے ہیں؟'))return;customParts=[];saveProjectCustomParts();loadCustomParts();recalculateIfVisible();toast('تمام کسٹم پارٹس حذف ہوگئے');}
function addBulkCustomParts(){
 const raw=$('bulkPartsInput').value.trim();
 if(!raw){toast('پہلے کٹنگ پارٹس کی فہرست درج کریں');return;}
 const lines=raw.split(/\r?\n/).map((line,index)=>({line:line.trim(),number:index+1})).filter(x=>x.line);
 const parsed=[],errors=[];
 for(const entry of lines){
  const fields=entry.line.split(/[,،]/).map(value=>value.trim());
  if(fields.length!==5){errors.push(entry.number);continue;}
  const [name,lengthText,widthText,qtyText,thicknessText]=fields;
  const length=Number(lengthText),width=Number(widthText),qty=Number(qtyText),thickness=thicknessText.replace(/mm/ig,'').trim();
  if(!name||![length,width,qty].every(Number.isFinite)||length<=0||width<=0||length>240||width>240||!Number.isSafeInteger(qty)||qty<1||!['16','17','4','5'].includes(thickness)){errors.push(entry.number);continue;}
  parsed.push({name,length,width,qty,thickness});
 }
 if(errors.length){toast('ان لائن نمبروں کی معلومات درست کریں: '+errors.join(', '));return;}
 customParts.push(...parsed);saveProjectCustomParts();loadCustomParts();$('bulkPartsInput').value='';recalculateIfVisible();toast(parsed.length+' پارٹس کامیابی سے شامل ہوگئے');
}
function addCustomPart(){const name=$('partName').value.trim(),length=Number($('partLength').value),width=Number($('partWidth').value),qty=Number($('partQty').value),thickness=$('partThickness').value;if(!name||![length,width,qty].every(Number.isFinite)||length<=0||width<=0||!Number.isSafeInteger(qty)||qty<1||length>240||width>240||!['16','17','4','5'].includes(thickness)){toast('پارٹ کا نام، درست سائز اور مکمل مثبت تعداد درج کریں');return;}customParts.push({name,length,width,qty,thickness});saveProjectCustomParts();loadCustomParts();$('partName').value='';$('partLength').value='';$('partWidth').value='';$('partQty').value='1';toast('اضافی پارٹ شامل ہوگیا');recalculateIfVisible();}
function loadHardwareCatalog(){
 const host=$('hardwareCatalog');
 if(!hardwareCatalog.length){host.innerHTML='<p class="hint">ابھی ہارڈویئر فہرست خالی ہے۔ اوپر سے اپنا سامان شامل کریں۔</p>';return;}
 host.innerHTML='<div class="table-wrap"><table><thead><tr><th>سامان</th><th>تفصیل / سائز</th><th>کیٹیگری</th><th>یونٹ</th><th>ریٹ</th><th>پروجیکٹ مقدار</th><th></th></tr></thead><tbody>'+hardwareCatalog.map((x,i)=>'<tr><td><input aria-label="سامان کا نام" value="'+escapeHtml(x.name)+'" data-hw-field="name" data-hw-idx="'+i+'" style="width:130px"></td><td><input aria-label="تفصیل یا سائز" value="'+escapeHtml(x.spec||'')+'" data-hw-field="spec" data-hw-idx="'+i+'" style="width:120px"></td><td><input aria-label="کیٹیگری" list="savedHwCategories" value="'+escapeHtml(x.category||'دیگر')+'" data-hw-field="category" data-hw-idx="'+i+'" style="width:120px"></td><td><input aria-label="یونٹ" value="'+escapeHtml(x.unit)+'" data-hw-field="unit" data-hw-idx="'+i+'" style="width:75px"></td><td><input aria-label="ریٹ" type="number" min="0" step="0.01" value="'+Number(x.rate||0)+'" data-hw-field="rate" data-hw-idx="'+i+'" style="width:90px"></td><td><input aria-label="مقدار" type="number" min="0" step="0.01" value="'+hardwareProjectQty(x)+'" data-hw-qty="'+i+'" style="width:82px"></td><td><button type="button" data-hw-del="'+i+'">حذف</button></td></tr>').join('')+'</tbody></table></div><datalist id="savedHwCategories"><option value="ہنج"></option><option value="رنر"></option><option value="ہینڈل"></option><option value="لاک"></option><option value="پیچ / کیل"></option><option value="لفٹر"></option><option value="بریکٹ / فٹنگ"></option><option value="گولا / پروفائل"></option><option value="دیگر"></option></datalist>';
}
function addHardware(){
 const name=$('hwName').value.trim(),category=$('hwCategory').value.trim()||'دیگر',unit=$('hwUnit').value.trim()||'عدد',rate=Number($('hwRate').value);
 if(!name||!Number.isFinite(rate)||rate<0){toast('سامان کا نام اور درست ریٹ درج کریں');return;}
 hardwareCatalog.push({id:'hw-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),name,spec:$('hwSpec').value.trim(),category,unit,rate,projectQty:0,projectQtyByType:{[activeProjectType]:0}});
 saveHardwareCatalog();loadHardwareCatalog();$('hwName').value='';$('hwSpec').value='';$('hwRate').value='0';toast('ہارڈویئر محفوظ ہوگیا');recalculateIfVisible();
}
function isValidWorkshopLogo(value){return typeof value==='string'&&(value===''||(value.length<=1700000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)));}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function saveRates(){const keys=['rateLasani','rateUv','ratePress','rateGola','rateWood','rateHinge6','rateHinge7','rateHingeOther','rateRunner'];const candidate={...settings};for(const k of keys){const value=Number($(k).value);if(!Number.isFinite(value)||value<0){toast('تمام ریٹس صفر یا مثبت درست عدد میں درج کریں');return;}candidate[k]=value;}settings=candidate;save('ww_settings',settings);toast('ریٹس محفوظ ہوگئے');recalculateIfVisible();}
function addCustom(){let name=$('customName').value.trim(),rate=Number($('customRate').value);if(!name||rate<0||!Number.isFinite(rate)){toast('نام اور درست ریٹ درج کریں');return}custom.push({name,rate});save('ww_custom',custom);$('customName').value='';$('customRate').value='';loadCustom();toast('میٹریل شامل ہوگیا')}
function renderDrawings(w,h,d,doors,shelves,projectType='kitchen',shelfPositions=[]){
 const frontW=320,frontH=230,doorCount=Math.max(1,Math.min(doors||1,12)),shelfCount=Math.max(0,Math.min(shelves,10));
 const frame='<rect x="100" y="40" width="320" height="230" fill="#eef3ef" stroke="#183b32" stroke-width="4"/>';
 const wardrobe='<line x1="206" y1="40" x2="206" y2="270" stroke="#6b8176" stroke-width="3"/><line x1="314" y1="40" x2="314" y2="270" stroke="#6b8176" stroke-width="3"/><line x1="108" y1="105" x2="198" y2="105" stroke="#9aab9f" stroke-width="3"/><line x1="214" y1="105" x2="306" y2="105" stroke="#9aab9f" stroke-width="3"/><line x1="322" y1="105" x2="412" y2="105" stroke="#9aab9f" stroke-width="3"/><line x1="214" y1="125" x2="306" y2="125" stroke="#183b32" stroke-width="3"/>';
 const bed='<rect x="100" y="40" width="320" height="230" fill="#eef3ef" stroke="#183b32" stroke-width="4"/><rect x="100" y="40" width="320" height="38" fill="#c7d8cc" stroke="#183b32" stroke-width="3"/><rect x="118" y="90" width="284" height="160" rx="5" fill="#f8faf8" stroke="#9aab9f" stroke-width="2"/><line x1="118" y1="170" x2="402" y2="170" stroke="#9aab9f" stroke-dasharray="5 4" stroke-width="2"/>';
 const door='<rect x="150" y="28" width="220" height="254" fill="#eef3ef" stroke="#183b32" stroke-width="5"/><rect x="170" y="48" width="180" height="98" fill="#dce8df" stroke="#6b8176" stroke-width="2"/><rect x="170" y="160" width="180" height="102" fill="#dce8df" stroke="#6b8176" stroke-width="2"/><circle cx="330" cy="158" r="5" fill="#183b32"/>';
 const ironingStand='<path d="M130 65 L390 65 L350 95 L170 95 Z" fill="#dce8df" stroke="#183b32" stroke-width="4"/><path d="M165 95 L235 265 M355 95 L285 265 M235 265 L285 265" fill="none" stroke="#6b8176" stroke-width="5"/><path d="M205 175 L315 175" stroke="#9aab9f" stroke-width="3"/><text x="260" y="42" text-anchor="middle" font-size="14" fill="#183b32">استری اسٹینڈ — بصری خاکہ</text>';
 const custom='<rect x="100" y="40" width="320" height="230" fill="#eef3ef" stroke="#183b32" stroke-width="4"/><text x="260" y="160" text-anchor="middle" font-size="18" fill="#6b8176">کسٹم پارٹس</text>';
 let front=frame,frontTitle='2D فرنٹ ویو',sideTitle='سائیڈ ویو',frontLabel='فرنٹ';
 if(projectType==='wardrobe'){front=frame+wardrobe;frontTitle='الماری — فرنٹ ریفرنس';frontLabel='الماری کے خانے';}
 else if(projectType==='bed'){front=bed;frontTitle='بیڈ — اوپر سے ریفرنس';frontLabel='چوڑائی × گہرائی';}
 else if(projectType==='door'){front=door;frontTitle='دروازہ — فرنٹ ریفرنس';frontLabel='دروازے کا پٹ';}
 else if(projectType==='ironingStand'){front=ironingStand;frontTitle='استری اسٹینڈ — بصری ریفرنس';frontLabel='اسٹینڈ کی چوڑائی';sideTitle='اسٹینڈ کی سائیڈ';}
 else if(projectType==='custom'){front=custom;frontTitle='کسٹم فرنیچر ریفرنس';frontLabel='کسٹم شکل';}
 else {const doorLines=Array.from({length:doorCount-1},(_,i)=>{const x=100+frontW*(i+1)/doorCount;return '<line x1="'+x+'" y1="40" x2="'+x+'" y2="270" stroke="#6b8176" stroke-width="2"/>';}).join('');const shelfLines=Array.from({length:shelfCount},(_,i)=>{const y=Array.isArray(shelfPositions)&&shelfPositions.length===shelfCount?270-frontH*(shelfPositions[i]/h):40+frontH*(i+1)/(shelfCount+1);return '<line x1="100" y1="'+y+'" x2="420" y2="'+y+'" stroke="#9aab9f" stroke-width="2" stroke-dasharray="5 3"/>';}).join('');front+=doorLines+shelfLines;}
 let side='<rect x="75" y="40" width="125" height="230" fill="#eef3ef" stroke="#183b32" stroke-width="4"/><text x="137" y="300" text-anchor="middle" font-size="14" fill="#183b32">'+sideTitle+'</text>';
 if(projectType==='ironingStand')side='<path d="M70 80 L230 80 L205 105 L95 105 Z" fill="#dce8df" stroke="#183b32" stroke-width="4"/><path d="M95 105 L145 280 M205 105 L155 280 M145 280 L155 280" fill="none" stroke="#6b8176" stroke-width="5"/><text x="150" y="315" text-anchor="middle" font-size="13" fill="#183b32">اسٹینڈ سائیڈ ریفرنس</text>';
 const frontVerticalDimension=projectType==='bed'?d:h;
 const frontVerticalLabel=projectType==='bed'?'گہرائی':'اونچائی';
 const preview3d=projectType==='ironingStand'?'<polygon points="65,95 230,95 295,55 130,55" fill="#dce8df" stroke="#183b32" stroke-width="3"/><path d="M85 96 L145 255 M210 96 L155 255 M145 255 L155 255 M115 165 L185 165" fill="none" stroke="#6b8176" stroke-width="6" stroke-linecap="round"/><text x="180" y="285" text-anchor="middle" font-size="12" fill="#183b32">استری اسٹینڈ — بصری خاکہ</text>':'<polygon points="80,70 145,35 285,35 220,70" fill="#dce8df" stroke="#183b32" stroke-width="3"/><polygon points="220,70 285,35 285,225 220,265" fill="#b8cbbf" stroke="#183b32" stroke-width="3"/><rect x="80" y="70" width="140" height="195" fill="#edf3ee" stroke="#183b32" stroke-width="3"/>';
 const previewNote=projectType==='ironingStand'?'یہ صرف عام بصری خاکہ ہے؛ فولڈنگ جوڑ، ٹانگوں کی لمبائی، لکڑی/پائپ اور تمام کٹنگ سائز خود درج اور تصدیق کریں۔':'یہ صرف بصری حوالہ ہے؛ اصل پارٹس، جوڑ اور کٹنگ سائز خود درج کریں۔';
 $('drawingPreview').innerHTML='<div class="drawing-grid"><div class="drawing-card"><h4>'+frontTitle+'</h4><svg viewBox="0 0 560 340" role="img" aria-label="2D furniture reference view">'+front+'<text x="260" y="22" text-anchor="middle" font-size="15" fill="#183b32">'+w+' in</text><text x="72" y="160" text-anchor="middle" font-size="15" fill="#183b32">'+frontVerticalDimension+' in</text><text x="260" y="300" text-anchor="middle" font-size="14" fill="#183b32">'+frontLabel+' · '+frontVerticalLabel+'</text></svg></div><div class="drawing-card"><h4>'+sideTitle+'</h4><svg viewBox="0 0 300 340" role="img" aria-label="2D cabinet side elevation">'+side+'<text x="137" y="16" text-anchor="middle" font-size="14" fill="#183b32">'+d+' in</text><text x="50" y="160" text-anchor="middle" font-size="14" fill="#183b32">'+h+' in</text></svg></div><div class="drawing-card"><h4>3D بصری پری ویو</h4><svg viewBox="0 0 360 300" role="img" aria-label="Visual 3D furniture reference">'+preview3d+'<text x="150" y="285" text-anchor="middle" font-size="13" fill="#183b32">'+w+' × '+h+' × '+d+' in</text></svg><p class="hint">'+previewNote+'</p></div></div>';
}
function resetSketchShelfMarks(message='خاکے کے نشان صاف ہوگئے'){
 sketchMarkState={active:false,step:'idle',top:null,bottom:null,shelves:[]};
 $('sketchPreview').classList.remove('marking');
 $('sketchMarkStatus').textContent=message;
}
function startSketchShelfMarks(){
 if(!sketchSelected||!$('sketchPreview').src){toast('پہلے خاکے کی تصویر منتخب کریں');return;}
 if($('projectType').value!=='kitchen'){toast('خاکے سے شیلف نشان کرنے کا طریقہ فی الحال کچن کیبنٹ کے لیے ہے');return;}
 const count=Number($('shelves').value),height=Number($('height').value);
 if(!Number.isSafeInteger(count)||count<1||count>10||!Number.isFinite(height)||height<=0){toast('پہلے 1 سے 10 شیلف کی تعداد اور باڈی کی اونچائی درج کریں');return;}
 sketchMarkState={active:true,step:'top',top:null,bottom:null,shelves:[],count,height};
 $('sketchPreview').classList.add('marking');
 $('sketchMarkStatus').textContent='مرحلہ 1/2: تصویر میں کیبنٹ/باڈی کا اوپر والا کنارہ منتخب کریں۔';
}
function handleSketchShelfMark(event){
 if(!sketchMarkState.active)return;
 const image=$('sketchPreview'),rect=image.getBoundingClientRect();
 const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
 if(sketchMarkState.step==='top'){
  sketchMarkState.top=y;sketchMarkState.step='bottom';
  $('sketchMarkStatus').textContent='مرحلہ 2/2: اب باڈی کا نیچے والا کنارہ منتخب کریں۔';return;
 }
 if(sketchMarkState.step==='bottom'){
  if(y<=sketchMarkState.top+0.02){toast('نیچے والا کنارہ اوپر والے کنارے سے نیچے منتخب کریں');return;}
  sketchMarkState.bottom=y;sketchMarkState.step='shelves';
  $('sketchMarkStatus').textContent='اب تصویر میں ہر شیلف کی افقی لائن منتخب کریں ('+sketchMarkState.count+' باقی)۔';return;
 }
 if(sketchMarkState.step==='shelves'){
  const {top,bottom,height,count,shelves}=sketchMarkState;
  if(y<=top||y>=bottom){toast('شیلف کی لائن باڈی کے اوپر اور نیچے والے کناروں کے درمیان منتخب کریں');return;}
  const inches=(bottom-y)/(bottom-top)*height;
  if(shelves.some(v=>Math.abs(v-inches)<0.25)){toast('یہ شیلف پہلے منتخب ہو چکی ہے');return;}
  shelves.push(inches);
  if(shelves.length<count){
   $('sketchMarkStatus').textContent='شیلف '+shelves.length+'/'+count+' منتخب؛ مزید '+(count-shelves.length)+' لائنیں منتخب کریں۔';return;
  }
  const values=shelves.slice().sort((a,b)=>a-b).map(v=>Number(v.toFixed(1)));
  $('shelfPositions').value=values.join(', ');
  resetSketchShelfMarks('خاکے سے منتخب شیلف جگہیں نیچے درج ہوگئیں: '+values.join('، ')+' انچ۔ حساب سے پہلے تصدیق کریں۔');
  toast('شیلف کی جگہیں سائز کے خانے میں درج ہوگئیں');
 }
}
function previewSketch(file){const img=$('sketchPreview'),remove=$('removeSketch');if(!file){resetSketchShelfMarks('خاکہ ہٹا دیا گیا؛ شیلف کے نشان بھی صاف ہوگئے۔');if($('sketchOcrText'))$('sketchOcrText').value='';if($('sketchNumberAssignments')){$('sketchNumberAssignments').classList.add('hidden');$('sketchNumberAssignments').dataset.numbers='[]';}sketchSelected=false;if(sketchObjectUrl){URL.revokeObjectURL(sketchObjectUrl);sketchObjectUrl=null;}img.removeAttribute('src');img.classList.add('hidden');remove.classList.add('hidden');$('dimensionsConfirmed').checked=false;return;}if(!file.type.startsWith('image/')){toast('صرف تصویر منتخب کریں');$('sketchImage').value='';return;}if(file.size>8*1024*1024){toast('خاکہ کی تصویر 8MB سے کم رکھیں');$('sketchImage').value='';return;}const nextUrl=URL.createObjectURL(file);if(sketchObjectUrl)URL.revokeObjectURL(sketchObjectUrl);sketchObjectUrl=nextUrl;img.src=sketchObjectUrl;img.classList.remove('hidden');remove.classList.remove('hidden');sketchSelected=true;if($('sketchNumberAssignments')){$('sketchNumberAssignments').classList.add('hidden');$('sketchNumberAssignments').dataset.numbers='[]';} $('dimensionsConfirmed').checked=false;toast('خاکہ نظر آگیا؛ پیمائش خود درج کرکے تصدیق کریں');}
function normalizeNumeralDigits(value){
 return String(value??'').replace(/[۰-۹٠-٩]/g,ch=>String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(ch)%10)).replace(/٫/g,'.').replace(/٬/g,',');
}
function extractSketchNumbers(text){
 const normalized=normalizeNumeralDigits(text);
 return [...normalized.matchAll(/(?<![\w])\d+(?:\.\d+)?(?![\w])/g)].map(match=>match[0]);
}

function extractSketchNumberCandidates(result){
 const candidates=[];
 const blocks=Array.isArray(result?.blocks)?result.blocks:[];
 const append=(value,box)=>{
  if(Number.isFinite(Number(value)))candidates.push({value,box:box||null});
 };
 const unionBoxes=items=>{
  const boxes=items.map(item=>item?.boundingBox).filter(box=>box&&[box.left,box.top,box.right,box.bottom].every(Number.isFinite));
  if(!boxes.length)return null;
  return {left:Math.min(...boxes.map(box=>box.left)),top:Math.min(...boxes.map(box=>box.top)),right:Math.max(...boxes.map(box=>box.right)),bottom:Math.max(...boxes.map(box=>box.bottom))};
 };
 for(const block of blocks){
  for(const line of Array.isArray(block?.lines)?block.lines:[]){
   const lineValues=extractSketchNumbers(line?.text||'');
   const elements=Array.isArray(line?.elements)?line.elements:[];
   const elementValues=elements.flatMap(element=>extractSketchNumbers(element?.text||'').map(value=>({value,element})));
   // ML Kit may split a multi-number line into single-digit elements. Reassemble
   // each line token independently so "123 48" remains two measurements.
   let cursor=0;const grouped=[];
   for(const target of lineValues){
    let joined='',members=[];
    while(cursor<elementValues.length&&joined.length<target.length){
     const item=elementValues[cursor++];
     joined+=item.value;members.push(item.element);
    }
    if(joined!==target){grouped.length=0;break;}
    grouped.push({value:target,box:unionBoxes(members)});
   }
   if(lineValues.length&&grouped.length===lineValues.length&&cursor===elementValues.length){
    grouped.forEach(item=>append(item.value,item.box||line?.boundingBox||block?.boundingBox));
    continue;
   }
   if(elementValues.length){
    elementValues.forEach(item=>append(item.value,item.element?.boundingBox||line?.boundingBox||block?.boundingBox));
   }else{
    lineValues.forEach(value=>append(value,line?.boundingBox||block?.boundingBox));
   }
  }
 }
 return candidates;
}
function suggestSketchDimensionAssociations(candidates,lines,imageWidth,imageHeight){
 return candidates.map(candidate=>{
  const box=candidate.box;
  const modelScore=Number.isFinite(candidate.confidence)?Math.round(candidate.confidence*100):null;
  const scoreHint=modelScore===null?'':'؛ ماڈل اسکور '+modelScore+'٪ (حتمی درستگی نہیں)';
  if(!box||![box.left,box.top,box.right,box.bottom].every(Number.isFinite))return {value:candidate.value,hint:'پیمائشی لکیر واضح نہیں؛ خود منتخب کریں'+scoreHint,modelScore};
  const cx=((box.left+box.right)/2)/Math.max(1,imageWidth),cy=((box.top+box.bottom)/2)/Math.max(1,imageHeight);
  const nearby=lines.map(line=>{
   const horizontal=line.orientation==='horizontal';
   const within=horizontal?cx>=line.start&&cx<=line.end:cy>=line.start&&cy<=line.end;
   const distance=horizontal?Math.abs(cy-line.position):Math.abs(cx-line.position);
   return {...line,distance,within};
  }).filter(line=>line.within&&line.distance<=0.14).sort((a,b)=>a.distance-b.distance);
  if(!nearby.length)return {value:candidate.value,hint:'قریب پیمائشی لکیر نہیں ملی؛ خود منتخب کریں'+scoreHint,modelScore};
  const line=nearby[0];
  const arrowCount=(Array.isArray(line.arrowheads)?line.arrowheads:[]).length;
  const arrowHint=arrowCount>=2?'؛ دونوں سروں پر ممکنہ تیر نما نشان ملے':'';
  return {value:candidate.value,hint:(line.orientation==='horizontal'?'افقی لکیر قریب: ممکنہ چوڑائی یا گہرائی':'عمودی لکیر قریب: ممکنہ اونچائی یا شیلف')+arrowHint+scoreHint,modelScore};
 });
}
async function detectSketchLineGeometry(file){
 const source=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('تصویر نہیں پڑھی جا سکی'));reader.readAsDataURL(file);});
 const image=await new Promise((resolve,reject)=>{const item=new Image();item.onload=()=>resolve(item);item.onerror=()=>reject(new Error('تصویر نہیں کھل سکی'));item.src=source;});
 const scale=Math.min(1,1200/Math.max(image.naturalWidth,image.naturalHeight));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
 const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)return {lines:[],arrowheads:[],width:image.naturalWidth,height:image.naturalHeight};
 context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.filter='grayscale(1) contrast(1.5)';context.drawImage(image,0,0,canvas.width,canvas.height);
 const {data,width,height}=context.getImageData(0,0,canvas.width,canvas.height);
 const dark=(x,y)=>{const i=(y*width+x)*4;return (data[i]*.299+data[i+1]*.587+data[i+2]*.114)<145;};
 const segments=(limit,span,isHorizontal)=>{
  const found=[];let start=-1,last=-1;
  const saveBand=()=>{
   const bandSize=last-start+1;let crossStart=-1,crossEnd=-1;
   for(let q=0;q<span;q++){let count=0;for(let p=start;p<=last;p++)if(isHorizontal?dark(q,p):dark(p,q))count++;if(count>=bandSize*.25){if(crossStart<0)crossStart=q;crossEnd=q;}}
   if(crossEnd-crossStart+1>span*.14)found.push({position:(start+last)/2,crossStart,crossEnd});
  };
  for(let p=0;p<limit;p++){
   let count=0;for(let q=0;q<span;q++)if(isHorizontal?dark(q,p):dark(p,q))count++;
   if(count>=span*.16){if(start<0)start=p;last=p;}
   else if(start>=0&&p-last>3){saveBand();start=-1;last=-1;}
  }
  if(start>=0)saveBand();
  return found;
 };
 const horizontal=segments(height,width,true).map(line=>({orientation:'horizontal',position:line.position/height,start:line.crossStart/width,end:line.crossEnd/width}));
 const vertical=segments(width,height,false).map(line=>({orientation:'vertical',position:line.position/width,start:line.crossStart/height,end:line.crossEnd/height}));
 const detectedLines=[...horizontal,...vertical].slice(0,60);
 // Paired diagonal strokes at line endpoints are only a visual cue, not proof of an arrowhead.
 const hasArrowArm=(x,y,dx,dy)=>{
  for(let step=3;step<=14;step+=2){
   let hits=0;
   for(let offset=-2;offset<=2;offset++){
    const px=Math.round(x+dx*step+offset),py=Math.round(y+dy*step+offset);
    if(px>=0&&py>=0&&px<width&&py<height&&dark(px,py))hits++;
   }
   if(hits>=2)return true;
  }
  return false;
 };
 const arrowheads=[];
 for(const line of detectedLines){
  const isHorizontal=line.orientation==='horizontal';
  for(const side of ['start','end']){
   const along=side==='start'?1:-1;
   const x=Math.round((isHorizontal?(side==='start'?line.start:line.end):line.position)*width);
   const y=Math.round((isHorizontal?line.position:(side==='start'?line.start:line.end))*height);
   const arms=isHorizontal?(hasArrowArm(x,y,along,-1)&&hasArrowArm(x,y,along,1)):(hasArrowArm(x,y,-1,along)&&hasArrowArm(x,y,1,along));
   if(arms)arrowheads.push({orientation:line.orientation,side,x:x/width,y:y/height,line});
  }
 }
 return {lines:detectedLines,arrowheads,width:image.naturalWidth,height:image.naturalHeight};
}

function renderSketchNumberAssignments(numbers,geometryHints=[],candidateDetails=[]){
 const panel=$('sketchNumberAssignments'),shelfList=$('sketchShelfCandidates');
 if(!panel||!shelfList)return;
 const unique=numbers.map(value=>String(value));
 if(!unique.length){panel.classList.add('hidden');shelfList.innerHTML='';return;}
 const confidenceLabel=index=>{const confidence=Number(candidateDetails[index]?.confidence);return Number.isFinite(confidence)&&confidence>=0&&confidence<=1?' — ماڈل confidence '+Math.round(confidence*100)+'%':'';};
 const options='<option value="">منتخب کریں</option>'+unique.map((value,index)=>'<option value="'+index+'">'+value+' انچ'+confidenceLabel(index)+'</option>').join('');
 for(const id of ['sketchAssignWidth','sketchAssignHeight','sketchAssignDepth'])$(id).innerHTML=options;
 shelfList.innerHTML=unique.map((value,index)=>'<label class="confirm-row"><input type="checkbox" data-sketch-shelf="'+index+'"> شیلف '+value+' انچ پر'+confidenceLabel(index)+'</label>').join('');
 let hintPanel=$('sketchGeometryHints');if(!hintPanel){hintPanel=document.createElement('div');hintPanel.id='sketchGeometryHints';hintPanel.className='hint';shelfList.insertAdjacentElement('afterend',hintPanel);}const geometryText=geometryHints.length?geometryHints.map(item=>'ہندسہ '+item.value+': '+item.hint).join(' | '):'لکیروں کی سمت سے اندازہ دستیاب نہیں؛ ہر پیمائش خود دیکھ کر منتخب کریں۔';const hasConfidence=unique.some((value,index)=>confidenceLabel(index));hintPanel.textContent=geometryText+(hasConfidence?' ماڈل confidence صرف اندازہ ہے، درستگی کی ضمانت نہیں؛ اصل خاکے سے ہر عدد ملائیں۔':'');
 panel.dataset.numbers=JSON.stringify(unique);panel.classList.remove('hidden');
}
function applySketchNumberAssignments(){
 const panel=$('sketchNumberAssignments');
 let numbers=[];try{numbers=JSON.parse(panel.dataset.numbers||'[]');}catch(error){numbers=[];}
 if(!numbers.length){toast('پہلے خاکے کے ہندسے پڑھیں');return;}
 const assignments=[['sketchAssignWidth','width','چوڑائی'],['sketchAssignHeight','height','اونچائی'],['sketchAssignDepth','depth','گہرائی']];
 const selectedAssignments=assignments.map(([selectId,inputId,label])=>({inputId,label,selected:$(selectId).value}));
 const missing=selectedAssignments.find(item=>item.selected==='');
 if(missing){toast(missing.label+' کے لیے خاکے کا ہندسہ منتخب کریں');return;}
 const mappedValues=selectedAssignments.map(item=>({inputId:item.inputId,value:numbers[Number(item.selected)]}));
 if(mappedValues.some(item=>item.value===undefined)){toast('منتخب عدد درست نہیں؛ دوبارہ خاکے کے ہندسے منتخب کریں');return;}
 for(const item of mappedValues)$(item.inputId).value=item.value;
 const shelfValues=[...$('sketchShelfCandidates').querySelectorAll('[data-sketch-shelf]:checked')].map(input=>numbers[Number(input.dataset.sketchShelf)]);
 if(shelfValues.length){$('shelves').value=shelfValues.length;$('shelfPositions').value=shelfValues.join('، ');}
 $('dimensionsConfirmed').checked=false;
 toast('منتخب پیمائشیں درج ہوگئیں؛ خاکے سے ملا کر تصدیق کا خانہ ضرور منتخب کریں');
}
async function makeEnhancedSketchOcrImage(file){
 const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('تصویر نہیں پڑھی جا سکی'));reader.readAsDataURL(file);});
 const image=await new Promise((resolve,reject)=>{const item=new Image();item.onload=()=>resolve(item);item.onerror=()=>reject(new Error('تصویر نہیں کھل سکی'));item.src=dataUrl;});
 const scale=Math.max(1,Math.min(1.8,2800/Math.max(image.naturalWidth,image.naturalHeight)));
 const canvas=document.createElement('canvas');canvas.width=Math.round(image.naturalWidth*scale);canvas.height=Math.round(image.naturalHeight*scale);
 const context=canvas.getContext('2d');if(!context)throw new Error('تصویر بہتر نہیں بن سکی');
 context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
 context.filter='grayscale(1) contrast(1.7)';context.drawImage(image,0,0,canvas.width,canvas.height);
 return canvas.toDataURL('image/jpeg',0.92).split(',')[1];
}
function groupSketchProjectionSegments(projection,threshold,maxGap){
 const spans=[];let start=-1,last=-1;
 for(let index=0;index<projection.length;index++){
  if(projection[index]>=threshold){if(start<0)start=index;last=index;}
  else if(start>=0&&index-last>maxGap){spans.push({start,end:last});start=-1;last=-1;}
 }
 if(start>=0)spans.push({start,end:last});
 return spans;
}
function groupSketchDigitPredictions(digits,bandHeight){
 const ordered=(Array.isArray(digits)?digits:[]).filter(item=>{
  const box=item&&item.box;
  const digit=Number(item&&item.digit),confidence=Number(item&&item.confidence);
  return Number.isInteger(digit)&&digit>=0&&digit<=9&&Number.isFinite(confidence)&&confidence>=0&&confidence<=1&&box&&
   ['left','top','right','bottom'].every(key=>Number.isFinite(box[key]))&&box.right>box.left&&box.bottom>box.top;
 }).map(item=>({...item,digit:String(item.digit)})).sort((a,b)=>a.box.left-b.box.left);
 if(!ordered.length)return [];
 const candidates=[];let group=[ordered[0]];
 const saveGroup=()=>{
  const confidence=Math.min(...group.map(item=>item.confidence));
  if(confidence>=0.70){
   candidates.push({value:group.map(item=>item.digit).join(''),confidence,box:{left:Math.min(...group.map(item=>item.box.left)),top:Math.min(...group.map(item=>item.box.top)),right:Math.max(...group.map(item=>item.box.right)),bottom:Math.max(...group.map(item=>item.box.bottom))}});
  }
 };
 const gapLimit=Math.max(0,Number(bandHeight)||0)*.62;
 for(let i=1;i<ordered.length;i++){
  const gap=ordered[i].box.left-group[group.length-1].box.right;
  if(gap>gapLimit){saveGroup();group=[ordered[i]];}else group.push(ordered[i]);
 }
 saveGroup();
 return candidates;
}
async function recognizeUrduDigitsFromSketch(file){
 const plugin=window.WoodWorkUrduDigitRecognition;
 if(!plugin||typeof plugin.classifyDigit!=='function')return {candidates:[],width:0,height:0,unavailable:true};
 const status=typeof plugin.getModelStatus==='function'?await plugin.getModelStatus():{ready:true};
 if(!status.ready)return {candidates:[],width:0,height:0,unavailable:true};
 const source=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('تصویر نہیں پڑھی جا سکی'));reader.readAsDataURL(file);});
 const image=await new Promise((resolve,reject)=>{const item=new Image();item.onload=()=>resolve(item);item.onerror=()=>reject(new Error('تصویر نہیں کھل سکی'));item.src=source;});
 const scale=Math.min(1,1600/Math.max(image.naturalWidth,image.naturalHeight));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
 const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)return {candidates:[],width:canvas.width,height:canvas.height};
 context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.filter='grayscale(1) contrast(1.7)';context.drawImage(image,0,0,canvas.width,canvas.height);
 const {data,width,height}=context.getImageData(0,0,canvas.width,canvas.height);
 const rowInk=new Uint32Array(height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4;const gray=data[i]*.299+data[i+1]*.587+data[i+2]*.114;if(gray<175)rowInk[y]++;}
 const mask=new Uint8Array(width*height),rowProjection=new Uint32Array(height);
 for(let y=0;y<height;y++){
  // Ignore very long horizontal sketch strokes; they otherwise join separate labels into one band.
  const longRule=rowInk[y]>width*.58;
  if(longRule)continue;
  for(let x=0;x<width;x++){const i=(y*width+x)*4;const gray=data[i]*.299+data[i+1]*.587+data[i+2]*.114;if(gray<175){mask[y*width+x]=1;rowProjection[y]++;}}
 }
 const rowBands=groupSketchProjectionSegments(rowProjection,Math.max(1,Math.round(width*.0007)),Math.max(4,Math.round(height*.004)));
 const candidates=[];
 for(const band of rowBands){
  const bandHeight=band.end-band.start+1;if(bandHeight<7)continue;
  const columns=new Uint32Array(width);
  for(let y=band.start;y<=band.end;y++)for(let x=0;x<width;x++)if(mask[y*width+x])columns[x]++;
  const spans=groupSketchProjectionSegments(columns,Math.max(1,Math.round(bandHeight*.025)),Math.max(2,Math.round(bandHeight*.10)));
  const digits=[];
  for(const span of spans){
   let left=width,top=height,right=-1,bottom=-1,area=0;
   for(let x=span.start;x<=span.end;x++)for(let y=band.start;y<=band.end;y++)if(mask[y*width+x]){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);area++;}
   const w=right-left+1,h=bottom-top+1;
   if(area<4||w<2||h<6||w/h>3.2||h/w>16)continue;
   const margin=2,x0=Math.max(0,left-margin),y0=Math.max(0,top-margin),x1=Math.min(width,right+margin+1),y1=Math.min(height,bottom+margin+1);
   const crop=document.createElement('canvas');crop.width=x1-x0;crop.height=y1-y0;
   const cropContext=crop.getContext('2d');if(!cropContext)continue;
   cropContext.fillStyle='#fff';cropContext.fillRect(0,0,crop.width,crop.height);cropContext.drawImage(canvas,x0,y0,crop.width,crop.height,0,0,crop.width,crop.height);
   const base64=crop.toDataURL('image/png').split(',')[1];
   const result=await plugin.classifyDigit({base64Image:base64});
   const confidence=Number(result.confidence);
   if(!Number.isFinite(result.digit)||!Number.isFinite(confidence))continue;
   digits.push({digit:String(result.digit),confidence,box:{left:x0,top:y0,right:x1,bottom:y1}});
  }
  const grouped=groupSketchDigitPredictions(digits,bandHeight);
  grouped.forEach(item=>candidates.push({...item,box:{left:item.box.left/scale,top:item.box.top/scale,right:item.box.right/scale,bottom:item.box.bottom/scale}}));
 }
 return {candidates,width,height,unavailable:false};
}
async function readSketchText(){
 const file=$('sketchImage').files&&$('sketchImage').files[0];
 const output=$('sketchOcrText');
 if(!file){toast('پہلے خاکے کی تصویر منتخب کریں');return;}
 const hasTextOcr=!!(window.WoodWorkTextRecognition&&typeof window.WoodWorkTextRecognition.detectText==='function');
 const button=$('readSketchText');button.disabled=true;button.textContent='پڑھ رہا ہے...';output.value='';
 try{
  const originalData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('تصویر نہیں پڑھی جا سکی'));reader.readAsDataURL(file);});
  let bestText='';
  let bestResult=null;
  let numbers=[];
  let positioned=[];
  if(hasTextOcr){
   try{
    const originalResult=await window.WoodWorkTextRecognition.detectText({base64Image:originalData});
    bestText=String(originalResult&&originalResult.text||'').trim();
    bestResult=originalResult;
    numbers=extractSketchNumbers(bestText);
    positioned=extractSketchNumberCandidates(bestResult);
   }catch(textOcrError){/* Fall through to the standalone Urdu digit model when text OCR fails. */}
  }
  let usedUrduDigitModel=false;
  if(!numbers.length){
   try{
    const cnn=await recognizeUrduDigitsFromSketch(file);
    if(cnn.candidates.length){
     positioned=cnn.candidates;
     numbers=cnn.candidates.map(item=>item.value);
     bestText=numbers.join(' ');
     usedUrduDigitModel=true;
    }
   }catch(modelError){/* Keep manual entry available if segmentation or on-device inference fails. */}
  }
  if(hasTextOcr)try{
   const enhancedData=await makeEnhancedSketchOcrImage(file);
   const enhancedResult=await window.WoodWorkTextRecognition.detectText({base64Image:enhancedData});
   const enhancedText=String(enhancedResult&&enhancedResult.text||'').trim();
   const enhancedNumbers=extractSketchNumbers(enhancedText);
   if(enhancedNumbers.length>numbers.length){bestText=enhancedText;bestResult=enhancedResult;numbers=enhancedNumbers;positioned=extractSketchNumberCandidates(bestResult);usedUrduDigitModel=false;}
  }catch(enhanceError){/* Keep the original OCR result if image enhancement is unavailable. */}
  output.value=numbers.length?numbers.join(' ، '):'کوئی واضح ہندسہ نہیں ملا؛ پیمائش خود درج کریں';let geometryHints=[];try{const detected=await detectSketchLineGeometry(file);geometryHints=suggestSketchDimensionAssociations(positioned,detected.lines.map(line=>({...line,arrowheads:detected.arrowheads.filter(item=>item.orientation===line.orientation&&item.line.position===line.position&&item.line.start===line.start&&item.line.end===line.end)})),detected.width,detected.height);}catch(geometryError){/* Manual number assignment remains available. */}renderSketchNumberAssignments(numbers,geometryHints,positioned);
  if(!numbers.length)toast('واضح ہندسے نہیں ملے؛ پیمائش خود درج کریں');
  else if(usedUrduDigitModel)toast('اردو ہندسوں کا ماڈل استعمال ہوا؛ ہر عدد کو خاکے سے ملا کر تصدیق کریں');
  else toast('ہندسے مل گئے؛ خاکے سے ملا کر لمبائی، چوڑائی اور گہرائی کی تصدیق کریں');
 }catch(error){output.value='';toast('OCR ناکام ہوا؛ پیمائش خود درج کریں');}
 finally{button.disabled=false;button.textContent='خاکے پر لکھی پیمائش پڑھیں';}
}
function packCutPartsOnSheets(parts,sheetWidth=48,sheetLength=96){
 const rectangles=[];
 let invalid=0;
 for(const part of parts){
  const dims=String(part.size||'').split(/\\s*×\\s*/).map(Number);
  const qty=Number(part.q);
  if(dims.length!==2||dims.some(v=>!Number.isFinite(v)||v<=0)||!Number.isSafeInteger(qty)||qty<1){invalid++;continue;}
  for(let i=0;i<qty;i++)rectangles.push({name:part.name,width:dims[0],height:dims[1]});
 }
 if(invalid)return {sheets:[],unfit:invalid,sheetCount:0};
 rectangles.sort((a,b)=>Math.max(b.width,b.height)-Math.max(a.width,a.height)||Math.min(b.width,b.height)-Math.min(a.width,a.height));
 const sheets=[];
 let unfit=0;
 for(const rect of rectangles){
  const fitsNormal=rect.width<=sheetWidth&&rect.height<=sheetLength;
  const fitsRotated=rect.height<=sheetWidth&&rect.width<=sheetLength;
  if(!fitsNormal&&!fitsRotated){unfit++;continue;}
  let placed=false;
  for(let si=0;si<sheets.length&&!placed;si++){
   const sheet=sheets[si];
   for(const rotated of [false,true]){
    const rw=rotated?rect.height:rect.width,rh=rotated?rect.width:rect.height;
    if(rw>sheetWidth||rh>sheetLength)continue;
    let row=sheet.rows.find(r=>rh<=r.height&&r.used+rw<=sheetWidth);
    if(row){row.used+=rw;placed=true;break;}
    const usedHeight=sheet.rows.reduce((n,r)=>n+r.height,0);
    if(usedHeight+rh<=sheetLength){sheet.rows.push({height:rh,used:rw});placed=true;break;}
   }
  }
  if(!placed){
   const orientation=fitsNormal?{width:rect.width,height:rect.height}:{width:rect.height,height:rect.width};
   sheets.push({rows:[{height:orientation.height,used:orientation.width}]});
  }
 }
 return {sheets,unfit,sheetCount:sheets.length};
}
function calculateSharedSheetPlan(projects,sheetWidth=48,sheetLength=96){
 const thicknesses=[...new Set(projects.flatMap(project=>(project.parts||[]).map(part=>String(part.t))))].filter(t=>/^\d+(?:\.\d+)?mm$/.test(t));
 const materials=thicknesses.map(thickness=>{
  const parts=projects.flatMap(project=>(project.parts||[]).filter(part=>String(part.t)===thickness).map(part=>({...part,name:String(project.name||'پروجیکٹ')+' — '+String(part.name||'پارٹ')})));
  const packed=packCutPartsOnSheets(parts,sheetWidth,sheetLength);
  return {thickness,partCount:parts.reduce((sum,part)=>sum+Number(part.q||0),0),sheetCount:packed.unfit?null:packed.sheetCount,unfit:packed.unfit,layout:packed.sheets.map((sheet,index)=>({sheet:index+1,rows:sheet.rows.map(row=>({length:row.height,usedWidth:row.used,remainingWidth:Math.max(0,sheetWidth-row.used)}))}))};
 });
 return {materials,totalSheets:materials.reduce((sum,item)=>sum+(item.sheetCount||0),0),unfit:materials.some(item=>item.unfit>0),sheetWidth,sheetLength};
}
function calculateDoorPanelCutSize({hinge,overallWidth,doorCount,enteredPanelWidth=0,rawHeight}){
 if(!Number.isFinite(overallWidth)||overallWidth<=0||!Number.isSafeInteger(doorCount)||doorCount<=0||!Number.isFinite(rawHeight)||rawHeight<=0)return null;
 const perDoorRaw=enteredPanelWidth>0?enteredPanelWidth:overallWidth/doorCount;
 const widthDeduction=hinge==='patti'?4/doorCount:hinge==='3d'?0.25:0;
 const heightDeduction=hinge==='patti'?3:hinge==='3d'?0.25:0;
 const width=perDoorRaw-widthDeduction,height=rawHeight-heightDeduction;
 return width>0&&height>0?{width,height}:null;
}
function parseWoodFrameBayWidths(raw,count,totalWidth){
 const normalized=normalizeNumeralDigits(String(raw||'').trim());
 if(!normalized)return Array.from({length:count},()=>totalWidth/count);
 const values=normalized.split(/[,،;；\s]+/).filter(Boolean).map(Number);
 if(values.length!==count||values.some(value=>!Number.isFinite(value)||value<=0||value>240))return null;
 const sum=values.reduce((total,value)=>total+value,0);
 return Math.abs(sum-totalWidth)<=0.05?values:null;
}
function parseShelfPositions(raw,count,height){
 const text=normalizeNumeralDigits(String(raw||'').trim());if(!text)return [];
 const values=text.split(/[,،;；\s]+/).filter(Boolean).map(Number);
 if(values.length!==count||values.some(v=>!Number.isFinite(v)||v<=0||v>=height))return null;
 values.sort((x,y)=>x-y);if(values.some((v,i)=>i>0&&Math.abs(v-values[i-1])<0.01))return null;
 return values;
}
function calculate(){
 if($('dimensionMode').value==='sketch'&&!sketchSelected){toast('خاکے والا طریقہ منتخب ہے؛ تصویر لگائیں یا سائز خود درج کرنے والا طریقہ منتخب کریں');return;}if($('dimensionMode').value==='sketch'&&!$('dimensionsConfirmed').checked){toast('خاکہ کی تمام پیمائش دیکھ کر تصدیق کریں؛ یا سائز خود درج کرنے والا طریقہ منتخب کریں');return;}
 const projectType=$('projectType').value,type=$('cabinetType').value,mat=$('materialType').value,w=Number($('width').value),h=Number($('height').value),d=Number($('depth').value),s=projectType==='kitchen'?Number($('shelves').value):0,doors=projectType==='kitchen'?Number($('doors').value):0,drawers=projectType==='kitchen'?Number($('drawers').value):0,doorHeight=projectType==='kitchen'?Number($('doorHeight').value):0,panelThickness=mat==='lasani'?Number(settings.lasaniThickness):Number(settings.uvThickness);
 if([w,h,d].some(v=>!Number.isFinite(v)||v<=0||v>240)){toast('ہر فرنیچر کی مجموعی چوڑائی، اونچائی اور گہرائی 1 سے 240 انچ کے درمیان درج کریں');return}if(projectType==='kitchen'&&(!Number.isFinite(doorHeight)||doorHeight<=0||doorHeight>240)){toast('دروازے کی اونچائی 1 سے 240 انچ کے درمیان درج کریں');return}if(projectType==='kitchen'&&[s,doors,drawers].some(v=>!Number.isSafeInteger(v)||v<0)){toast('شیلف، دروازوں اور درازوں کی تعداد صفر یا مثبت مکمل عدد میں درج کریں');return}if(projectType==='kitchen'&&w<=2*panelThickness/25.4){toast('کیبنٹ کی چوڑائی دونوں سائیڈ پینلز کی موٹائی سے زیادہ ہونی چاہیے');return}const shelfPositions=projectType==='kitchen'?parseShelfPositions($('shelfPositions').value,s,h):[];if(shelfPositions===null){toast('شیلف کی جگہوں کی تعداد شیلفوں کے برابر رکھیں؛ ہر جگہ نیچے سے انچ میں، الگ اور باڈی کی اونچائی سے کم ہو');return;}
 if(!$('billNumber').value.trim())$('billNumber').value='WP-'+new Date().toISOString().slice(0,10).replace(/-/g,'')+'-'+String(Date.now()).slice(-4);
 const thick=mat==='lasani'?Number(settings.lasaniThickness):Number(settings.uvThickness),thickLabel=thick+'mm',parts=[];
 const golaRunInches=Number($('golaRunInches').value||0);
 if(!Number.isFinite(golaRunInches)||golaRunInches<0){toast('گولا کی لمبائی صفر یا مثبت درست عدد درج کریں');return;}
 if($('gola').value==='yes'&&golaRunInches<=0){toast('گولا شامل ہے تو اس کی کل لمبائی انچ میں درج کریں');return;}
 const add=(name,a,b,q,t=thickLabel)=>parts.push({name,size:a+' × '+b,q,t});
 // Keep optional drawer-box dimensions in calculate() scope for the notes rendered after project-specific parts.
 let drawerBoxWidth=0,drawerBoxDepth=0,drawerBoxHeight=0;
 // Owner-entered custom parts are included in the cut list and area estimate.
 if(!Array.isArray(customParts)||customParts.some(p=>!p||typeof p.name!=='string'||!p.name.trim()||![p.length,p.width].every(v=>Number.isFinite(Number(v))&&Number(v)>0&&Number(v)<=240)||!Number.isSafeInteger(Number(p.qty))||Number(p.qty)<1||!['16','17','4','5'].includes(String(p.thickness)))){toast('کسٹم پارٹس کی محفوظ فہرست میں غلط سائز یا تعداد ہے؛ اسے درست کریں');return;}customParts.forEach(p=>add(p.name,Number(p.length),Number(p.width),Number(p.qty),p.thickness+'mm'));
 if(projectType==='kitchen'){
 const woodFrameOnly=$('cabinetType').value==='lower'&&$('woodFrameOnly').checked;
 const woodFrameSections=Number($('woodFrameSections').value);
 if(woodFrameOnly){
  if(!Number.isSafeInteger(woodFrameSections)||woodFrameSections<1||woodFrameSections>20){toast('لکڑی کے چوکھٹے کے حصوں کی تعداد 1 سے 20 تک درج کریں');return;}
  const bayWidths=parseWoodFrameBayWidths($('woodFrameWidths').value,woodFrameSections,w);
  if(!bayWidths){toast('حصوں کی الگ چوڑائیاں درست درج کریں؛ تمام حصوں کا مجموعہ کچن کی کل چوڑائی کے برابر ہونا چاہیے');return;}
  add('لکڑی چوکھٹا — اوپر/نیچے',w,2,2,'لکڑی');
  add('لکڑی چوکھٹا — سائیڈ/درمیانی کھڑے',h,2,woodFrameSections+1,'لکڑی');
  for(let i=0;i<woodFrameSections;i++)parts.push({name:'چوکھٹے کا حصہ '+(i+1),size:bayWidths[i].toFixed(2)+' × '+h,q:1,t:'حوالہ'});
 }else{
  // Sheet carcass remains the default unless the owner selects the timber-only lower frame.
  add('سائیڈ پینل',h,d,2);
  add('اوپر اور نیچے',Math.max(1,w-2*thick/25.4),d,2);
  if(s)add('شیلف',Math.max(1,w-2*thick/25.4),d,s);
  if(Number($('back').value)>0)add('بیک شیٹ',w,h,1,Number($('back').value)+'mm پریس');
 }
 const doorPanelWidth=Number($('doorPanelWidth').value||0);
 const drawerFrontWidth=Number($('drawerFrontWidth').value||0);
 const drawerFrontHeight=Number($('drawerFrontHeight').value||0);
 if([doorPanelWidth,drawerFrontWidth,drawerFrontHeight].some(v=>!Number.isFinite(v)||v<0||v>240)){toast('دروازے اور دراز فرنٹ کے سائز صفر یا 240 انچ کے درمیان درست درج کریں');return;}
 if(doorPanelWidth>240){toast('دروازے کی چوڑائی درست درج کریں');return;}
 if(doors>0){
  const doorCut=calculateDoorPanelCutSize({hinge:$('hinge').value,overallWidth:w,doorCount:doors,enteredPanelWidth:doorPanelWidth,rawHeight:doorHeight});
  if(!doorCut){toast('ہنج کی کٹوتی کے بعد دروازے کا سائز صفر یا منفی ہے؛ پیمائش درست کریں');return;}
  add('دروازہ پینل',doorCut.width,doorCut.height,doors);
 }
 if((drawerFrontWidth>0)!==(drawerFrontHeight>0)){toast('دراز فرنٹ کی چوڑائی اور اونچائی دونوں درج کریں');return;}
 if(drawerFrontWidth>0){if(drawerFrontWidth>240||drawerFrontHeight>240){toast('دراز فرنٹ کے سائز درست درج کریں');return;}if(drawers>0)add('دراز فرنٹ پینل',drawerFrontWidth,drawerFrontHeight,drawers);}
 const drawerBoxRaw=['drawerBoxWidth','drawerBoxDepth','drawerBoxHeight'].map(id=>$(id).value.trim());
 const drawerBoxDims=drawerBoxRaw.map(v=>v===''?0:Number(v));
 [drawerBoxWidth,drawerBoxDepth,drawerBoxHeight]=drawerBoxDims;
 // Blank means not supplied; nonblank text must parse as a finite positive cut size.
 if(drawerBoxDims.some((v,i)=>drawerBoxRaw[i]!==''&&(!Number.isFinite(v)||v<=0))){toast('دراز باکس کے ہر درج کردہ سائز کو صفر سے بڑا درست عدد بنائیں');return;}
 // Drawer-box dimensions are workshop-entered cut sizes; no hidden clearance or joinery deductions.
 if(drawerBoxDims.some(v=>v!==0)&&drawerBoxDims.some(v=>v===0)){toast('دراز باکس کی چوڑائی، گہرائی اور اونچائی تینوں درج کریں');return;}
 if(drawerBoxDims.some(v=>v>240)){toast('دراز باکس کے سائز 240 انچ سے کم درج کریں');return;}
 if(drawerBoxWidth>0&&drawers>0){
   add('دراز باکس سائیڈ',drawerBoxDepth,drawerBoxHeight,drawers*2);
   add('دراز باکس آگے/پیچھے',drawerBoxWidth,drawerBoxHeight,drawers*2);
   add('دراز باکس تہہ',drawerBoxWidth,drawerBoxDepth,drawers,Number($('drawerBottomThickness').value)+'mm');
 }

 }else if(!customParts.length){toast('اس فرنیچر کے لیے پہلے ہر پارٹ کا درست سائز کسٹم پارٹس میں شامل کریں');return;}

 const sheetArea=Number(settings.sheetWidth)*Number(settings.sheetLength);
 function packCutPartsOnSheets(parts,sheetWidth=48,sheetLength=96){
 const rectangles=[];
 for(const part of parts){
  const dims=String(part.size||'').split(' × ').map(Number);
  if(dims.length!==2||dims.some(v=>!Number.isFinite(v)||v<=0))continue;
  const qty=Number(part.q);
  if(!Number.isSafeInteger(qty)||qty<1)continue;
  for(let i=0;i<qty;i++)rectangles.push({width:dims[0],height:dims[1]});
 }
 rectangles.sort((a,b)=>Math.max(b.width,b.height)-Math.max(a.width,a.height)||Math.min(b.width,b.height)-Math.min(a.width,a.height));
 const sheets=[];
 for(const rect of rectangles){
  let placed=false;
  for(const sheet of sheets){
   for(const rotated of [false,true]){
    const rw=rotated?rect.height:rect.width,rh=rotated?rect.width:rect.height;
    if(rw>sheetWidth||rh>sheetLength)continue;
    const row=sheet.rows.find(r=>rh<=r.height&&r.used+rw<=sheetWidth);
    if(row){row.used+=rw;placed=true;break;}
    const used=sheet.rows.reduce((n,r)=>n+r.height,0);
    if(used+rh<=sheetLength){sheet.rows.push({height:rh,used:rw});placed=true;break;}
   }
   if(placed)break;
  }
  if(!placed){
   const orientation=rect.width<=sheetWidth&&rect.height<=sheetLength?{width:rect.width,height:rect.height}:rect.height<=sheetWidth&&rect.width<=sheetLength?{width:rect.height,height:rect.width}:null;
   if(!orientation)return {sheets,unfit:1,sheetCount:sheets.length};
   sheets.push({rows:[{height:orientation.height,used:orientation.width}]});
  }
 }
 return {sheets,unfit:0,sheetCount:sheets.length};
}

 const settingNumbers=Object.keys(defaults).filter(k=>k!=='woodSize').map(k=>Number(settings[k]));
 if(!Number.isFinite(sheetArea)||sheetArea<=0||settingNumbers.some(v=>!Number.isFinite(v))||
    Object.keys(defaults).filter(k=>k.startsWith('rate')).some(k=>Number(settings[k])<0)||
    ['lasaniThickness','uvThickness','pressThickness','woodLength','golaLength'].some(k=>Number(settings[k])<=0)){
  toast('سیٹنگز میں شیٹ سائز، موٹائی، اسٹاک لمبائی یا ریٹ درست کریں');return;
 }
 const backOn=Number($('back').value)>0;
 // Keep press/back material separate from the body-sheet estimate.
 const areaFor=label=>parts.filter(p=>p.t===label).reduce((sum,p)=>{const [a,b]=p.size.split(' × ').map(Number);return sum+a*b*p.q},0);
 // Keep custom Lasani and UV parts in their own stock estimates even when the main cabinet uses the other material.
 const lasaniArea=areaFor(Number(settings.lasaniThickness)+'mm');
 const uvArea=areaFor(Number(settings.uvThickness)+'mm');
 const lasaniPack=packCutPartsOnSheets(parts.filter(p=>p.t===Number(settings.lasaniThickness)+'mm'));
 const uvPack=packCutPartsOnSheets(parts.filter(p=>p.t===Number(settings.uvThickness)+'mm'));
 const lasaniAreaSheets=lasaniArea>0?Math.ceil(lasaniArea/sheetArea*1.18):0;
 const uvAreaSheets=uvArea>0?Math.ceil(uvArea/sheetArea*1.18):0;
 const lasaniSheets=Math.max(lasaniAreaSheets,lasaniPack.unfit?0:lasaniPack.sheetCount);
 const uvSheets=Math.max(uvAreaSheets,uvPack.unfit?0:uvPack.sheetCount);
 const sheetRounded=lasaniSheets+uvSheets;
 const pressArea4=parts.filter(p=>p.t==='4mm'||p.t==='4mm پریس').reduce((sum,p)=>{const [a,b]=p.size.split(' × ').map(Number);return sum+a*b*p.q},0);
 const pressArea5=parts.filter(p=>p.t==='5mm'||p.t==='5mm پریس').reduce((sum,p)=>{const [a,b]=p.size.split(' × ').map(Number);return sum+a*b*p.q},0);
 const pressSheets4=pressArea4>0?Math.ceil((pressArea4*1.18)/sheetArea):0;
 const pressSheets5=pressArea5>0?Math.ceil((pressArea5*1.18)/sheetArea):0;
 const backSheets=pressSheets4+pressSheets5;
 const gola=$('gola').value==='yes'?Math.ceil(golaRunInches/((Number(settings.golaLength)||8)*12)):0;
 // Quantity of timber is only a planning allowance when a patti hinge is selected.
 const extraShelfWoodInches=projectType==='kitchen'?Number($('shelfDoorWoodInches').value||0):0;
 if(!Number.isFinite(extraShelfWoodInches)||extraShelfWoodInches<0||extraShelfWoodInches>10000){toast('دروازوں والی شیلف کے نیچے لکڑی کی کل لمبائی صفر یا مثبت درست انچ میں درج کریں');return;}
 const timberFrameOnly=projectType==='kitchen'&&$('cabinetType').value==='lower'&&$('woodFrameOnly').checked;
 const pattiWoodInches=$('hinge').value==='patti'&&doors>0&&!timberFrameOnly?doors*2*doorHeight:0;
 const timberFrameInches=projectType==='kitchen'&&$('cabinetType').value==='lower'&&$('woodFrameOnly').checked?(2*w+(Number($('woodFrameSections').value)+1)*h):0;
 const wood=Math.ceil((pattiWoodInches+extraShelfWoodInches+timberFrameInches)/((Number(settings.woodLength)||10)*12));
 // Workshop-confirmed stock rule: one 6 ft length serves three 24 in doors; doors taller than 24 in use one 7 ft length each. Shorter doors need manual stock confirmation.
 const hinge6=$('hinge').value==='patti'&&doorHeight===24?Math.ceil(doors/3):0;
 const hinge7=$('hinge').value==='patti'&&doorHeight>24?doors:0;
 const hingeRuleUnconfirmed=$('hinge').value==='patti'&&doors>0&&doorHeight<24;
 const otherHinges=$('hinge').value==='patti'?0:doors*2;
 const runners=drawers;
 const selectedHardwareCost=hardwareCatalog.reduce((sum,item)=>sum+Math.max(0,hardwareProjectQty(item))*Math.max(0,Number(item.rate)||0),0);
 let total=lasaniSheets*settings.rateLasani+uvSheets*settings.rateUv+(backSheets?backSheets*settings.ratePress:0)+gola*settings.rateGola+wood*settings.rateWood+hinge6*settings.rateHinge6+hinge7*settings.rateHinge7+otherHinges*settings.rateHingeOther+runners*settings.rateRunner+selectedHardwareCost;
 $('sheetCount').textContent=sheetRounded+' شیٹ';$('pressCount').textContent=backSheets+' شیٹ';$('golaCount').textContent=gola+' اسٹک';$('woodCount').textContent=formatWoodStockQuantity(wood);$('totalCost').textContent=money(total);
 $('cutList').innerHTML=parts.map(p=>'<tr><td>'+escapeHtml(p.name)+'</td><td dir="ltr">'+escapeHtml(p.size)+'</td><td>'+escapeHtml(p.q)+'</td><td>'+escapeHtml(p.t)+'</td></tr>').join('');
 const hingeText=$('hinge').value==='patti'?(hingeRuleUnconfirmed?'پٹی ہنج: '+doors+' دروازے؛ 2 فٹ سے چھوٹے دروازوں کے لیے اسٹاک کٹنگ کا اصول درج نہیں، مقدار دستی طور پر طے کریں۔':doorHeight>24?'پٹی ہنج: '+hinge7+' عدد 7 فٹ اسٹاک (ہر 2 فٹ سے بڑے دروازے کے لیے ایک) ':hinge6+' عدد 6 فٹ اسٹاک (ہر 3 عدد 2 فٹ دروازوں کے لیے ایک)'):'2D/3D ہنج: '+otherHinges+' عدد کا ابتدائی تخمینہ';
 const notes=['باڈی: '+(mat==='lasani'?'لسانی 16mm':'UV 17mm')+'.',hingeText,'سافٹ کلوز رنر: '+runners+' جوڑے (فی دراز ایک جوڑا فرض کیا گیا).','گولا: '+($('gola').value==='yes'?'درج کردہ '+golaRunInches+' انچ کل لمبائی کے مطابق '+gola+' اسٹک کا تخمینہ۔':'شامل نہیں۔'),'لکڑی کا تخمینہ پٹی ہنج، اضافی شیلف لکڑی اور منتخب لکڑی کے چوکھٹے کی لمبائی کو ملا کر اسٹاک لمبائی کے مطابق ہے۔','دروازوں اور درازوں کے فرنٹ پینل صرف تب کٹنگ لسٹ میں شامل ہیں جب ان کی درست چوڑائی/اونچائی آپ نے خود درج کی ہو؛ گیپ یا اوورلے خود سے فرض نہیں کیا گیا۔'];
 if(drawerBoxWidth>0&&drawers>0)notes.push('دراز باکس کے پارٹس صرف آپ کے درج کردہ اندرونی سائز سے بنائے گئے ہیں؛ جوڑ، رنر کلیئرنس یا کٹنگ الاؤنس خود سے منہا/شامل نہیں کیا گیا۔');
 if(type==='tall')notes.push('ٹال کیبنٹ کی درمیانی سپورٹ ڈیزائن کے مطابق ہوتی ہے؛ اسے خودکار فرض نہیں کیا گیا، ضرورت ہو تو کسٹم پارٹ میں شامل کریں۔');
 $('hardware').innerHTML=notes.map(x=>'<li>'+x+'</li>').join();
 lastCalculatedParts=parts.map(p=>({...p}));
 customerRows=parts.map(p=>({name:p.name,size:p.size+' in / '+p.t,qty:p.q}));
 hardwareCatalog.forEach(item=>{const qty=Math.max(0,hardwareProjectQty(item));if(qty>0)customerRows.push({name:item.name,size:[item.spec,item.category,item.unit].filter(Boolean).join(' · '),qty:qty+' '+item.unit,rate:Number(item.rate)||0});});

 if(lasaniSheets)customerRows.push({name:'4×8 لسانی شیٹ',size:'48 × 96 in · '+settings.lasaniThickness+'mm',qty:lasaniSheets,rate:settings.rateLasani});
 if(uvSheets)customerRows.push({name:'4×8 UV شیٹ',size:'48 × 96 in · '+settings.uvThickness+'mm',qty:uvSheets,rate:settings.rateUv});
 if(gola)customerRows.push({name:'PVC گولا پروفائل',size:(settings.golaLength||8)+' ft stock',qty:gola,rate:settings.rateGola});
 if(wood)customerRows.push({name:'لکڑی 1×2.5 انچ',size:(settings.woodLength||10)+' فٹ فی لر',qty:wood,qtyUr:formatWoodStockQuantity(wood,'ur'),qtyEn:formatWoodStockQuantity(wood,'en'),rate:settings.rateWood});
 if(hinge6)customerRows.push({name:'پٹی ہنج 6 فٹ',size:'6 ft',qty:hinge6,rate:settings.rateHinge6});
 if(hinge7)customerRows.push({name:'پٹی ہنج 7 فٹ',size:'7 ft',qty:hinge7,rate:settings.rateHinge7});
 if(otherHinges)customerRows.push({name:'2D/3D ہنج',size:'',qty:otherHinges,rate:settings.rateHingeOther});
 if(runners)customerRows.push({name:'سافٹ کلوز رنر',size:'ایک جوڑا فی دراز',qty:runners,rate:settings.rateRunner});
 if(pressSheets4)customerRows.push({name:'4×8 پریس شیٹ',size:'48 × 96 in · 4mm',qty:pressSheets4,rate:settings.ratePress});
 if(pressSheets5)customerRows.push({name:'4×8 پریس شیٹ',size:'48 × 96 in · 5mm',qty:pressSheets5,rate:settings.ratePress});
 $('calculationNote').textContent=(projectType==='kitchen'?'شیٹ مقدار رقبے کے 18% ویسٹ تخمینے اور 48×96 پر سادہ قطار وار packing میں سے زیادہ رکھی گئی ہے۔ ':'یہ کٹنگ لسٹ درج کردہ پارٹس پر مبنی ہے؛ شیٹ مقدار رقبے کے 18% ویسٹ تخمینے اور سادہ قطار وار packing میں سے زیادہ ہے۔ ')+(lasaniPack.unfit||uvPack.unfit?'کچھ پارٹس 48×96 شیٹ میں نہیں سما رہے؛ انہیں الگ میٹریل/سائز سے حل کریں۔ ':'Packing ابتدائی تخمینہ ہے، مکمل optimizer یا کٹنگ کی ضمانت نہیں۔ ')+(projectType==='kitchen'?'بیک شیٹ، گولا اور ہارڈویئر کی اصل مقدار ڈیزائن کے مطابق بدل سکتی ہے۔ لاگت میں مزدوری شامل نہیں۔':'فرنیچر کی مکمل 2D/3D تعمیراتی ڈرائنگ ابھی خودکار طور پر نہیں بنتی۔');
 renderDrawings(w,h,d,projectType==='kitchen'?doors:0,projectType==='kitchen'?s:0,projectType,shelfPositions);if(projectType!=='kitchen')$('drawingPreview').insertAdjacentHTML('beforeend','<p class="hint">یہ مجموعی سائز کا صرف حوالہ جاتی خاکہ ہے؛ کٹنگ لسٹ میں صرف آپ کے درج کردہ کسٹم پارٹس شامل ہیں۔</p>');$('results').classList.remove('hidden');$('results').scrollIntoView({behavior:'smooth',block:'start'});
}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.page').forEach(p=>p.classList.toggle('hidden',p.id!==b.dataset.tab));}));
const projectTitleLabels={kitchen:'کچن کیبنٹ کیلکولیٹر',wardrobe:'الماری — کسٹم کٹنگ کیلکولیٹر',bed:'بیڈ — کسٹم کٹنگ کیلکولیٹر',door:'دروازہ — کسٹم کٹنگ کیلکولیٹر',ironingStand:'استری اسٹینڈ — کسٹم کٹنگ کیلکولیٹر',custom:'دیگر فرنیچر — کسٹم کٹنگ کیلکولیٹر'};
function updateProjectTypeUI(){const isKitchen=$('projectType').value==='kitchen';$('calculatorTitle').textContent=projectTitleLabels[$('projectType').value]||projectTitleLabels.custom;document.querySelectorAll('.kitchen-only').forEach(label=>label.classList.toggle('hidden',!isKitchen));const isLower=isKitchen&&$('cabinetType').value==='lower';$('woodFrameOnly').closest('label').classList.toggle('hidden',!isLower);$('woodFrameSectionsWrap').classList.toggle('hidden',!isLower||!$('woodFrameOnly').checked);$('woodFrameWidthsWrap').classList.toggle('hidden',!isLower||!$('woodFrameOnly').checked);}
let lastAutoDepth=12;$('depth').addEventListener('input',()=>{lastAutoDepth=null;});$('projectType').addEventListener('change',()=>{if(lastAutoDepth!==null){const nextDepth=$('projectType').value==='kitchen'?12:$('projectType').value==='wardrobe'?18:null;if(nextDepth!==null){$('depth').value=String(nextDepth);lastAutoDepth=nextDepth;}}switchProjectCustomParts();updateProjectTypeUI();});$('cabinetType').addEventListener('change',updateProjectTypeUI);$('woodFrameOnly').addEventListener('change',updateProjectTypeUI);updateProjectTypeUI();
function removeSharedSheetProject(index){
 if(!Number.isInteger(index)||index<0||index>=sharedSheetProjects.length)return false;
 sharedSheetProjects.splice(index,1);
 save('ww_shared_sheet_projects',sharedSheetProjects);
 renderSharedSheetProjects();
 toast('منتخب پروجیکٹ مشترکہ کٹنگ سے ہٹا دیا گیا');
 return true;
}
$('sharedSheetRows').addEventListener('click',event=>{
 const button=event.target.closest('[data-shared-del]');
 if(!button)return;
 removeSharedSheetProject(Number(button.dataset.sharedDel));
});
function renderSharedSheetProjects(){
 const rows=sharedSheetProjects.flatMap((project,index)=>project.parts.map(part=>'<tr><td>'+escapeHtml(project.name)+'</td><td>'+escapeHtml(part.name)+'</td><td dir="ltr">'+escapeHtml(part.size)+'</td><td>'+escapeHtml(part.q)+'</td><td>'+escapeHtml(part.t)+'</td><td><button type="button" class="secondary" data-shared-del="'+index+'">اس پروجیکٹ کو ہٹائیں</button></td></tr>'));
 $('sharedSheetRows').innerHTML=rows.join('');
 const plan=calculateSharedSheetPlan(sharedSheetProjects);
 const detail=plan.materials.map(item=>item.thickness+': '+(item.unfit?'ایسے پارٹس جو شیٹ میں نہیں سما رہے':item.sheetCount+' شیٹ')+' ('+item.partCount+' پارٹس)'+(item.layout.length?' — '+item.layout.map(sheet=>'شیٹ '+sheet.sheet+': '+sheet.rows.map(row=>row.length+' انچ لمبی قطار میں '+row.usedWidth+'/'+plan.sheetWidth+' انچ چوڑائی استعمال، '+row.remainingWidth+' انچ باقی').join('، ')).join('؛ '):'')).join('؛ ');
 $('sharedSheetSummary').textContent=sharedSheetProjects.length?('مشترکہ پروجیکٹس: '+sharedSheetProjects.length+'؛ شیٹ تخمینہ: '+(plan.unfit?'کچھ پارٹس 48×96 شیٹ میں نہیں سما رہے':plan.totalSheets+' شیٹ')+' — '+detail+'۔ یہ سادہ row-packing تخمینہ ہے؛ کٹائی سے پہلے ورکشاپ میں ترتیب چیک کریں۔'):'ابھی کوئی پروجیکٹ شامل نہیں۔';
}
$('addToSharedSheets').addEventListener('click',()=>{
 if(!lastCalculatedParts.length){toast('پہلے اس کچن یا الماری کا حساب کریں');return;}
 const name=($('projectType').selectedOptions[0]?.textContent||'فرنیچر').trim()+' — '+new Date().toLocaleString('ur-PK');
 sharedSheetProjects.push({name,parts:lastCalculatedParts.map(part=>({...part}))});
 save('ww_shared_sheet_projects',sharedSheetProjects);renderSharedSheetProjects();toast('موجودہ کٹنگ لسٹ مشترکہ شیٹ میں شامل ہوگئی');
});
$('clearSharedSheets').addEventListener('click',()=>{
 if(!sharedSheetProjects.length)return;
 if(!window.confirm('کیا مشترکہ شیٹ کٹنگ کی تمام محفوظ پروجیکٹس فہرست صاف کرنی ہے؟'))return;
 sharedSheetProjects=[];save('ww_shared_sheet_projects',sharedSheetProjects);renderSharedSheetProjects();toast('مشترکہ کٹنگ لسٹ صاف ہوگئی');
});
renderSharedSheetProjects();
$('saveWorkshop').addEventListener('click',saveWorkshop);$('workshopLogo').addEventListener('change',e=>readWorkshopLogo(e.target.files[0]));$('calculate').addEventListener('click',calculate);$('sketchImage').addEventListener('change',e=>{previewSketch(e.target.files[0]);$('sketchOcrText').value='';});$('dimensionMode').addEventListener('change',()=>{$('sketchAssistPanel').classList.toggle('hidden',$('dimensionMode').value!=='sketch');$('dimensionsConfirmed').checked=false;resetSketchShelfMarks('طریقہ تبدیل ہوا؛ خاکے کے نشان دوبارہ منتخب کریں۔');});$('markSketchShelves').addEventListener('click',startSketchShelfMarks);$('resetSketchMarks').addEventListener('click',()=>{resetSketchShelfMarks();});$('sketchPreview').addEventListener('pointerdown',event=>{if(sketchMarkState.active){event.preventDefault();handleSketchShelfMark(event);}});const cancelSketchMarkOnDimensionChange=()=>{if(sketchMarkState.active)resetSketchShelfMarks('باڈی کی اونچائی یا شیلف کی تعداد تبدیل ہوئی؛ نشان دوبارہ منتخب کریں۔');};$('height').addEventListener('input',cancelSketchMarkOnDimensionChange);$('shelves').addEventListener('input',cancelSketchMarkOnDimensionChange);$('readSketchText').addEventListener('click',readSketchText);$('applySketchAssignments').addEventListener('click',applySketchNumberAssignments);$('removeSketch').addEventListener('click',()=>{$('sketchImage').value='';previewSketch(null);toast('خاکہ ہٹا دیا گیا');});$('billPdf').addEventListener('click',()=>exportCustomerBill('pdf'));$('billPng').addEventListener('click',()=>exportCustomerBill('png'));$('billJpg').addEventListener('click',()=>exportCustomerBill('jpg'));$('saveSettings').addEventListener('click',saveSettings);$('saveRates').addEventListener('click',saveRates);$('addCustom').addEventListener('click',addCustom);$('addHardware').addEventListener('click',addHardware);$('addCustomPart').addEventListener('click',addCustomPart);$('addBulkParts').addEventListener('click',addBulkCustomParts);$('clearCustomParts').addEventListener('click',clearCustomParts);
$('customList').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b)return;custom.splice(Number(b.dataset.del),1);save('ww_custom',custom);loadCustom();});
$('hardwareCatalog').addEventListener('click',e=>{const b=e.target.closest('[data-hw-del]');if(!b)return;hardwareCatalog.splice(Number(b.dataset.hwDel),1);saveHardwareCatalog();loadHardwareCatalog();recalculateIfVisible();});
$('customPartsList').addEventListener('click',e=>{const b=e.target.closest('[data-part-del]');if(!b)return;customParts.splice(Number(b.dataset.partDel),1);saveProjectCustomParts();loadCustomParts();recalculateIfVisible();});
$('hardwareCatalog').addEventListener('change',e=>{const qtyInput=e.target.closest('[data-hw-qty]');if(qtyInput){const i=Number(qtyInput.dataset.hwQty),q=Number(qtyInput.value);if(!hardwareCatalog[i]||!Number.isFinite(q)||q<0){qtyInput.value=hardwareProjectQty(hardwareCatalog[i]);toast('ہارڈویئر کی مقدار صفر یا مثبت درست عدد درج کریں');return;}hardwareCatalog[i].projectQty=q;hardwareCatalog[i].projectQtyByType={...(hardwareCatalog[i].projectQtyByType||{}),[activeProjectType]:q};qtyInput.value=q;saveHardwareCatalog();recalculateIfVisible();return;}const field=e.target.closest('[data-hw-field]');if(field){const i=Number(field.dataset.hwIdx),key=field.dataset.hwField;if(!hardwareCatalog[i])return;let value=field.value;if(key==='name'&&!value.trim()){field.value=hardwareCatalog[i].name;toast('سامان کا نام خالی نہیں ہوسکتا');return;}if(key==='rate'){value=Number(value);if(!Number.isFinite(value)||value<0){field.value=Number(hardwareCatalog[i].rate||0);toast('ریٹ صفر یا مثبت درست عدد درج کریں');return;}field.value=value;}hardwareCatalog[i][key]=value;saveHardwareCatalog();toast('ہارڈویئر کی تبدیلی محفوظ ہوگئی');recalculateIfVisible();}});

$('backup').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({settings,custom,customParts,customPartsByType,hardwareCatalog,sharedSheetProjects,workshop,workshopLogo:workshopLogoData},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='wood-work-pro-backup.json';a.click();URL.revokeObjectURL(a.href);});
$('restore').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{
 const d=JSON.parse(await f.text());
 if(!d||typeof d!=='object'||Array.isArray(d))throw new Error('invalid backup');
 const nextSettings={...defaults,...(d.settings&&typeof d.settings==='object'&&!Array.isArray(d.settings)?d.settings:{})};
 if(!isValidSettings(nextSettings))throw new Error('invalid settings');
 for(const k of Object.keys(defaults).filter(k=>k!=='woodSize')){const v=Number(nextSettings[k]);if(!Number.isFinite(v)||(k.startsWith('rate')?v<0:v<=0))throw new Error('invalid setting');nextSettings[k]=v;}
 const nextCustom=d.custom===undefined?custom:d.custom;
 if(!Array.isArray(nextCustom)||nextCustom.some(x=>!x||typeof x.name!=='string'||!x.name.trim()||!Number.isFinite(Number(x.rate))||Number(x.rate)<0))throw new Error('invalid custom materials');
 const restoreProjectType=$('projectType').value;
 const nextParts=d.customParts===undefined?(d.customPartsByType===undefined?customParts:(Array.isArray(d.customPartsByType[restoreProjectType])?d.customPartsByType[restoreProjectType]:[])):d.customParts;
 const nextPartsByType=d.customPartsByType===undefined?{...customPartsByType,[restoreProjectType]:nextParts}:d.customPartsByType;
 if(!isValidCustomPartsByType(nextPartsByType))throw new Error('invalid project custom parts');
 if(!Array.isArray(nextParts)||nextParts.some(p=>!p||typeof p.name!=='string'||!p.name.trim()||![p.length,p.width].every(v=>Number.isFinite(Number(v))&&Number(v)>0&&Number(v)<=240)||!Number.isSafeInteger(Number(p.qty))||Number(p.qty)<1||!['16','17','4','5'].includes(String(p.thickness))))throw new Error('invalid custom parts');
 const rawHardware=d.hardwareCatalog===undefined?hardwareCatalog:d.hardwareCatalog;
 if(!Array.isArray(rawHardware)||rawHardware.some(x=>!x||typeof x.name!=='string'||!x.name.trim()||typeof (x.spec||'')!=='string'||typeof (x.unit||'')!=='string'||!Number.isFinite(Number(x.rate))||Number(x.rate)<0||!Number.isFinite(Number(x.projectQty??0))||Number(x.projectQty??0)<0||(x.projectQtyByType!==undefined&&(!x.projectQtyByType||typeof x.projectQtyByType!=='object'||Array.isArray(x.projectQtyByType)||Object.entries(x.projectQtyByType).some(([type,q])=>!['kitchen','wardrobe','bed','door','ironingStand','custom'].includes(type)||!Number.isFinite(Number(q))||Number(q)<0)))))throw new Error('invalid hardware');
 const nextHardware=rawHardware.map(x=>({...x,projectQtyByType:x.projectQtyByType||{[$('projectType').value]:Number(x.projectQty||0)}}));
 const nextSharedSheetProjects=d.sharedSheetProjects===undefined?sharedSheetProjects:d.sharedSheetProjects;
 if(!isValidSharedSheetProjects(nextSharedSheetProjects))throw new Error('invalid shared sheet projects');
 const nextWorkshop=d.workshop===undefined?workshop:d.workshop;
 if(!nextWorkshop||typeof nextWorkshop!=='object'||Array.isArray(nextWorkshop))throw new Error('invalid workshop');
 for(const k of ['workshopName','ownerName','workshopPhone','workshopEmail','workshopAddress','taxRegistration'])if(nextWorkshop[k]!==undefined&&typeof nextWorkshop[k]!=='string')throw new Error('invalid workshop field');
 for(const k of ['showOwner','showPhone','showEmail','showAddress'])if(nextWorkshop[k]!==undefined&&typeof nextWorkshop[k]!=='boolean')throw new Error('invalid workshop visibility');
 if(d.workshopLogo!==undefined&&!isValidWorkshopLogo(d.workshopLogo))throw new Error('invalid logo');
 const previous={settings,custom,customParts,customPartsByType,activeProjectType,hardwareCatalog,sharedSheetProjects,workshop,workshopLogoData};
 const storageKeys=['ww_workshop','ww_workshop_logo','ww_settings','ww_custom','ww_custom_parts_by_type','ww_custom_parts','ww_hardware_catalog','ww_shared_sheet_projects'];
 const storageBefore=Object.fromEntries(storageKeys.map(key=>[key,localStorage.getItem(key)]));
 var restoreRollbackFailed=false;
 try{
  settings=nextSettings;custom=nextCustom;customPartsByType=nextPartsByType;activeProjectType=$('projectType').value;customParts=Array.isArray(customPartsByType[activeProjectType])?customPartsByType[activeProjectType]:nextParts;customPartsByType[activeProjectType]=customParts;hardwareCatalog=nextHardware;sharedSheetProjects=nextSharedSheetProjects;workshop=nextWorkshop;
  localStorage.setItem('ww_workshop',JSON.stringify(workshop));
  if(typeof d.workshopLogo==='string'){workshopLogoData=d.workshopLogo;if(workshopLogoData)localStorage.setItem('ww_workshop_logo',workshopLogoData);else localStorage.removeItem('ww_workshop_logo');}
  save('ww_settings',settings);save('ww_custom',custom);saveProjectCustomParts();saveHardwareCatalog();save('ww_shared_sheet_projects',sharedSheetProjects);
 }catch(storageError){
  ({settings,custom,customParts,customPartsByType,activeProjectType,hardwareCatalog,sharedSheetProjects,workshop,workshopLogoData}=previous);
  for(const key of storageKeys){try{const value=storageBefore[key];if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch(rollbackError){restoreRollbackFailed=true;}}
  throw storageError;
 }
 loadSettings();loadCustom();loadCustomParts();loadHardwareCatalog();loadWorkshop();renderSharedSheetProjects();toast('بیک اپ بحال ہوگیا');
 }catch{toast(restoreRollbackFailed?'بحالی ناکام ہوئی؛ پرانا ڈیٹا مکمل واپس نہ آیا ہو سکتا ہے، براہِ کرم اسٹوریج چیک کریں':'بیک اپ فائل میں غلط یا نامکمل ڈیٹا ہے؛ کوئی تبدیلی محفوظ نہیں کی گئی')}e.target.value='';});
loadSettings();loadCustom();loadHardwareCatalog();loadWorkshop();


function formatWoodStockQuantity(count,lang='ur'){
 const stickFeet=Number(settings.woodLength)||10;
 const bundles=Math.floor(count/10),loose=count%10,totalFeet=count*stickFeet;
 if(lang==='ur'){
  if(bundles&&loose)return bundles+' بنڈل + '+loose+' لر ('+totalFeet+' فٹ)';
  if(bundles)return bundles+' بنڈل ('+(bundles*10)+' لر / '+totalFeet+' فٹ)';
  return count+' لر ('+totalFeet+' فٹ)';
 }
 if(bundles&&loose)return bundles+' bundle + '+loose+' Lar ('+totalFeet+' ft)';
 if(bundles)return bundles+' bundle ('+(bundles*10)+' Lar / '+totalFeet+' ft)';
 return count+' Lar ('+totalFeet+' ft)';
}
async function exportCustomerBill(format){
 if(!customerRows.length){toast('پہلے حساب کریں');return}
 if(!$('billNumber').value.trim()){toast('بل نمبر درج کریں');$('billNumber').focus();return}
 const lang=$('billLanguage').value;
 const enNames={'سائیڈ پینل':'Side Panel','اوپر اور نیچے':'Top and Bottom','شیلف':'Shelf','درمیانی سپورٹ':'Middle Support','بیک شیٹ':'Back Sheet','4×8 لسانی شیٹ':'4×8 Lasani Sheet','4×8 UV شیٹ':'4×8 UV Sheet','PVC گولا پروفائل':'PVC Gola Profile','لکڑی 1×2.5 انچ':'Wood 1×2.5 inch','پٹی ہنج 6 فٹ':'Patti Hinge 6 ft','پٹی ہنج 7 فٹ':'Patti Hinge 7 ft','2D/3D ہنج':'2D/3D Hinges','سافٹ کلوز رنر':'Soft Close Runners','پریس بیک شیٹ':'Press Back Sheet','4×8 پریس شیٹ':'4×8 Press Sheet','دروازہ پینل':'Door Panel','دراز فرنٹ پینل':'Drawer Front Panel','دراز باکس سائیڈ':'Drawer Box Side','دراز باکس آگے/پیچھے':'Drawer Box Front/Back','دراز باکس تہہ':'Drawer Box Bottom'};
 const projectLabels={kitchen:{ur:'کچن',en:'Kitchen'},wardrobe:{ur:'الماری',en:'Wardrobe'},bed:{ur:'بیڈ',en:'Bed'},door:{ur:'دروازہ',en:'Door'},ironingStand:{ur:'استری اسٹینڈ',en:'Ironing Stand'},custom:{ur:'دیگر فرنیچر',en:'Other Furniture'}};
 const projectLabel=projectLabels[$('projectType').value]||projectLabels.custom;
 const title=(lang==='ur'?'ووڈ ورک پرو — سامان کا بل':'Wood Work Pro — Customer Material List')+' — '+(lang==='ur'?projectLabel.ur:projectLabel.en);
 const workshopDetails=[
  workshop.showOwner!==false&&workshop.ownerName?((lang==='ur'?'مالک: ':'Owner: ')+workshop.ownerName):'',
  workshop.showPhone!==false&&workshop.workshopPhone?((lang==='ur'?'رابطہ: ':'Contact: ')+workshop.workshopPhone):'',
  workshop.showEmail!==false?workshop.workshopEmail||'':'',
  workshop.showAddress!==false?workshop.workshopAddress||'':'',
  workshop.taxRegistration?((lang==='ur'?'ٹیکس / رجسٹریشن: ':'Tax / Registration: ')+workshop.taxRegistration):''
 ].filter(Boolean);
 const customer=$('customerName').value.trim();
 const billNo=$('billNumber').value.trim();
 const billDate=new Date().toLocaleDateString(lang==='ur'?'ur-PK':'en-PK');
 const draftMissing=!workshop.workshopName||!workshop.workshopPhone;
 if(draftMissing&&!window.confirm(lang==='ur'?'ورکشاپ کا نام یا فون نمبر موجود نہیں۔ کیا آپ ڈرافٹ بل کے طور پر جاری رکھنا چاہتے ہیں؟':'Workshop name or phone is missing. Continue with a DRAFT bill?'))return;
 const draftLabel=draftMissing?(lang==='ur'?'ڈرافٹ بل':'DRAFT BILL'):'';

 const labels=lang==='ur'?['سامان','سائز / پیمائش','تعداد']:['Material','Size / Measurement','Quantity'];
 const rows=customerRows.map(r=>({name:lang==='ur'?r.name:(enNames[r.name]||r.name),size:lang==='ur'?r.size:r.size.replace('شیٹ','sheet').replace('اسٹاک','stock').replace('فٹ','ft').replace('فی لر','per Lar'),qty:lang==='ur'?(r.qtyUr??r.qty):(r.qtyEn??r.qty)}));
 if(format==='pdf'){
  const dir=lang==='ur'?'rtl':'ltr';
  const urduFontUrl=new URL('./fonts/NotoNastaliqUrdu.ttf',location.href).href;
  const printableHtml='<!doctype html><html lang="'+lang+'" dir="'+dir+'"><head><meta charset="utf-8"><title>'+title+'</title><style>@font-face{font-family:NotoNastaliq;src:url('+JSON.stringify(urduFontUrl)+') format("truetype");font-weight:100 900;font-style:normal}body{font-family:NotoNastaliq,Arial,sans-serif;padding:28px;color:#172b25}h2{text-align:center}.head{text-align:center;line-height:1.7;border-bottom:2px solid #183b32;padding-bottom:12px}.meta{display:flex;justify-content:space-between;margin-top:14px}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{border:1px solid #999;padding:10px;text-align:start}th{background:#edf3ef}@media print{button{display:none}}</style></head><body><div class="head">'+(workshopLogoData?'<img src="'+workshopLogoData+'" style="max-width:100px;max-height:70px;object-fit:contain"><br>':'')+'<h2>'+escapeHtml(workshop.workshopName||title)+'</h2>'+workshopDetails.map(escapeHtml).join('<br>')+'</div><div class="meta"><span>'+escapeHtml(customer)+'</span><span>'+(lang==='ur'?'بل نمبر: ':'Bill No: ')+escapeHtml(billNo)+'<br>'+(lang==='ur'?'تاریخ: ':'Date: ')+escapeHtml(billDate)+'</span></div>'+(draftLabel?'<h3 style="color:#a33;text-align:center">'+draftLabel+'</h3>':'')+'<h2>'+title+'</h2><table><thead><tr><th>'+labels[0]+'</th><th>'+labels[1]+'</th><th>'+labels[2]+'</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+escapeHtml(r.name)+'</td><td>'+escapeHtml(r.size)+'</td><td>'+escapeHtml(r.qty)+'</td></tr>').join('')+'</tbody></table></body></html>';
  if(window.WoodWorkPrinter&&typeof window.WoodWorkPrinter.printHtml==='function'){
   try{await window.WoodWorkPrinter.printHtml({name:'Wood Work Pro - '+billNo,html:printableHtml});return;}
   catch(error){toast(lang==='ur'?'PDF پرنٹ سروس دستیاب نہیں؛ دوبارہ کوشش کریں':'PDF print service unavailable; please try again');return;}
  }
  const win=window.open('','_blank');if(!win){toast('پاپ اپ کی اجازت دیں');return;}
  win.document.write(printableHtml.replace('</html>','<script>window.onload=function(){document.fonts.load("16px NotoNastaliq").then(()=>window.print())}<\\/script></html>'));
  win.document.close();return;
 }
 if(lang==='ur')await document.fonts.load('bold 26px Noto Nastaliq Urdu');
 const billFont=lang==='ur'?'"Noto Nastaliq Urdu", Arial':'Arial';
 const scale=2,w=1100,rowH=58,tableTop=draftLabel?180:145,h=tableTop+100+rows.length*rowH+30;
 // Prevent oversized canvas exports from silently producing an empty image on long bills.
 const pixelWidth=w*scale,pixelHeight=h*scale;
 if(pixelHeight>32767||pixelWidth*pixelHeight>maxCustomerBillImagePixels){toast(lang==='ur'?'تصویر والا بل بہت بڑا ہے؛ مکمل بل کے لیے PDF استعمال کریں':'Image bill exceeds the safe canvas size; use PDF for the complete bill');return;}
 const canvas=document.createElement('canvas');canvas.width=pixelWidth;canvas.height=pixelHeight;
 const ctx=canvas.getContext('2d');if(!ctx){toast(lang==='ur'?'تصویر تیار نہیں ہوسکی؛ PDF استعمال کریں':'Image could not be prepared; use PDF');return;}ctx.scale(scale,scale);ctx.direction=lang==='ur'?'rtl':'ltr';ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.fillStyle='#183b32';ctx.textAlign='center';let headY=38;if(workshopLogoData){await new Promise(resolve=>{const logo=new Image();logo.onload=()=>{ctx.drawImage(logo,45,8,70,52);resolve()};logo.onerror=resolve;logo.src=workshopLogoData;});}ctx.font='bold 26px '+billFont;ctx.fillText(workshop.workshopName||title,w/2,headY);ctx.font='16px '+billFont;ctx.fillText(workshopDetails.join(' | '),w/2,headY+26);ctx.font='16px '+billFont;ctx.fillText((lang==='ur'?'کسٹمر: ':'Customer: ')+customer+'   '+(lang==='ur'?'بل نمبر: ':'Bill No: ')+billNo+'   '+(lang==='ur'?'تاریخ: ':'Date: ')+billDate,w/2,headY+53);ctx.font='bold 23px '+billFont;ctx.fillText(title,w/2,headY+88);if(draftLabel){ctx.fillStyle='#a33';ctx.font='bold 20px '+billFont;ctx.fillText(draftLabel,w/2,headY+115);}
 const x=lang==='ur'?[1000,550,150]:[150,550,1000];ctx.fillStyle='#eaf1ed';ctx.fillRect(35,tableTop,w-70,48);ctx.fillStyle='#183b32';ctx.font='bold 23px '+billFont;
 labels.forEach((v,i)=>ctx.fillText(v,x[i],tableTop+32));ctx.font='21px '+billFont;
 rows.forEach((r,i)=>{const y=tableTop+65+i*rowH;ctx.fillStyle=i%2?'#f4f7f5':'#fff';ctx.fillRect(35,y-25,w-70,rowH);ctx.fillStyle='#20312c';ctx.fillText(r.name,x[0],y);ctx.fillText(r.size,x[1],y);ctx.fillText(String(r.qty),x[2],y)});
 const imageData=canvas.toDataURL(format==='jpg'?'image/jpeg':'image/png',.94);if(!imageData||imageData==='data:,'){toast(lang==='ur'?'تصویر محفوظ نہیں ہوسکی؛ PDF استعمال کریں':'Image export failed; use PDF');return;}
 const link=document.createElement('a');link.download='wood-work-pro-customer-bill.'+format;link.href=imageData;link.click();
}

// Build marker: web assets are copied into www before Capacitor sync.
