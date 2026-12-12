import {chromium} from 'playwright';
const b=await chromium.launch();
for(const scheme of ['dark','light']){
  const p=await b.newPage({viewport:{width:1440,height:720},colorScheme:scheme,deviceScaleFactor:2});
  await p.goto(process.env.LOCAL,{waitUntil:'networkidle'});await p.waitForTimeout(1200);
  const box=await p.locator('.hero__portrait-plate').boundingBox();
  const pad=60;
  const clip={x:Math.max(0,box.x-pad),y:Math.max(0,box.y-pad),width:box.width+pad*2,height:Math.min(720-(box.y-pad),box.height+pad*2)};
  await p.screenshot({path:`/downloads/corner-${scheme}-rest.png`,clip});
  await p.locator('.hero__portrait-plate').hover();await p.waitForTimeout(800);
  await p.screenshot({path:`/downloads/corner-${scheme}-hover.png`,clip});
  // sample: page ground outside the plate vs just inside its top-left corner
  const probe=await p.evaluate(({x,y})=>{
    return new Promise(res=>{
      const c=document.createElement('canvas');const img=document.querySelector('.hero__portrait img');
      res({imgSrc:img.currentSrc.split('/').pop()});
    });
  },{x:box.x,y:box.y});
  console.log(scheme,JSON.stringify({box,probe}));
  await p.close();
}
await b.close();
