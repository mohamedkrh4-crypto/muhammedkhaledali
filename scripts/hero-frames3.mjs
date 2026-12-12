import {chromium} from 'playwright';
const b=await chromium.launch();
const m=(p)=>p.evaluate(()=>{const r=(el)=>el.getBoundingClientRect();const fig=document.querySelector('.hero__portrait');const plate=document.querySelector('.hero__portrait-plate');const cap=fig.querySelector('figcaption');
 return {vh:innerHeight,heroH:Math.round(r(document.querySelector('.hero')).height),plate:{w:Math.round(r(plate).width),h:Math.round(r(plate).height),top:Math.round(r(plate).top),bottom:Math.round(r(plate).bottom)},caption:{top:Math.round(r(cap).top),bottom:Math.round(r(cap).bottom)},figureBottom:Math.round(r(fig).bottom),aspect:+(r(plate).width/r(plate).height).toFixed(3)};});
for(const [w,h,tag] of [[1440,720,'720'],[1440,900,'900']]){
  for(const scheme of ['dark','light']){
    const p=await b.newPage({viewport:{width:w,height:h},colorScheme:scheme});
    await p.goto(process.env.LOCAL,{waitUntil:'networkidle'});await p.waitForTimeout(1300);
    console.log(tag,scheme,JSON.stringify(await m(p)));
    await p.screenshot({path:`/downloads/hero3-${scheme}-1440x${tag}-scroll0.png`});
    const plate=p.locator('.hero__portrait-plate');
    await plate.screenshot({path:`/downloads/hero3-${scheme}-rest-pixel.png`});
    await plate.hover();await p.waitForTimeout(900);
    await plate.screenshot({path:`/downloads/hero3-${scheme}-hover-clean.png`});
    await p.close();
  }
}
await b.close();
