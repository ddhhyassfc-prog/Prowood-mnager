const $=id=>document.getElementById(id);
const defaults={rateLasani:6500,rateUv:8500,ratePress:2800,rateGola:1200,rateWood:700,rateHinge6:900,rateHinge7:1100,rateHingeOther:180,rateRunner:1200,sheetWidth:48,sheetLength:96,lasaniThickness:16,uvThickness:17,pressThickness:4,woodSize:'1 × 2.5 in',woodLength:10,golaLength:8};
let settings={...defaults,...JSON.parse(localStorage.getItem('ww_settings')||'{}')};
let custom=JSON.parse(localStorage.getItem('ww_custom')||'[]');
let customerRows=[];
const save=(key,val)=>localStorage.setItem(key,JSON.stringify(val));
const money=n=>'Rs. '+Math.round(n).toLocaleString('en-PK');
function toast(s){const t=$('toast');t.textContent=s;t.style.display='block';setTimeout(()=>t.style.display='none',2400)}
function loadSettings(){Object.keys(settings).forEach(k=>{if($(k))$(k).value=settings[k]});}
function saveSettings(){Object.keys(defaults).forEach(k=>{if($(k))settings[k]=$(k).type==='number'?Number($(k).value):$(k).value});save('ww_settings',settings);toast('Settings saved');}
function loadCustom(){ $('customList').innerHTML=custom.length?custom.map((x,i)=>'<div class="custom-item"><span>'+escapeHtml(x.name)+' — '+money(x.rate)+'</span><button data-del="'+i+'">Remove</button></div>').join():'<p class="hint">ابھی کوئی اضافی میٹریل نہیں۔</p>'; }
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function saveRates(){['rateLasani','rateUv','ratePress','rateGola','rateWood','rateHinge6','rateHinge7','rateHingeOther','rateRunner'].forEach(k=>settings[k]=Math.max(0,Number($(k).value)||0));save('ww_settings',settings);toast('Material rates saved');}
function addCustom(){let name=$('customName').value.trim(),rate=Number($('customRate').value);if(!name||!Number.isFinite(rate)||rate<0){toast('Enter a material name and a valid rate');return}custom.push({name,rate});save('ww_custom',custom);$('customName').value='';$('customRate').value='';loadCustom();toast('Material added')}
function calculate(){
 const type=$('cabinetType').value,mat=$('materialType').value,w=Number($('width').value),h=Number($('height').value),d=Number($('depth').value),s=Math.max(0,Math.floor(Number($('shelves').value)||0)),doors=Math.max(0,Math.floor(Number($('doors').value)||0)),drawers=Math.max(0,Math.floor(Number($('drawers').value)||0));
 if([w,h,d].some(v=>!Number.isFinite(v)||v<=0)||[w,h,d].some(v=>v>240)){toast('Enter valid width, height and depth values');return}
 const thick=mat==='lasani'?Number(settings.lasaniThickness):Number(settings.uvThickness),thickLabel=thick+'mm',parts=[];
 const add=(name,a,b,q,t=thickLabel)=>parts.push({name,size:a+' × '+b,q,t});
 // Side panels full height; top/bottom fit between sides.
 add('Side panel',h,d,2);
 add('Top and bottom panels',Math.max(1,w-2*thick/25.4),d,2);
 if(s)add('Shelf',Math.max(1,w-2*thick/25.4),d,s);
 if(type==='tall')add('Center support',Math.max(1,w-2*thick/25.4),d,1);
 if(Number($('back').value)>0)add('Back panel',w,h,1,Number($('back').value)+'mm press');
 const area=parts.reduce((sum,p)=>{const [a,b]=p.size.split(' × ').map(Number);return sum+a*b*p.q},0);
 const sheetArea=Number(settings.sheetWidth)*Number(settings.sheetLength),sheetCount=Math.ceil(area/sheetArea*1.18*10)/10;
 const sheetRounded=Math.ceil(sheetCount);
 const sheetRate=mat==='lasani'?settings.rateLasani:settings.rateUv;
 const backOn=Number($('back').value)>0;
 const backSheets=backOn?Math.ceil(w*h/sheetArea):0;
 const gola=$('gola').value==='yes'?Math.ceil((w/12)/(Number(settings.golaLength)||8)):0;
 // Quantity of timber is only a planning allowance when a patti hinge is selected.
 const wood=( $('hinge').value==='patti' && doors>0)?Math.ceil((doors*2*h/12+(s>0? w/12:0))/(Number(settings.woodLength)||10)):0;
 const hinge6=$('hinge').value==='patti'&&doors>0&&h<=72?Math.ceil(doors/3):0;
 const hinge7=$('hinge').value==='patti'&&doors>0&&h>72?Math.ceil(doors/3):0;
 const otherHinges=$('hinge').value==='patti'?0:doors*2;
 const runners=drawers;
 let total=sheetRounded*sheetRate+(backSheets?backSheets*settings.ratePress:0)+gola*settings.rateGola+wood*settings.rateWood+hinge6*settings.rateHinge6+hinge7*settings.rateHinge7+otherHinges*settings.rateHingeOther+runners*settings.rateRunner;
 $('sheetCount').textContent=sheetRounded+' sheets';$('golaCount').textContent=gola+' lengths';$('woodCount').textContent=wood+' lengths';$('totalCost').textContent=money(total);
 $('cutList').innerHTML=parts.map(p=>'<tr><td>'+p.name+'</td><td dir="ltr">'+p.size+'</td><td>'+p.q+'</td><td>'+p.t+'</td></tr>').join('');
 const hingeText=$('hinge').value==='patti'?'Patti hinge: '+hinge6+' × 6 ft stock (rough allowance: one per 3 doors)':'2D/3D hinges: '+otherHinges+' estimated pieces';
 const notes=['Board: '+(mat==='lasani'?'Lasani 16 mm':'UV 17 mm')+'.',hingeText,'Soft-close runners: '+runners+' pairs (one pair per drawer).','Gola: '+($('gola').value==='yes'?'Estimated '+gola+' stock lengths (rough estimate).':'Not included.'),'Timber is a rough allowance for patti hinges only; excluded for 2D/3D hinges.','Door and drawer-front panel sizes are not included; final design gaps are required.'];
 $('hardware').innerHTML=notes.map(x=>'<li>'+x+'</li>').join();
 customerRows=parts.map(p=>({name:p.name,size:p.size+' in / '+p.t,qty:p.q}));
 if(sheetRounded)customerRows.push({name:'4×8 sheet',size:'48 × 96 in',qty:sheetRounded});
 if(gola)customerRows.push({name:'PVC gola profile',size:(settings.golaLength||8)+' ft stock',qty:gola});
 if(wood)customerRows.push({name:'Timber 1×2.5 in',size:(settings.woodLength||10)+' ft stock',qty:wood});
 if(hinge6)customerRows.push({name:'Patti hinge · 6 ft',size:'6 ft',qty:hinge6});
 if(hinge7)customerRows.push({name:'Patti hinge · 7 ft',size:'7 ft',qty:hinge7});
 if(otherHinges)customerRows.push({name:'2D/3D hinges',size:'',qty:otherHinges});
 if(runners)customerRows.push({name:'Soft-close runners',size:'One pair per drawer',qty:runners});
 if(backOn)customerRows.push({name:'Press back panel',size:Number($('back').value)+'mm',qty:backSheets+' sheets'});
 $('calculationNote').textContent='Sheet quantity is an area-based estimate with 18% waste, not a nesting cut plan. Back panels, gola and hardware quantities may vary with the final design. Labour and miscellaneous materials are excluded.';
 $('results').classList.remove('hidden');$('results').scrollIntoView({behavior:'smooth',block:'start'});
}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.page').forEach(p=>p.classList.toggle('hidden',p.id!==b.dataset.tab));}));
$('calculate').addEventListener('click',calculate);$('billPdf').addEventListener('click',()=>exportCustomerBill('pdf'));$('billPng').addEventListener('click',()=>exportCustomerBill('png'));$('billJpg').addEventListener('click',()=>exportCustomerBill('jpg'));$('saveSettings').addEventListener('click',saveSettings);$('saveRates').addEventListener('click',saveRates);$('addCustom').addEventListener('click',addCustom);
$('customList').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b)return;custom.splice(Number(b.dataset.del),1);save('ww_custom',custom);loadCustom();});
$('backup').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({settings,custom},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='wood-work-pro-backup.json';a.click();URL.revokeObjectURL(a.href);});
$('restore').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(d.settings)settings={...defaults,...d.settings};if(Array.isArray(d.custom))custom=d.custom;save('ww_settings',settings);save('ww_custom',custom);loadSettings();loadCustom();toast('Backup restored');}catch{toast('Invalid backup file')}e.target.value='';});
loadSettings();loadCustom();


