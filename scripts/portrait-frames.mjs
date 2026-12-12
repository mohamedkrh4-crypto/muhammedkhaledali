import {chromium} from 'playwright';
const BASE=process.env.BASE||'http://localhost:4198/';
const b=await chromium.launch();
const filters=p=>p.evaluate(()=>{const i=document.querySelector('.hero__portrait img');const s=getComputedStyle(i);return {src:i.currentSrc.split('/').pop(),filter:s.filter,rest:getComputedStyle(document.documentElement).getPropertyValue('--portrait-rest').trim(),box:(({width,height})=>({width,height}))(i.getBoundingClientRect())}});
try{
  const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
  await p.goto(BASE,{waitUntil:'networkidle'});await p.waitForTimeout(1400);
  console.log('ink-rest',JSON.stringify(await filters(p)));
  await p.screenshot({path:'/downloads/portrait-ink-rest-1440.png'});
  await p.locator('.hero__portrait').screenshot({path:'/downloads/portrait-ink-rest-plate.png'});
  await p.locator('.hero__portrait').hover();
  await p.waitForTimeout(600);
  console.log('ink-hover',JSON.stringify(await filters(p)));
  await p.locator('.hero__portrait').screenshot({path:'/downloads/portrait-ink-hover-plate.png'});
  await p.screenshot({path:'/downloads/portrait-ink-hover-1440.png'});
  await p.close();

  for (const build of ['clean','pixel','ink-pixel']) {
    const q=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
    await q.goto(`${BASE}?portrait=${build}`,{waitUntil:'networkidle'});await q.waitForTimeout(900);
    console.log(build,JSON.stringify(await filters(q)));
    await q.locator('.hero__portrait').screenshot({path:`/downloads/portrait-${build}-plate.png`});
    await q.close();
  }

  const t=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await t.goto(BASE,{waitUntil:'networkidle'});await t.waitForTimeout(1400);
  console.log('touch',JSON.stringify(await filters(t)));
  await t.locator('.hero__portrait').screenshot({path:'/downloads/portrait-ink-touch-plate.png'});
  await t.screenshot({path:'/downloads/portrait-ink-touch-390.png'});
  await t.close();
} finally { await b.close(); }
