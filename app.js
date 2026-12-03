const $=id=>document.getElementById(id);
const defaults={rateLasani:6500,rateUv:8500,ratePress:2800,rateGola:1200,rateWood:700,rateHinge6:900,rateHinge7:1100,rateHingeOther:180,rateRunner:1200,sheetWidth:48,sheetLength:96,lasaniThickness:16,uvThickness:17,pressThickness:4,woodSize:'1 × 2.5 انچ',woodLength:10,golaLength:8};
let settings={...defaults,...JSON.parse(localStorage.getItem('ww_settings')||'{}')};
let custom=JSON.parse(localStorage.getItem('ww_custom')||'[]');
const save=(key,val)=>localStorage.setItem(key,JSON.stringify(val));
const money=n=>'Rs. '+Math.round(n).toLocaleString('en-PK');
function toast(s){const t=$('toast');t.textContent=s;t.style.display='block';setTimeout(()=>t.style.display='none',2400)}
function loadSettings(){Object.keys(settings).forEach(k=>{if($(k))$(k).value=settings[k]});}
function saveSettings(){Object.keys(defaults).forEach(k=>{if($(k))settings[k]=$(k).type==='number'?Number($(k).value):$(k).value});save('ww_settings',settings);toast('سیٹنگز محفوظ ہوگئیں');}
function loadCustom(){ $('customList').innerHTML=custom.length?custom.map((x,i)=>'<div class="custom-item"><span>'+escapeHtml(x.name)+' — '+money(x.rate)+'</span><button data-del="'+i+'">حذف</button></div>').join():'<p class="hint">ابھی کوئی اضافی میٹریل نہیں۔</p>'; }
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function saveRates(){['rateLasani','rateUv','ratePress','rateGola','rateWood','rateHinge6','rateHinge7','rateHingeOther','rateRunner'].forEach(k=>settings[k]=Math.max(0,Number($(k).value)||0));save('ww_settings',settings);toast('ریٹس محفوظ ہوگئے');}
function addCustom(){let name=$('customName').value.trim(),rate=Number($('customRate').value);if(!name||rate<0||!Number.isFinite(rate)){toast('نام اور درست ریٹ درج کریں');return}custom.push({name,rate});save('ww_custom',custom);$('customName').value='';$('customRate').value='';loadCustom();toast('میٹریل شامل ہوگیا')}
function calculate(){
 const type=$('cabinetType').value,mat=$('materialType').value,w=Number($('width').value),h=Number($('height').value),d=Number($('depth').value),s=Math.max(0,Math.floor(Number($('shelves').value)||0)),doors=Math.max(0,Math.floor(Number($('doors').value)||0)),drawers=Math.max(0,Math.floor(Number($('drawers').value)||0));
 if([w,h,d].some(v=>!Number.isFinite(v)||v<=0)||[w,h,d].some(v=>v>240)){toast('چوڑائی، اونچائی اور گہرائی درست درج کریں');return}
 const thick=mat==='lasani'?Number(settings.lasaniThickness):Number(settings.uvThickness),thickLabel=thick+'mm',parts=[];
 const add=(name,a,b,q,t=thickLabel)=>parts.push({name,size:a+' × '+b,q,t});
 // Side panels full height; top/bottom fit between sides.
 add('سائیڈ پینل',h,d,2);
 add('اوپر اور نیچے',Math.max(1,w-2*thick/25.4),d,2);
 if(s)add('شیلف',Math.max(1,w-2*thick/25.4),d,s);
 if(type==='tall')add('درمیانی سپورٹ',Math.max(1,w-2*thick/25.4),d,1);
 if(Number($('back').value)>0)add('بیک شیٹ',w,h,1,Number($('back').value)+'mm پریس');
 const area=parts.reduce((sum,p)=>{const [a,b]=p.size.split(' × ').map(Number);return sum+a*b*p.q},0);
 const sheetArea=Number(settings.sheetWidth)*Number(settings.sheetLength),sheetCount=Math.ceil(area/sheetArea*1.18*10)/10;
 const sheetRounded=Math.ceil(sheetCount);
 const sheetRate=mat==='lasani'?settings.rateLasani:settings.rateUv;
 const backOn=Number($('back').value)>0;
 const backSheets=backOn?Math.ceil(w*h/sheetArea):0;
 const gola=$('gola').value==='yes'?Math.ceil((w/12)/(Number(settings.golaLength)||8)):0;
 // Quantity of timber is only a planning allowance when a patti hinge is selected.
 const wood=( $('hinge').value==='patti' && doors>0)?Math.ceil((doors*2*h/12+(s>0? w/12:0))/(Number(settings.woodLength)||10)):0;
 const hinge6=$('hinge').value==='patti'?Math.ceil(doors/3):0;
 const hinge7=$('hinge').value==='patti'?0:0;
 const otherHinges=$('hinge').value==='patti'?0:doors*2;
 const runners=drawers;
 let total=sheetRounded*sheetRate+(backSheets?backSheets*settings.ratePress:0)+gola*settings.rateGola+wood*settings.rateWood+hinge6*settings.rateHinge6+hinge7*settings.rateHinge7+otherHinges*settings.rateHingeOther+runners*settings.rateRunner;
 $('sheetCount').textContent=sheetRounded+' شیٹ';$('golaCount').textContent=gola+' اسٹک';$('woodCount').textContent=wood+' اسٹک';$('totalCost').textContent=money(total);
 $('cutList').innerHTML=parts.map(p=>'<tr><td>'+p.name+'</td><td dir="ltr">'+p.size+'</td><td>'+p.q+'</td><td>'+p.t+'</td></tr>').join('');
 const hingeText=$('hinge').value==='patti'?'پٹی ہنج: '+hinge6+' عدد 6 فٹ اسٹاک (ہر 3 دروازوں کے لیے ایک ابتدائی تخمینہ)':'2D/3D ہنج: '+otherHinges+' عدد کا ابتدائی تخمینہ';
 const notes=['باڈی: '+(mat==='lasani'?'لسانی 16mm':'UV 17mm')+'.',hingeText,'سافٹ کلوز رنر: '+runners+' جوڑے (فی دراز ایک جوڑا فرض کیا گیا).','گولا: '+($('gola').value==='yes'?'ڈیزائن کے مطابق '+gola+' اسٹک کا سادہ تخمینہ۔':'شامل نہیں۔'),'لکڑی صرف پٹی ہنج کے لیے ابتدائی تخمینہ ہے؛ 2D/3D میں شامل نہیں۔','دروازوں اور درازوں کے پینل سائز شامل نہیں کیونکہ ان کے ڈیزائن/گیپ کی پیمائش درکار ہے۔'];
 $('hardware').innerHTML=notes.map(x=>'<li>'+x+'</li>').join();
 $('calculationNote').textContent='شیٹ مقدار رقبے پر 18% اضافی ویسٹ کے ساتھ تخمینہ ہے، نیسٹنگ کٹنگ پلان نہیں۔ بیک شیٹ، گولا اور ہارڈویئر کی اصل مقدار ڈیزائن کے مطابق بدل سکتی ہے۔ لاگت میں اضافی میٹریل اور مزدوری شامل نہیں۔';
 $('results').classList.remove('hidden');$('results').scrollIntoView({behavior:'smooth',block:'start'});
}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.page').forEach(p=>p.classList.toggle('hidden',p.id!==b.dataset.tab));}));
$('calculate').addEventListener('click',calculate);$('saveSettings').addEventListener('click',saveSettings);$('saveRates').addEventListener('click',saveRates);$('addCustom').addEventListener('click',addCustom);$('print').addEventListener('click',()=>print());
$('customList').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b)return;custom.splice(Number(b.dataset.del),1);save('ww_custom',custom);loadCustom();});
$('backup').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({settings,custom},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='wood-work-pro-backup.json';a.click();URL.revokeObjectURL(a.href);});
$('restore').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(d.settings)settings={...defaults,...d.settings};if(Array.isArray(d.custom))custom=d.custom;save('ww_settings',settings);save('ww_custom',custom);loadSettings();loadCustom();toast('بیک اپ بحال ہوگیا');}catch{toast('بیک اپ فائل درست نہیں')}e.target.value='';});
loadSettings();loadCustom();

// Build marker: web assets are copied into www before Capacitor sync.
