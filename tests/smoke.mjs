import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)];
assert.equal(scripts.length, 1, 'The app should have one inline script');
new vm.Script(scripts[0][1], { filename: 'index.html:inline-script' });
console.log('PASS frontend JavaScript parses');

const neededUi = [
  'data-page="home"', 'data-page="chat"', 'data-page="writer"',
  'data-page="coding"', 'data-page="media"', 'data-page="data"',
  'data-page="tiktok"', 'data-page="tools"', 'data-page="settings"',
  'function localReply()', 'function saveApi()', 'function testApi()',
  'function ttCalcPerf()', 'function ttScoreFyp()', 'function ttGrowth()',
  'function ttProduce()', 'function ttMoney()'
];
for (const token of neededUi) assert.ok(html.includes(token), 'Missing UI hook: ' + token);
console.log('PASS all navigation routes and visible handlers exist');

class FakeElement {
  constructor(id='') {
    this.id = id;
    this.value = '';
    this.textContent = '';
    this.dataset = {};
    this.classList = { toggle() {} };
    this.children = [];
    this._innerHTML = '';
  }
  appendChild(el) { this.children.push(el); return el; }
  set innerHTML(value) {
    this._innerHTML = String(value);
    const re = /<(textarea|input|div|h2|span|p)[^>]*\bid="([^"]+)"[^>]*>/gi;
    let match;
    while ((match = re.exec(this._innerHTML))) {
      if (!elements.has(match[2])) elements.set(match[2], new FakeElement(match[2]));
    }
  }
  get innerHTML() { return this._innerHTML; }
}
const elements = new Map();
for (const id of ['cards','apiStatus','title','subtitle','home','workspace','worktitle','worktag','workbody']) {
  elements.set(id, new FakeElement(id));
}
const local = new Map([['mox-api-url','https://mox.test'],['mox-api-verified','true']]);
const requests = [];
const document = {
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, new FakeElement(id));
    return elements.get(id);
  },
  createElement() { return new FakeElement(); },
  querySelectorAll() { return []; },
  addEventListener() {}
};
const localStorage = {
  getItem(k) { return local.has(k) ? local.get(k) : null; },
  setItem(k,v) { local.set(k, String(v)); },
  removeItem(k) { local.delete(k); }
};
async function fakeFetch(url, options={}) {
  requests.push({url:String(url), options});
  if (String(url).includes('/health')) {
    return new Response(JSON.stringify({ok:true,service:'MOX AI API',version:'0.1.0',aiConfigured:true}), {status:200,headers:{'Content-Type':'application/json'}});
  }
  if (String(url).includes('/v1/ai/chat')) {
    const body = JSON.parse(options.body || '{}');
    assert.ok(body.message && body.message.length > 0, 'AI message should not be empty');
    return new Response(JSON.stringify({ok:true,answer:'MOX TEST RESPONSE',model:'openai/gpt-oss-120b'}), {status:200,headers:{'Content-Type':'application/json'}});
  }
  if (String(url).includes('/v1/tools/calculate')) {
    const b = JSON.parse(options.body);
    const value = b.op==='+'?b.a+b.b:b.op==='-'?b.a-b.b:b.op==='*'?b.a*b.b:b.a/b.b;
    return new Response(JSON.stringify({ok:true,value}), {status:200,headers:{'Content-Type':'application/json'}});
  }
  throw new Error('Unexpected frontend fetch: '+url);
}
const context = {
  document, localStorage, window:{scrollTo(){}}, fetch:fakeFetch,
  AbortController, setTimeout, clearTimeout, Response, URL,
  navigator:{clipboard:{writeText:async()=>{}}},
  console
};
vm.createContext(context);
vm.runInContext(scripts[0][1], context, {filename:'mox-frontend.js'});
assert.equal(document.getElementById('cards').children.length, 8, 'All eight module cards should render');
assert.match(document.getElementById('apiStatus').innerHTML, /API aktif/, 'Saved verified API should show connected status');
console.log('PASS dashboard cards and initial API state');

// Test chat, writer, coding, media and data modules invoke the live AI endpoint.
for (const page of ['chat','writer','coding','media','data']) {
  context.openPage(page);
  document.getElementById('prompt').value = 'Test input for ' + page;
  if (document.getElementById('kind')) document.getElementById('kind').value = 'test';
  await context.localReply();
  assert.match(document.getElementById('result').textContent, /MOX TEST RESPONSE/, page + ' should show AI response');
}
assert.equal(requests.filter(x=>x.url.includes('/v1/ai/chat')).length, 5, 'All five text modules should call the AI endpoint');
console.log('PASS Chat, Writer, Coding, Media brief and Data Analyst call AI');

// Settings: saved URL is displayed and health test is successful.
context.openPage('settings');
assert.equal(document.getElementById('apiurl').value, 'https://mox.test');
await context.testApi();
assert.match(document.getElementById('result').textContent, /AI configured: Ya/);
assert.equal(local.get('mox-api-verified'), 'true');
console.log('PASS Settings URL persistence and health test');

