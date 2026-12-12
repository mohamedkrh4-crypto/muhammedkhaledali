import {chromium} from 'playwright';
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:720},colorScheme:'dark'});
await p.goto('http://localhost:4206/',{waitUntil:'networkidle'});
await p.locator('#work').scrollIntoViewIfNeeded();
await p.mouse.move(5,5);
await p.waitForTimeout(600);
const probe=await p.evaluate(async ()=>{
  const v=document.querySelector('[data-strip-viewport]');
  const before=v.scrollLeft;
  v.scrollLeft = before + 60;
  const afterSet=v.scrollLeft;
  await new Promise(r=>setTimeout(r,500));
  const afterWait=v.scrollLeft;
  const cs=getComputedStyle(v);
  return {before,afterSet,afterWait,behavior:cs.scrollBehavior,overflowX:cs.overflowX,snap:cs.scrollSnapType,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,
    rect:(()=>{const r=v.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),h:Math.round(r.height)};})()};
});
console.log(JSON.stringify(probe,null,1));
await b.close();
