import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
const grab=tag=>{execFileSync('xwd',['-root','-display',process.env.DISPLAY,'-out','/tmp/root.xwd']);execFileSync('/opt/instinct/media/bin/ffmpeg',['-loglevel','error','-y','-i','/tmp/root.xwd','-frames:v','1',`/downloads/${tag}.png`])};
const BASE=process.env.BASE||'http://localhost:4198/';
const b=await chromium.launch({headless:false,args:['--window-size=1440,940','--window-position=0,0']});
const state=p=>p.evaluate(()=>{const h=document.querySelector('.hero');const l=document.querySelector('.hero__stroke');return {ink:getComputedStyle(h).getPropertyValue('--stroke-ink').trim(),shift:getComputedStyle(h).getPropertyValue('--stroke-shift').trim(),scale:document.querySelector('#hero-stroke-map').getAttribute('scale'),sx:l.style.getPropertyValue('--sx'),sy:l.style.getPropertyValue('--sy'),sr:l.style.getPropertyValue('--sr')}});
try{
  const p=await b.newPage({viewport:{width:1440,height:900}});
  await p.goto(BASE,{waitUntil:'networkidle'});await p.waitForTimeout(1600);
  console.log('rest',JSON.stringify(await state(p)));
  await p.screenshot({path:'/downloads/s2-1440-rest.png'});grab('s2-1440-rest');
  // sweep right across the name and shoot while the patch is still behind the hand
  for(let i=0;i<9;i++){await p.mouse.move(150+i*45,300,{steps:2});}
  await p.waitForTimeout(70);
  console.log('name-move',JSON.stringify(await state(p)));
  await p.screenshot({path:'/downloads/s2-1440-name.png'});grab('s2-1440-name');
  await p.waitForTimeout(1500);
  // now across the paragraph under the name
  for(let i=0;i<7;i++){await p.mouse.move(160+i*50,470,{steps:2});}
  await p.waitForTimeout(70);
  console.log('lede-move',JSON.stringify(await state(p)));
  await p.screenshot({path:'/downloads/s2-1440-lede.png'});grab('s2-1440-lede');
  await p.waitForTimeout(1500);
  console.log('settled',JSON.stringify(await state(p)));
  await p.close();

  const t=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await t.goto(BASE,{waitUntil:'networkidle'});await t.waitForTimeout(600);
  console.log('phone-pass',JSON.stringify(await state(t)));
  await t.screenshot({path:'/downloads/s2-390-pass.png'});grab('s2-390-pass');
  await t.waitForTimeout(2200);
  console.log('phone-done',JSON.stringify(await state(t)));
  await t.close();

  const r=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await r.goto(BASE,{waitUntil:'networkidle'});await r.waitForTimeout(1200);
  for(let i=0;i<8;i++){await r.mouse.move(240+i*80,300,{steps:2});}
  await r.waitForTimeout(250);
  console.log('reduced',JSON.stringify(await state(r)));
  await r.close();
}finally{await b.close()}
