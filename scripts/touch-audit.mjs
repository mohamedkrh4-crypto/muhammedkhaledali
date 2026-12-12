import {chromium} from 'playwright';
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,colorScheme:'light'});
const p=await ctx.newPage();
await p.goto('http://localhost:4206/',{waitUntil:'networkidle'});
await p.waitForTimeout(1200);
const shapes=await p.evaluate(()=>{
  const out=[];
  const pick=(sel)=>{const el=document.querySelector(sel); if(!el) return {sel,missing:true};
    const cs=getComputedStyle(el); const r=el.getBoundingClientRect();
    return {sel,display:cs.display,visibility:cs.visibility,overflowX:cs.overflowX,w:Math.round(r.width),h:Math.round(r.height)};};
  for(const sel of ['[data-strip-track]','#studies','.craft__rail','#craft .rail','[data-craft-rail]','[data-deck]','.deck','#contact .call','.call__card']) out.push(pick(sel));
  return out;
});
console.log(JSON.stringify(shapes,null,1));
// call card: find the button that opens it
const buttons=await p.evaluate(()=>[...document.querySelectorAll('button,a[href="#contact"]')].map(el=>({text:(el.textContent||'').trim().slice(0,40),id:el.id,cls:el.className})));
console.log(JSON.stringify(buttons.slice(0,20)));
await p.close(); await ctx.close(); await b.close();
