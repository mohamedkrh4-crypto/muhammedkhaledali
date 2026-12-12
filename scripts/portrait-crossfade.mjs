import {chromium} from 'playwright';
import {mkdirSync, readdirSync} from 'node:fs';
const BASE=process.env.BASE||'http://localhost:4198/';
mkdirSync('/tmp/cfvid',{recursive:true});
for (const f of readdirSync('/tmp/cfvid')) await import('node:fs/promises').then(fs=>fs.rm('/tmp/cfvid/'+f));
const b=await chromium.launch();
try{
  const ctx=await b.newContext({viewport:{width:1200,height:900},recordVideo:{dir:'/tmp/cfvid',size:{width:1200,height:900}}});
  const p=await ctx.newPage();
  await p.goto(BASE,{waitUntil:'networkidle'});await p.waitForTimeout(1000);
  const plate=p.locator('.hero__portrait-plate');
  await plate.scrollIntoViewIfNeeded();await p.waitForTimeout(900);
  const box=await plate.boundingBox();
  console.log('metric',await p.locator('[data-metric="css"]').innerText(),'box',JSON.stringify(box));
  const t0=Date.now();const mark=()=>((Date.now()-t0)/1000).toFixed(2);
  console.log('hover-at',mark());
  await plate.hover();
  await p.waitForTimeout(1600);
  console.log('unhover-at',mark());
  await p.mouse.move(40,120);
  await p.waitForTimeout(1600);
  console.log('end',mark());
  await ctx.close();
} finally { await b.close(); }
console.log(readdirSync('/tmp/cfvid'));
