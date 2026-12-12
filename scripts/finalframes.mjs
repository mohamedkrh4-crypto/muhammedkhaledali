import {chromium} from 'playwright';
const url='http://localhost:4206/';
const b=await chromium.launch();

// desktop, both tones
for(const [tag,scheme] of [['dark','dark'],['paper','light']]){
  const p=await b.newPage({viewport:{width:1440,height:720},colorScheme:scheme,deviceScaleFactor:2});
  await p.goto(url,{waitUntil:'networkidle'});
  await p.waitForTimeout(1800);
  await p.screenshot({path:`/downloads/final-1440-${tag}.png`});
  const plate=p.locator('.hero__portrait-plate');
  await plate.screenshot({path:`/downloads/final-plate-${tag}.png`});
  if(tag==='dark'){
    await plate.hover(); await p.waitForTimeout(900);
    await p.screenshot({path:'/downloads/final-hover-on.png'});
    await p.mouse.move(10,10); await p.waitForTimeout(900);
    await p.screenshot({path:'/downloads/final-hover-off.png'});
  }
  const m=await p.evaluate(()=>{const i=document.querySelector('.hero__portrait picture img');return {src:i.currentSrc.split('/').pop(),theme:document.documentElement.dataset.theme};});
  console.log('1440',tag,JSON.stringify(m));
  await p.close();
}

// phone, touch, paper tone
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3,colorScheme:'light'});
const p=await ctx.newPage();
await p.goto(url,{waitUntil:'networkidle'});
await p.waitForTimeout(1800);
await p.screenshot({path:'/downloads/final-390-paper.png'});
const plate=p.locator('.hero__portrait-plate');
await plate.screenshot({path:'/downloads/final-390-plate-rest.png'});
const hoverNone=await p.evaluate(()=>matchMedia('(hover: none)').matches);
await plate.tap();
await p.waitForTimeout(900);
await plate.screenshot({path:'/downloads/final-390-plate-tap.png'});
await p.screenshot({path:'/downloads/final-390-paper-tap.png'});
const after=await p.evaluate(()=>{
  const f=document.querySelector('.hero__portrait');
  return {revealed:f.classList.contains('is-revealed'),pressed:document.querySelector('.hero__portrait-plate').getAttribute('aria-pressed'),src:document.querySelector('.hero__portrait picture img').currentSrc.split('/').pop()};
});
console.log('390 hover-none',hoverNone,'after tap',JSON.stringify(after));
// a tap elsewhere puts it back
await p.tap('body',{position:{x:20,y:700}});
await p.waitForTimeout(900);
const back=await p.evaluate(()=>document.querySelector('.hero__portrait').classList.contains('is-revealed'));
console.log('390 after tapping away, revealed =',back);
await p.close();
await ctx.close();
await b.close();
