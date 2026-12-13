'use strict';
// Serve only the generated files on an ephemeral loopback port.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict');
const pw = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const root = path.resolve(__dirname, '../public');
const dirs = fs.readdirSync(root, {recursive:true}).filter(f=>fs.statSync(path.join(root,f)).isFile());
const types = {'.html':'text/html;charset=utf-8','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png'};
const pages = dirs.filter(p=>p.endsWith('.html'));
const server = http.createServer((req,res)=>{
  const file = new URL(req.url,'http://localhost').pathname.slice(1) || 'index.html';
  if (!dirs.includes(file)) return res.writeHead(404).end();
  res.setHeader('Content-Type',types[path.extname(file)]||'text/plain');
  res.end(fs.readFileSync(path.join(root,file)));
});
const widths = [320,360,390,430,640,680,681,720,760,768,820,1024,1280,1440,1920];
const report = {pages,widths,runs:[]};
const selector = choice => '.ae-appearance [data-ae-choice="'+choice+'"]';

async function measure(browserType,home) {
  const browser=await (browserType==='chrome' ? pw.chromium.launch({channel:'chrome'}) : pw[browserType].launch());
  const failures=[];
  let count=0;
  try {
    const ctx=await browser.newContext({colorScheme:'light',reducedMotion:'reduce'});
    await ctx.route('**/*',r=>{
      if (r.request().url().startsWith(home)) return r.continue();
      failures.push('Unexpected non-local request');return r.abort();
    });
    const observe=p=>{
      p.on('pageerror',e=>failures.push(e.message));
      p.on('download',()=>failures.push('Theme change triggered a download'));
    };
    const p=await ctx.newPage();observe(p);
    const check=async(p,mode,theme)=>{
      await p.waitForFunction(([mode,theme])=>document.documentElement.dataset.aeTheme===theme &&
        document.documentElement.dataset.aeMode===mode,[mode,theme],{timeout:4500});
      assert.equal(await p.locator('.ae-appearance [aria-checked=true]').count(),1);
      assert.equal(await p.locator(selector(mode)).getAttribute('aria-checked'),'true');
      assert.equal(await p.evaluate(()=>document.documentElement.style.colorScheme), theme);
    };
    await p.goto(home);await check(p,'system','light');
    await p.emulateMedia({colorScheme:'dark'});await check(p,'system','dark');
    await p.locator(selector('system')).focus();
    await p.keyboard.press('ArrowRight');await check(p,'light','light');
    await p.keyboard.press('End');await check(p,'dark','dark');
    await p.emulateMedia({colorScheme:'light'});await check(p,'dark','dark');
    const q=await ctx.newPage();observe(q);await q.goto(home+'fieldbook.html');
    await check(q,'dark','dark');
    await p.click(selector('light'));await check(q,'light','light');await q.close();
    await p.click('[data-order="PO-102"]');await p.click(selector('dark'));
    assert.match(await p.innerText('#why'),/246/);
    for(const file of pages){
      await p.goto(home+file);
      await check(p,'dark','dark');
      const bg=[];
      for(const mode of ['light','dark']){
        await p.click(selector(mode));await check(p,mode,mode);
        await p.evaluate(()=>document.fonts.ready);
        bg.push(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor));
        for(const width of widths){
          await p.setViewportSize({width,height:width<700?820:940});
          await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
          const v=await p.evaluate(()=>{
            const box=document.querySelector('.ae-appearance').getBoundingClientRect();
            return {over:document.documentElement.scrollWidth-innerWidth,left:box.left,right:box.right,
              width:box.width,active:document.querySelector('.ae-appearance [aria-checked=true]').tabIndex};
          });
          assert(v.over<=1 && v.left>=0 && v.right<=width+1 && v.width>=90 && v.active===0,
            JSON.stringify({browserType,file,mode,width,v}));
          count++;
        }
      }
      assert.notEqual(bg[0],bg[1],file+' background is unchanged');
      await p.reload();await check(p,'dark','dark');
    }
    await p.click(selector('system'));await check(p,'system','light');
    const restricted=await ctx.newPage();observe(restricted);
    await restricted.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('disabled','SecurityError')}}));
    await restricted.goto(home);await restricted.click(selector('dark'));await check(restricted,'dark','dark');
    await restricted.close();await ctx.close();
    assert.deepEqual(failures,[]);
    const out={browser:browserType,version:browser.version(),layouts:count,persistence:true,keyboard:true,
      followSystem:true,crossTab:true,blockedStorage:true,errors:failures};
    console.log(JSON.stringify(out));report.runs.push(out);
  } finally {await browser.close()}
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try {
    for(const name of ['chrome','firefox','webkit'])await measure(name,'http://127.0.0.1:'+server.address().port+'/');
    if(process.env.AE_REPORT)fs.writeFileSync(process.env.AE_REPORT,JSON.stringify(report,null,2)+'\n');
  } finally {server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
