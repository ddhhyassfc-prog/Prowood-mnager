const endpoint = 'http://127.0.0.1:9222/json';
const response = await fetch(endpoint);
if (!response.ok) throw new Error(`Chrome DevTools endpoint unavailable: ${response.status}`);
const targets = await response.json();
const target = targets.find(item => item.type === 'page' && item.webSocketDebuggerUrl);
if (!target) throw new Error('Android WebView page target not found');
const socket = new WebSocket(target.webSocketDebuggerUrl);
let nextId = 0;
const pending = new Map();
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
  const page = await evaluate(`({title:document.title,ready:document.readyState,calculate:!!document.querySelector('#calculate'),width:document.querySelector('#width')?.value})`);
  if (page?.title !== 'Wood Work Pro' || !page.calculate || page.ready !== 'complete') throw new Error('Wood Work Pro WebView did not finish loading its calculator UI');
  const calculation = await evaluate(`new Promise(resolve=>{document.querySelector('#calculate').click();setTimeout(()=>resolve({resultsVisible:!document.querySelector('#results').classList.contains('hidden'),cutRows:document.querySelectorAll('#cutList tr').length,sheets:document.querySelector('#sheetCount').textContent.trim(),cost:document.querySelector('#totalCost').textContent.trim()}),500)})`);
  if (!calculation?.resultsVisible || calculation.cutRows < 1 || !Number.isInteger(Number.parseInt(calculation.sheets, 10)) || Number.parseInt(calculation.sheets, 10) < 1 || !calculation.cost.startsWith('Rs.')) throw new Error('Kitchen calculation did not render valid sheet and cutting results: ' + JSON.stringify(calculation));
  const depths = await evaluate(`(()=>{const p=document.querySelector('#projectType'),d=document.querySelector('#depth');p.value='wardrobe';p.dispatchEvent(new Event('change',{bubbles:true}));const wardrobe=d.value;p.value='kitchen';p.dispatchEvent(new Event('change',{bubbles:true}));return {wardrobe,kitchen:d.value}})()`);
  if (depths.wardrobe !== '18' || depths.kitchen !== '12') throw new Error('Automatic project depth defaults failed: ' + JSON.stringify(depths));
  console.log('Android WebView smoke test passed:', JSON.stringify({title:page.title,calculation,depths}));
} finally {
  socket.close();
}