// Calculator.
context.openPage('tools');
document.getElementById('a').value = '12';
document.getElementById('b').value = '5';
await context.calc('+');
assert.match(document.getElementById('result').textContent, /17/);
console.log('PASS calculator uses API result');

// TikTok tools: five interactive result generators.
context.openPage('tiktok');
context.ttShow('perf');
for (const [id,value] of [['ttviews','1000'],['ttlikes','100'],['ttcomments','20'],['ttshares','30'],['ttfollowers','500']]) document.getElementById(id).value=value;
context.ttCalcPerf();
assert.match(document.getElementById('ttresult').textContent, /Engagement rate by views: 15.00%/);

context.ttShow('fyp');
document.getElementById('ttidea').value='Roamer rotation guide';
for (const id of ['tttrend','tthook','ttret','ttunique']) document.getElementById(id).value='4';
context.ttScoreFyp();
assert.match(document.getElementById('ttresult').textContent, /SKOR KESIAPAN IDE: 80\/100/);

context.ttShow('growth');
document.getElementById('ttniche').value='MLBB Roamer';
context.ttGrowth();
assert.match(document.getElementById('ttresult').textContent, /STRATEGI 30 HARI/);

context.ttShow('produce');
document.getElementById('tttopic').value='Rotasi roamer';
context.ttProduce();
assert.match(document.getElementById('ttresult').textContent, /BRIEF PRODUKSI/);

context.ttShow('money');
document.getElementById('ttfollowersm').value='1500';
context.ttMoney();
assert.match(document.getElementById('ttresult').textContent, /PETA MONETISASI/);
console.log('PASS all five TikTok interactive tools');

const workerSource = fs.readFileSync(new URL('../api/worker.js', import.meta.url), 'utf8');
const workerModuleUrl = 'data:text/javascript;base64,' + Buffer.from(workerSource).toString('base64');
const worker = (await import(workerModuleUrl)).default;
const env = {AI_API_URL:'https://groq.test/openai/v1/chat/completions',AI_API_KEY:'unit-test-secret',AI_MODEL:'openai/gpt-oss-120b'};
const request = (path, method='GET', body) => new Request('https://mox.test'+path, {
  method,
  headers: body ? {'Content-Type':'application/json'} : {},
  body: body ? JSON.stringify(body) : undefined
});
let response = await worker.fetch(request('/health'), env);
let data = await response.json();
assert.equal(response.status,200); assert.equal(data.ok,true); assert.equal(data.aiConfigured,true);
assert.equal(response.headers.get('Access-Control-Allow-Origin'),'*');
console.log('PASS worker health and CORS');

response = await worker.fetch(request('/health'),'{}');
data = await response.json();
assert.equal(data.aiConfigured,false);
console.log('PASS unconfigured health state');

response = await worker.fetch(request('/v1/tools/calculate','POST',{a:12,b:5,op:'*'}),env);
data=await response.json();assert.equal(data.value,60);
response = await worker.fetch(request('/v1/tools/calculate','POST',{a:5,b:0,op:'/'}),env);
assert.equal(response.status,400);
console.log('PASS calculator API and validation');

response = await worker.fetch(request('/v1/text/outline','POST',{topic:'Test',brief:'Example'}),env);
data=await response.json();assert.equal(data.ok,true);assert.ok(data.outline.length>=3);
response = await worker.fetch(request('/v1/text/outline','POST',{}),env);
assert.equal(response.status,400);
console.log('PASS outline route and validation');

response = await worker.fetch(request('/v1/tiktok/metrics','POST',{views:1000,likes:100,comments:20,shares:30}),env);
data=await response.json();assert.equal(data.engagementRate,15);
response = await worker.fetch(request('/v1/tiktok/metrics','POST',{views:-1,likes:0,comments:0,shares:0}),env);
assert.equal(response.status,400);
console.log('PASS TikTok metrics route and validation');

response = await worker.fetch(request('/v1/ai/chat','POST',{message:'  ' }),env);
assert.equal(response.status,400);
response = await worker.fetch(request('/v1/ai/chat','POST',{message:'test'}),{});
assert.equal(response.status,503);
const originalFetch=globalThis.fetch;
try {
  globalThis.fetch=async (url,options)=>{
    assert.equal(url,env.AI_API_URL);
    assert.equal(options.headers.Authorization,'Bearer '+env.AI_API_KEY);
    const body=JSON.parse(options.body);
    assert.equal(body.model,env.AI_MODEL);
    return new Response(JSON.stringify({choices:[{message:{content:'MOX GROQ INTEGRATION OK'}}]}),{status:200,headers:{'Content-Type':'application/json'}});
  };
  response=await worker.fetch(request('/v1/ai/chat','POST',{message:'Say hello'}),env);
  data=await response.json();assert.equal(response.status,200);assert.equal(data.answer,'MOX GROQ INTEGRATION OK');
} finally { globalThis.fetch=originalFetch; }
console.log('PASS Groq proxy request, secret forwarding and response parsing');

response = await worker.fetch(request('/not-found'),env);
assert.equal(response.status,404);
console.log('PASS unknown route returns 404');
console.log('ALL MOX AI SMOKE TESTS PASSED');
