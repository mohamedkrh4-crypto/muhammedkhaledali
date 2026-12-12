import {chromium} from 'playwright';
const b=await chromium.launch();
for(const build of ['dotsa','dotsb']){
  for(const [w,h] of [[1440,720],[390,844]]){
    for(const scheme of ['dark','light']){
      const p=await b.newPage({viewport:{width:w,height:h},colorScheme:scheme,deviceScaleFactor:2});
      await p.goto('http://localhost:4206/?portrait='+build,{waitUntil:'networkidle'});
      await p.waitForTimeout(1600);
      const plate=p.locator('.hero__portrait-plate');
      await plate.screenshot({path:'/downloads/dots-'+build+'-'+w+'-'+scheme+'.png'});
      if(w===1440){
        await plate.hover();await p.waitForTimeout(900);
        await plate.screenshot({path:'/downloads/dots-'+build+'-'+w+'-'+scheme+'-hover.png'});
      }
      const m=await p.evaluate(()=>{const i=document.querySelector('.hero__portrait picture img');const c=getComputedStyle(i);return {src:i.currentSrc.split('/').pop(),filter:c.filter,w:Math.round(i.getBoundingClientRect().width)};});
      console.log(build,w,scheme,JSON.stringify(m));
      await p.close();
    }
  }
}
await b.close();
