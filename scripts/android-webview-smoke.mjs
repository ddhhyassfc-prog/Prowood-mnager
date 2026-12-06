const endpoint = 'http://127.0.0.1:9222/json';
const response = await fetch(endpoint);
if (!response.ok) throw new Error(`Chrome DevTools endpoint unavailable: ${response.status}`);
const targets = await response.json();
const target = targets.find(item => item.type === 'page' && item.webSocketDebuggerUrl && (item.url || '').includes('localhost')) || targets.find(item => item.type === 'page' && item.webSocketDebuggerUrl);
if (!target) throw new Error('Android WebView page target not found');
const socket = new WebSocket(target.webSocketDebuggerUrl);
let nextId = 0;
const pending = new Map();
const runtimeErrors = [];
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.exceptionThrown') runtimeErrors.push(message.params.exceptionDetails?.text || 'Runtime exception');
  if (message.method === 'Log.entryAdded' && message.params.entry?.level === 'error') runtimeErrors.push(message.params.entry.text);
});
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (!message.id || !pending.has(message.id)) return;
  const { resolve, reject, timer } = pending.get(message.id);
  clearTimeout(timer);
  pending.delete(message.id);
  if (message.error) reject(new Error(message.error.message));
  else if (message.result?.exceptionDetails) reject(new Error(message.result.exceptionDetails.text || 'WebView JavaScript evaluation failed'));
  else resolve(message.result?.result?.value);
});
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Timed out connecting to Android WebView DevTools')), 10000);
  socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
  socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Could not connect to Android WebView DevTools')); }, { once: true });
});
function command(method) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (pending.delete(id)) reject(new Error(`Timed out enabling ${method}`));
    }, 10000);
    pending.set(id, { resolve: () => resolve(), reject, timer });
    socket.send(JSON.stringify({ id, method }));
  });
}
function evaluate(expression) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (pending.delete(id)) reject(new Error('WebView evaluation timed out'));
    }, 10000);
    pending.set(id, { resolve, reject, timer });
    socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
  });
}
try {
  await command('Runtime.enable');
  await command('Log.enable');
  await new Promise(resolve => setTimeout(resolve, 1500));
  const page = await evaluate(`({title:document.title,ready:document.readyState,url:location.href,calculate:!!document.querySelector('#calculate'),width:document.querySelector('#width')?.value,body:(document.body?.innerText||'').slice(0,1200),scripts:[...document.scripts].map(s=>s.src||'inline')})`);
  if (page?.title !== 'Wood Work Pro' || !page.calculate || page.ready !== 'complete') throw new Error('Wood Work Pro WebView did not finish loading its calculator UI: ' + JSON.stringify({page,targets:targets.map(t=>({type:t.type,title:t.title,url:t.url})),runtimeErrors}));
  const calculation = await evaluate(`new Promise(resolve=>{document.querySelector('#calculate').click();setTimeout(()=>resolve({resultsVisible:!document.querySelector('#results').classList.contains('hidden'),cutRows:document.querySelectorAll('#cutList tr').length,sheets:document.querySelector('#sheetCount').textContent.trim(),cost:document.querySelector('#totalCost').textContent.trim()}),500)})`);
  if (!calculation?.resultsVisible || calculation.cutRows < 1 || !Number.isInteger(Number.parseInt(calculation.sheets, 10)) || Number.parseInt(calculation.sheets, 10) < 1 || !calculation.cost.startsWith('Rs.')) throw new Error('Kitchen calculation did not render valid sheet and cutting results: ' + JSON.stringify(calculation));
  const depths = await evaluate(`(()=>{const p=document.querySelector('#projectType'),d=document.querySelector('#depth');p.value='wardrobe';p.dispatchEvent(new Event('change',{bubbles:true}));const wardrobe=d.value;p.value='kitchen';p.dispatchEvent(new Event('change',{bubbles:true}));return {wardrobe,kitchen:d.value}})()`);
  if (depths.wardrobe !== '18' || depths.kitchen !== '12') throw new Error('Automatic project depth defaults failed: ' + JSON.stringify(depths));
  const exports = await evaluate(`(async()=>{
    const $=id=>document.getElementById(id);
    $('billNumber').value='SMOKE-560';
    $('customerName').value='CI Customer';
    window.confirm=()=>true;
    const downloads=[];
    const originalClick=HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click=function(){downloads.push({name:this.download,href:this.href});};
    const originalToDataURL=HTMLCanvasElement.prototype.toDataURL;
    const imageCalls=[];
    HTMLCanvasElement.prototype.toDataURL=function(type){imageCalls.push({type,width:this.width,height:this.height});return 'data:'+type+';base64,dGVzdA==';};
    let pdfHtml='';
    window.WoodWorkPrinter={printHtml:async payload=>{pdfHtml=payload.html;}};
    try {
      $('billPng').click();
      $('billJpg').click();
      $('billPdf').click();
      await new Promise(resolve=>setTimeout(resolve,250));
    } finally {
      HTMLAnchorElement.prototype.click=originalClick;
      HTMLCanvasElement.prototype.toDataURL=originalToDataURL;
    }
    return {
      imageCalls,
      downloads:downloads.map(d=>d.name),
      pdfCaptured:pdfHtml.length>0,
      pdfHasColumns:['سامان','سائز / پیمائش','تعداد'].every(v=>pdfHtml.includes(v)),
      pdfHasFinancials:/Rs\\.|Total Cost|کل لاگت/.test(pdfHtml)
    };
  })()`);
  if (exports.imageCalls.length !== 2 || exports.imageCalls[0].type !== 'image/png' || exports.imageCalls[1].type !== 'image/jpeg' || !exports.downloads.includes('wood-work-pro-customer-bill.png') || !exports.downloads.includes('wood-work-pro-customer-bill.jpg')) throw new Error('PNG/JPG bill export runtime checks failed: ' + JSON.stringify(exports));
  if (!exports.pdfCaptured || !exports.pdfHasColumns || exports.pdfHasFinancials) throw new Error('PDF customer bill runtime checks failed: ' + JSON.stringify(exports));
  console.log('Android WebView smoke test passed:', JSON.stringify({title:page.title,calculation,depths}));
} finally {
  socket.close();
}
