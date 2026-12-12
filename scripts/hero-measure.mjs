import {chromium} from 'playwright';
const b=await chromium.launch();
const measure=async(p)=>{
  return p.evaluate(()=>{
    const r=(el)=>el?el.getBoundingClientRect():null;
    const hero=document.querySelector('.hero');
    const plate=document.querySelector('.hero__portrait-plate')||document.querySelector('.hero__portrait picture');
    const stats=[...document.querySelectorAll('.hero__meta, .hero dl, .hero__stats, dl')].map(e=>({cls:e.className,r:r(e)}));
    const left=document.querySelector('.hero__text');
    const kids=[...document.querySelectorAll('.hero__text > *')].map(e=>({tag:e.tagName+'.'+String(e.className).split(' ')[0],top:Math.round(r(e).top),bottom:Math.round(r(e).bottom)}));
    return {vh:innerHeight, scrollY:Math.round(scrollY), heroH:Math.round(r(hero).height), heroTop:Math.round(r(hero).top),
      plate:{w:Math.round(r(plate).width),h:Math.round(r(plate).height),top:Math.round(r(plate).top),bottom:Math.round(r(plate).bottom)},
      plateAspect:+(r(plate).width/r(plate).height).toFixed(3),
      leftKids:kids, stats:stats.map(s=>({cls:String(s.cls).split(' ')[0],bottom:Math.round(s.r.bottom)})),
      theme:document.documentElement.dataset.theme, docH:Math.round(document.documentElement.scrollHeight)};
  });
};
for (const [name,url] of [['live','https://muhammedkhaledali.pages.dev/'],['local',process.env.LOCAL]]) {
  const p=await b.newPage({viewport:{width:1440,height:720},colorScheme:'dark'});
  await p.goto(url,{waitUntil:'networkidle'});await p.waitForTimeout(1500);
  console.log(name,'scroll0',JSON.stringify(await measure(p)));
  await p.screenshot({path:`/downloads/hero-${name}-1440x720-scroll0.png`});
  // scroll so the plate's lower half is on screen, as in his frame
  const target=await p.evaluate(()=>{const pl=document.querySelector('.hero__portrait-plate')||document.querySelector('.hero__portrait picture');const t=pl.getBoundingClientRect().top+scrollY;return Math.round(t-120);});
  await p.evaluate(y=>window.scrollTo(0,y),target);await p.waitForTimeout(900);
  console.log(name,'scrolled',JSON.stringify(await measure(p)));
  await p.screenshot({path:`/downloads/hero-${name}-1440x720-scrolled.png`});
  await p.setViewportSize({width:1440,height:900});await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(700);
  console.log(name,'1440x900',JSON.stringify(await measure(p)));
  await p.screenshot({path:`/downloads/hero-${name}-1440x900-scroll0.png`});
  await p.close();
}
await b.close();