function exportCustomerBill(format){
 if(!customerRows.length){toast('Calculate materials first');return}
 const lang=$('billLanguage').value;
 const urNames={'Side panel':'سائیڈ پینل','Top and bottom panels':'اوپر اور نیچے','Shelf':'شیلف','Center support':'درمیانی سپورٹ','Back panel':'بیک شیٹ','4×8 sheet':'4×8 شیٹ','PVC gola profile':'PVC گولا پروفائل','Timber 1×2.5 in':'لکڑی 1×2.5 انچ','Patti hinge · 6 ft':'پٹی ہنج 6 فٹ','Patti hinge · 7 ft':'پٹی ہنج 7 فٹ','2D/3D hinges':'2D/3D ہنج','Soft-close runners':'سافٹ کلوز رنر','Press back panel':'پریس بیک شیٹ'};
 const title=lang==='ur'?'ووڈ ورک پرو — سامان کا بل':'Wood Work Pro — Customer Material List';
 const labels=lang==='ur'?['سامان','سائز / پیمائش','تعداد']:['Material','Size / Measurement','Quantity'];
 const rows=customerRows.map(r=>({name:lang==='ur'?(urNames[r.name]||r.name):r.name,size:r.size.replace('شیٹ','sheet').replace('اسٹاک','stock'),qty:r.qty}));
 if(format==='pdf'){
  const win=window.open('','_blank');if(!win){toast('Allow pop-ups to print the bill');return}
  const dir=lang==='ur'?'rtl':'ltr';
  win.document.write('<!doctype html><html lang="'+lang+'" dir="'+dir+'"><meta charset="utf-8"><title>'+title+'</title><style>body{font-family:Arial,sans-serif;padding:28px;color:#172b25}h2{text-align:center}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{border:1px solid #999;padding:10px;text-align:start}th{background:#edf3ef}@media print{button{display:none}}</style><h2>'+title+'</h2><table><thead><tr><th>'+labels[0]+'</th><th>'+labels[1]+'</th><th>'+labels[2]+'</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+escapeHtml(r.name)+'</td><td>'+escapeHtml(r.size)+'</td><td>'+escapeHtml(r.qty)+'</td></tr>').join('')+'</tbody></table><script>window.onload=function(){window.print()}<\/script></html>');
  win.document.close();return;
 }
 const scale=2,w=1100,rowH=52,h=170+rows.length*rowH,canvas=document.createElement('canvas');canvas.width=w*scale;canvas.height=h*scale;
 const ctx=canvas.getContext('2d');ctx.scale(scale,scale);ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.fillStyle='#183b32';ctx.font='bold 32px Arial';ctx.textAlign='center';ctx.fillText(title,w/2,55);
 const x=lang==='ur'?[850,500,170]:[170,550,930];ctx.fillStyle='#eaf1ed';ctx.fillRect(35,88,w-70,48);ctx.fillStyle='#183b32';ctx.font='bold 23px Arial';
 labels.forEach((v,i)=>ctx.fillText(v,x[i],120));ctx.font='21px Arial';
 rows.forEach((r,i)=>{const y=160+i*rowH;ctx.fillStyle=i%2?'#f4f7f5':'#fff';ctx.fillRect(35,y-25,w-70,rowH);ctx.fillStyle='#20312c';ctx.fillText(r.name,x[0],y);ctx.fillText(r.size,x[1],y);ctx.fillText(String(r.qty),x[2],y)});
 const link=document.createElement('a');link.download='wood-work-pro-customer-bill.'+format;link.href=canvas.toDataURL(format==='jpg'?'image/jpeg':'image/png',.94);link.click();
}

// Build marker: web assets are copied into www before Capacitor sync.

$('cabinetType').addEventListener('change',()=>{if($('cabinetType').value==='lower'||$('cabinetType').value==='upper')$('depth').value=12;});
