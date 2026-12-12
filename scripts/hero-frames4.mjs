import {chromium} from 'playwright';
const b=await chromium.launch();
for(const scheme of ['dark','light']){
  const p=await b.newPage({viewport:{width:1440,height:720},colorScheme:scheme,deviceScaleFactor:2});
  await p.goto(process.env.LOCAL,{waitUntil:'networkidle'});await p.waitForTimeout(1300);
  await p.screenshot({path:`/downloads/hero4-${scheme}-1440x720.png`});
  const plate=p.locator('.hero__portrait-plate');
  await plate.screenshot({path:`/downloads/hero4-${scheme}-rest.png`});
  await plate.hover();await p.waitForTimeout(900);
  console.log(scheme,'op',await p.evaluate(()=>[getComputedStyle(document.querySelector('.hero__portrait-warm')).opacity,getComputedStyle(document.querySelector('.hero__portrait picture')).opacity].join('/')));
  await plate.screenshot({path:`/downloads/hero4-${scheme}-hover.png`});
  // a 1:1 crop of the hair edge on this ground
  const box=await plate.boundingBox();
  await p.screenshot({path:`/downloads/hero4-${scheme}-edge.png`,clip:{x:box.x+box.width*0.22,y:box.y+8,width:200,height:200}});
  await p.close();
}
await b.close();
