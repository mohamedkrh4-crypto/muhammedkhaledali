import {chromium} from 'playwright';
const b=await chromium.launch();
const m=(p)=>p.evaluate(()=>{const r=(el)=>el?el.getBoundingClientRect():null;const hero=document.querySelector('.hero');const plate=document.querySelector('.hero__portrait-plate');const meta=document.querySelector('.hero__meta');const left=document.querySelector('.hero__text');
 const kids=[...document.querySelectorAll('.hero__text > *')].map(e=>({k:e.className.toString().split(' ')[0],top:Math.round(r(e).top),bottom:Math.round(r(e).bottom)}));
 return {vh:innerHeight,scrollY:Math.round(scrollY),heroH:Math.round(r(hero).height),plate:{w:Math.round(r(plate).width),h:Math.round(r(plate).height),top:Math.round(r(plate).top),bottom:Math.round(r(plate).bottom)},aspect:+(r(plate).width/r(plate).height).toFixed(3),statsBottom:Math.round(r(meta).bottom),leftKids:kids,theme:document.documentElement.dataset.theme};});
for(const [w,h,tag] of [[1440,720,'720'],[1440,900,'900']]){
  const p=await b.newPage({viewport:{width:w,height:h},colorScheme:'dark'});
  await p.goto(process.env.LOCAL,{waitUntil:'networkidle'});await p.waitForTimeout(1400);
  console.log(tag,'scroll0',JSON.stringify(await m(p)));
  await p.screenshot({path:`/downloads/hero2-1440x${tag}-scroll0.png`});
  await p.locator('.hero__portrait-plate').screenshot({path:`/downloads/hero2-plate-${tag}.png`});
  if(tag==='720'){
    await p.evaluate(()=>window.scrollTo(0,Math.round(document.querySelector('.hero__portrait-plate').getBoundingClientRect().top+scrollY-120)));
    await p.waitForTimeout(800);
    console.log(tag,'scrolled',JSON.stringify(await m(p)));
    await p.screenshot({path:'/downloads/hero2-1440x720-scrolled.png'});
  }
  await p.close();
}
// the two states of the plate at 1:1, dark page
const p=await b.newPage({viewport:{width:1440,height:900},colorScheme:'dark',deviceScaleFactor:2});
await p.goto(process.env.LOCAL,{waitUntil:'networkidle'});await p.waitForTimeout(1200);
const plate=p.locator('.hero__portrait-plate');
await plate.screenshot({path:'/downloads/hero2-rest-pixel.png'});
await plate.hover();await p.waitForTimeout(900);
console.log('hover-op',await p.evaluate(()=>getComputedStyle(document.querySelector('.hero__portrait-warm')).opacity));
await plate.screenshot({path:'/downloads/hero2-hover-clean.png'});
await p.screenshot({path:'/downloads/hero2-1440x900-hover.png'});
await b.close();
