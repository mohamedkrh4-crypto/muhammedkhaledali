import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
const grab=t=>{execFileSync('xwd',['-root','-display',process.env.DISPLAY,'-out','/tmp/root.xwd']);execFileSync('/opt/instinct/media/bin/ffmpeg',['-loglevel','error','-y','-i','/tmp/root.xwd','-frames:v','1',`/downloads/${t}.png`])};
const b=await chromium.launch({headless:false,args:['--window-size=1440,940','--window-position=0,0']});
const p=await b.newPage({viewport:{width:1440,height:900}});
await p.goto('http://localhost:4198/',{waitUntil:'networkidle'});await p.waitForTimeout(1400);
for(let i=0;i<12;i++){await p.mouse.move(240+i*70,300,{steps:2});}
await p.waitForTimeout(50);
console.log(JSON.stringify(await p.evaluate(()=>{const l=document.querySelector('.hero__stroke');const cs=getComputedStyle(l);const r=l.getBoundingClientRect();return {maskImage:cs.maskImage.slice(0,70),maskSize:cs.maskSize,maskMode:cs.maskMode,webkitMask:(cs.webkitMaskImage||'').slice(0,50),opacity:cs.opacity,rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]}})));
await p.evaluate(()=>{document.querySelectorAll('.hero__stroke').forEach(e=>{e.style.setProperty('-webkit-mask-image','linear-gradient(#000,#000)');e.style.setProperty('mask-image','linear-gradient(#000,#000)');});});
await p.waitForTimeout(150);
await p.screenshot({path:'/downloads/dbg-plainmask.png'});grab('dbg-plainmask');
await p.evaluate(()=>{document.querySelectorAll('.hero__stroke').forEach(e=>{e.style.setProperty('-webkit-mask-image','radial-gradient(circle 200px at 50% 50%, #000 0%, transparent 72%)');e.style.setProperty('mask-image','radial-gradient(circle 200px at 50% 50%, #000 0%, transparent 72%)');});});
await p.waitForTimeout(150);
await p.screenshot({path:'/downloads/dbg-centremask.png'});grab('dbg-centremask');
await b.close();
