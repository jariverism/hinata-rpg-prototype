// Real entry-point smoke test (Chromium + WebKit); run from repository root.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=process.cwd();
const server=http.createServer((req,res)=>{
  const relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '');
  let file=path.resolve(root,relative);
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
  if(!fs.existsSync(file)){res.writeHead(404).end();return}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
async function run(engine,name,url){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(30000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(url,{waitUntil:'load'});
  const endless=page.locator('[data-v15-mode="endless"]');
  await endless.waitFor();
  await page.waitForTimeout(250);
  assert.equal(await page.locator('header h1 small').textContent(),'Prototype 0.17','legacy patch must not overwrite release label');
  assert(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight),'mobile start must be scrollable');
  await endless.tap();
  const start=page.locator('[data-rogue-start]').last();
  await start.scrollIntoViewIfNeeded();await start.tap();
  await page.locator('.v15-mode-badge').waitFor();
  assert.match(await page.locator('.v15-mode-badge').textContent(),/無期限/);
  assert.equal(await page.locator('header h1 small').textContent(),'Prototype 0.17');
  assert.match(await page.locator('.rogue-runbox').textContent(),/経過/);
  const reward=page.locator('[data-rogue-up]');
  await reward.first().waitFor();
  const choices=await reward.evaluateAll(els=>els.map(el=>el.dataset.rogueUp));
  // Invoke the actual save button handler while the reward modal is open.
  await page.evaluate(()=>document.getElementById('saveBtn').click());
  await page.reload({waitUntil:'load'});
  await page.locator('#loadBtn').click();
  await reward.first().waitFor();
  assert.deepEqual(await reward.evaluateAll(els=>els.map(el=>el.dataset.rogueUp)),choices,'saved reward choices must survive reload');
  await reward.first().click();
  await page.waitForFunction(()=>!state.rogue.activeReward&&!state.rogue.rewardOpen);
  assert.equal(await page.evaluate(()=>state.rogue.upgrades.length),1,'one reward must apply exactly once');
  await page.evaluate(()=>document.getElementById('saveBtn').click());
  await page.reload({waitUntil:'load'});
  await page.locator('#loadBtn').click();
  await page.locator('.v16-finish-endless').waitFor();
  assert.equal(await page.evaluate(()=>state.rogue.upgrades.length),1,'claimed reward must not repeat');
  await page.locator('.v16-finish-endless').click();
  await page.locator('.rogue-result').waitFor();
  assert.match(await page.locator('.rogue-result').textContent(),/無期限戦記/);
  const meta=await page.evaluate(()=>JSON.parse(localStorage.getItem('hinataSangokushiRogueMetaV1')));
  assert.equal(meta.runs,1);assert(meta.total>0);
  await page.locator('#rogueAgain').click();
  await page.locator('[data-v15-mode="standard"].selected').waitFor();
  await page.locator('[data-rogue-start]').first().tap();
  await page.locator('[data-rogue-up]').first().click();
  await page.locator('.v15-convert-endless').waitFor();
  assert.equal(await page.evaluate(()=>state.rogue.mode),'standard');
  assert.match(await page.locator('.rogue-runbox').textContent(),/残り/);
  await page.locator('.v15-convert-endless').click();
  await page.locator('.v16-finish-endless').waitFor();
  assert.equal(await page.evaluate(()=>state.rogue.mode),'endless');
  const priorTurn=await page.evaluate(()=>state.turn);
  await page.evaluate(()=>window.endMonth());
  await page.locator('.r17-overlay[data-report-kind="month"]').waitFor();
  await page.locator('.r17-continue').waitFor();
  assert.match(await page.locator('.r17-results').textContent(),/他国の動き/);
  assert.equal(await page.evaluate(()=>state.turn),priorTurn+1);
  await page.locator('.r17-continue').click();
  assert.equal(await page.locator('.r17-overlay').count(),0);
  assert.deepEqual(errors,[],name+' uncaught browser errors');
  console.log(name+' ROGUE v0.16 mobile entry/reward/settlement smoke: PASS');
 }finally{await browser.close()}
}
(async()=>{try{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+server.address().port+'/sangokushi/rogue/';await run(chromium,'Chromium',url);await run(webkit,'WebKit',url)}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
