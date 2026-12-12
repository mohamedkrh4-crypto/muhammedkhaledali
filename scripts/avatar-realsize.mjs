import {chromium} from 'playwright';
const b=await chromium.launch();
for(const [w,h] of [[1440,720],[390,844]]){
  const p=await b.newPage({viewport:{width:w,height:h},colorScheme:'dark',deviceScaleFactor:2});
  await p.goto('http://localhost:4205/',{waitUntil:'networkidle'});await p.waitForTimeout(1500);
  const target=await p.evaluate(()=>document.getElementById('contact').offsetTop+4);
  for(let i=0;i<40;i++){const y=await p.evaluate(()=>window.scrollY);if(y>=target-60)break;await p.mouse.wheel(0,900);await p.waitForTimeout(240);}
  await p.waitForTimeout(1400);
  const chip=await p.locator('.call-dial').boundingBox();
  await p.screenshot({path:`/downloads/chip-${w}.png`,clip:{x:chip.x-20,y:chip.y-42,width:chip.width+64,height:chip.height+74}});
  await p.locator('.call-launch').click();await p.waitForTimeout(700);
  const av=await p.locator('.call-avatar').boundingBox();
  await p.screenshot({path:`/downloads/cardavatar-${w}.png`,clip:{x:av.x-14,y:av.y-14,width:av.width+28,height:av.height+28}});
  console.log(w,JSON.stringify({chip:Math.round(chip.width),av:Math.round(av.width)}));
  await p.close();
}
await b.close();
