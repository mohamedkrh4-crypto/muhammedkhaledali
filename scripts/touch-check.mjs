import {chromium} from 'playwright';
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,colorScheme:'light'});
const p=await ctx.newPage();
await p.goto('http://localhost:4206/',{waitUntil:'networkidle'});
await p.waitForTimeout(1000);
// craft section
await p.locator('#craft').scrollIntoViewIfNeeded();
await p.waitForTimeout(1200);
await p.screenshot({path:'/downloads/touch-craft.png'});
const craft=await p.evaluate(()=>{
  const pins=document.querySelectorAll('.pin-spacer').length;
  const stack=document.querySelector('.stack');
  const rail=document.querySelector('.rail');
  const r=stack?.getBoundingClientRect(); const rr=rail?.getBoundingClientRect();
  const cards=[...document.querySelectorAll('.stack .card')].map(c=>{const b=c.getBoundingClientRect();return {id:c.id,w:Math.round(b.width),h:Math.round(b.height),display:getComputedStyle(c).display};});
  return {pins,stack:r?{w:Math.round(r.width),h:Math.round(r.height)}:null,rail:rr?{w:Math.round(rr.width),h:Math.round(rr.height)}:null,cards};
});
console.log('craft', JSON.stringify(craft));
// rail tap
const before=await p.evaluate(()=>scrollY);
await p.locator('.rail button[data-decision="c-motion"]').tap();
await p.waitForTimeout(1400);
const after=await p.evaluate(()=>({y:scrollY,active:document.querySelector('.rail button[aria-current="true"], .rail button.is-active')?.textContent ?? null, cardTop:Math.round(document.getElementById('c-motion').getBoundingClientRect().top)}));
console.log('rail tap', JSON.stringify({before,after}));
await p.screenshot({path:'/downloads/touch-craft-railtap.png'});
// call card
await p.locator('#contact').scrollIntoViewIfNeeded();
await p.waitForTimeout(800);
await p.locator('.call-launch').tap();
await p.waitForTimeout(1200);
const dlg=await p.evaluate(()=>{const d=document.querySelector('.call-dialog');return {open:d.open,rect:(()=>{const r=d.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};})()};});
console.log('call dialog', JSON.stringify(dlg));
await p.screenshot({path:'/downloads/touch-call.png'});
await p.close(); await ctx.close(); await b.close();
