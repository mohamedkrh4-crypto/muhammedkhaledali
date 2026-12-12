import {chromium} from 'playwright';
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3,colorScheme:'light'});
const p=await ctx.newPage();
await p.goto('http://localhost:4206/',{waitUntil:'networkidle'});
await p.waitForTimeout(600);
await p.locator('#craft .section-head').scrollIntoViewIfNeeded();
await p.waitForTimeout(400);
await p.locator('#craft .section-head').screenshot({path:'/downloads/mobile-head-craft.png'});
await p.locator('#work .section-head').scrollIntoViewIfNeeded();
await p.waitForTimeout(400);
await p.locator('#work .section-head').screenshot({path:'/downloads/mobile-head-work.png'});
const boxes=await p.evaluate(()=>{
  const out=[];
  for(const id of ['work','craft']){
    const h=document.querySelector('#'+id+' .section-head');
    const t=h.querySelector('h2').getBoundingClientRect();
    const q=h.querySelector('p').getBoundingClientRect();
    out.push({id,head:{w:Math.round(h.getBoundingClientRect().width)},title:{x:Math.round(t.x),w:Math.round(t.width),h:Math.round(t.height)},p:{x:Math.round(q.x),w:Math.round(q.width),right:Math.round(q.right)}});
  }
  return out;
});
console.log(JSON.stringify(boxes,null,1));
await p.close(); await ctx.close(); await b.close();
