import {chromium} from 'playwright';
const BASE=process.env.BASE||'http://localhost:4198/';
const b=await chromium.launch();
try{
  const p=await b.newPage({viewport:{width:1200,height:900},deviceScaleFactor:2});
  await p.goto(BASE,{waitUntil:'networkidle'});await p.waitForTimeout(1000);
  const plate=p.locator('.hero__portrait-plate');
  await plate.scrollIntoViewIfNeeded();await p.waitForTimeout(1200);
  // hold the ramp at fixed opacities so each frame is the real composited plate at that step
  await p.evaluate(()=>{const w=document.querySelector('.hero__portrait-warm');w.style.transition='none';});
  const steps=[0,0.08,0.18,0.32,0.48,0.64,0.80,0.92,1];
  let i=0;
  for(const o of steps){await p.evaluate(v=>{document.querySelector('.hero__portrait-warm').style.opacity=String(v);},o);await p.waitForTimeout(120);await plate.screenshot({path:`/tmp/ramp-${String(i++).padStart(2,'0')}.png`});}
  for(const o of [0.85,0.66,0.46,0.28,0.14,0.04,0]){await p.evaluate(v=>{document.querySelector('.hero__portrait-warm').style.opacity=String(v);},o);await p.waitForTimeout(120);await plate.screenshot({path:`/tmp/ramp-${String(i++).padStart(2,'0')}.png`});}
  console.log('frames',i);
  // and the untouched states, as the page itself gives them
  await p.evaluate(()=>{document.querySelector('.hero__portrait-warm').style.cssText='';});
  await plate.screenshot({path:'/tmp/ramp-rest.png'});
  await plate.hover();await p.waitForTimeout(700);
  console.log('hover-op',await p.evaluate(()=>getComputedStyle(document.querySelector('.hero__portrait-warm')).opacity));
  await plate.screenshot({path:'/tmp/ramp-hover.png'});
} finally {await b.close();}
