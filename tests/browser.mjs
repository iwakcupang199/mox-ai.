import { createServer } from 'node:http';
import fs from 'node:fs';
import { chromium } from 'playwright';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const server = createServer((req,res) => {
  if (req.url === '/' || req.url.startsWith('/?')) {
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
    res.end(html);
  } else {
    res.writeHead(404); res.end('not found');
  }
});
await new Promise(resolve => server.listen(4173, '127.0.0.1', resolve));

const browser = await chromium.launch({headless:true,args:['--no-sandbox']});
const page = await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});

await page.route('**/api-mock/**', async route => {
  const url=route.request().url();
  if(url.includes('/health')) {
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,service:'MOX AI API',version:'0.1.0',aiConfigured:true})});
  }
  if(url.includes('/v1/ai/chat')) {
    const body=JSON.parse(route.request().postData()||'{}');
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,answer:'MOX AI BROWSER TEST OK — '+body.message,model:'openai/gpt-oss-120b'})});
  }
  if(url.includes('/v1/tools/calculate')) {
    const body=JSON.parse(route.request().postData()||'{}');
    const value=body.op==='+'?body.a+body.b:body.op==='-'?body.a-body.b:body.op==='*'?body.a*body.b:body.a/body.b;
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,value})});
  }
  return route.fulfill({status:404,contentType:'application/json',body:JSON.stringify({ok:false,error:'mock route not found'})});
});

await page.addInitScript(() => {
  localStorage.setItem('mox-api-url', location.origin+'/api-mock');
  localStorage.setItem('mox-api-verified','true');
});
await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
await page.screenshot({path:'artifacts/01-dashboard-mobile.png',fullPage:true});
if(!(await page.locator('#apiStatus').innerText()).includes('API aktif'))throw new Error('Dashboard API status is not active');
console.log('PASS browser: dashboard loads and connected status appears');

for(const [route,text] of [
  ['chat','Hello from chat'],
  ['writer','Write a short caption'],
  ['coding','Review this JavaScript function'],
  ['media','Storyboard a 30-second gaming clip'],
  ['data','Analyze these three monthly revenue values: 10, 12, 15']
]) {
  await page.locator('[data-page="'+route+'"]').click();
  await page.locator('#prompt').fill(text);
  await page.locator('button[onclick="localReply()"]').click();
  await page.locator('#result').getByText(/MOX AI BROWSER TEST OK/).waitFor({timeout:5000});
}
await page.screenshot({path:'artifacts/02-ai-chat-mobile.png',fullPage:true});
console.log('PASS browser: Chat, Writer, Coding, Media and Data forms submit and render AI responses');

await page.locator('[data-page="settings"]').click();
await page.locator('#apiurl').waitFor();
await page.locator('button[onclick="testApi()"]').click();
await page.locator('#result').getByText(/AI configured: Ya/).waitFor({timeout:5000});
await page.screenshot({path:'artifacts/03-settings-mobile.png',fullPage:true});
console.log('PASS browser: Settings reads saved URL and health test result');

await page.locator('[data-page="tools"]').click();
await page.locator('#a').fill('12');
await page.locator('#b').fill('5');
await page.locator('button[onclick="calc(\\'+\\')"]').click();
await page.locator('#result').getByText('17').waitFor({timeout:5000});
console.log('PASS browser: calculator button returns the expected result');

await page.locator('[data-page="tiktok"]').click();
await page.getByRole('button',{name:'Buka analisis'}).click();
await page.locator('#ttviews').fill('1000');
await page.locator('#ttlikes').fill('100');
await page.locator('#ttcomments').fill('20');
await page.locator('#ttshares').fill('30');
await page.getByRole('button',{name:'Hitung performa'}).click();
await page.locator('#ttresult').getByText(/15.00%/).waitFor({timeout:5000});

await page.getByRole('button',{name:'Nilai ide'}).click();
await page.locator('#ttidea').fill('Roamer rotation guide');
for(const id of ['tttrend','tthook','ttret','ttunique'])await page.locator('#'+id).fill('4');
await page.getByRole('button',{name:'Nilai peluang'}).click();
await page.locator('#ttresult').getByText(/80\/100/).waitFor({timeout:5000});

await page.getByRole('button',{name:'Buat strategi'}).click();
await page.locator('#ttniche').fill('MLBB Roamer');
await page.getByRole('button',{name:'Susun strategi 30 hari'}).click();
await page.locator('#ttresult').getByText(/STRATEGI 30 HARI/).waitFor({timeout:5000});

await page.getByRole('button',{name:'Buat konten'}).click();
await page.locator('#tttopic').fill('Rotasi roamer');
await page.getByRole('button',{name:'Buat brief konten'}).click();
await page.locator('#ttresult').getByText(/BRIEF PRODUKSI/).waitFor({timeout:5000});

await page.getByRole('button',{name:'Rencana monetisasi'}).click();
await page.locator('#ttfollowersm').fill('1500');
await page.getByRole('button',{name:'Buat peta monetisasi'}).click();
await page.locator('#ttresult').getByText(/PETA MONETISASI/).waitFor({timeout:5000});
await page.screenshot({path:'artifacts/04-tiktok-manager-mobile.png',fullPage:true});
console.log('PASS browser: all five TikTok tools are interactive');

if(errors.length)throw new Error('Browser console/page errors: '+errors.join(' | '));
console.log('PASS browser: no JavaScript page errors or console errors');

await browser.close();
await new Promise(resolve=>server.close(resolve));
console.log('ALL MOBILE BROWSER TESTS PASSED; screenshots saved in artifacts/');
