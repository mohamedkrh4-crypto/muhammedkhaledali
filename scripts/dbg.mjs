import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
const grab=t=>{execFileSync('xwd',['-root','-display',process.env.DISPLAY,'-out','/tmp/root.xwd']);execFileSync('/opt/instinct/media/bin/ffmpeg',['-loglevel','error','-y','-i','/tmp/root.xwd','-frames:v','1',`/downloads/${t}.png`])};
const b=await chromium.launch({headless:false,args:['--window-size=1440,940','--window-position=0,0']});
const p=await b.newPage({viewport:{width:1440,height:900}});
await p.goto('http://localhost:4198/',{waitUntil:'networkidle'});await p.waitForTimeout(1500);
for(let i=0;i<12;i++){await p.mouse.move(240+i*70,300,{steps:2});}
await p.waitForTimeout(60);
const info=await p.evaluate(()=>{
  const l=document.querySelector('.hero__stroke');
  const cs=getComputedStyle(l);
  const r=l.getBoundingClientRect();
  return {rect:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)},
    pos:cs.position, opacity:cs.opacity, filter:cs.filter, stroke:cs.webkitTextStroke||cs.getPropertyValue('-webkit-text-stroke'),
    maskImage:cs.maskImage.slice(0,90), sx:cs.getPropertyValue('--sx'), sy:cs.getPropertyValue('--sy'), sr:cs.getPropertyValue('--sr'),
    text:l.textContent.trim().slice(0,20), color:cs.color};
});
console.log(JSON.stringify(info));
await p.evaluate(()=>{document.querySelectorAll('.hero__stroke').forEach(el=>{el.style.maskImage='none';el.style.webkitMaskImage='none';el.style.opacity='1';});});
await p.waitForTimeout(200);
await p.screenshot({path:'/downloads/s2-dbg-nomask.png'});grab('s2-dbg-nomask');
await b.close();
