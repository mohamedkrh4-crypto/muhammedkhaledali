import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
const grab=t=>{execFileSync('xwd',['-root','-display',process.env.DISPLAY,'-out','/tmp/root.xwd']);execFileSync('/opt/instinct/media/bin/ffmpeg',['-loglevel','error','-y','-i','/tmp/root.xwd','-frames:v','1',`/downloads/${t}.png`])};
const b=await chromium.launch({headless:false,args:['--window-size=1440,940','--window-position=0,0']});
const p=await b.newPage({viewport:{width:1440,height:900}});
await p.goto('https://muhammedkhaledali.pages.dev/',{waitUntil:'networkidle'});await p.waitForTimeout(1800);
console.log('layers', await p.evaluate(()=>document.querySelectorAll('.hero__stroke').length));
for(let i=0;i<9;i++){await p.mouse.move(150+i*45,300,{steps:2});}
await p.waitForTimeout(70);
console.log('state', JSON.stringify(await p.evaluate(()=>({ink:getComputedStyle(document.querySelector('.hero')).getPropertyValue('--stroke-ink').trim(),scale:document.querySelector('#hero-stroke-map').getAttribute('scale'),sx:document.querySelector('.hero__stroke').style.getPropertyValue('--sx')}))));
await p.screenshot({path:'/downloads/live-stroke-name.png'});grab('live-stroke-name');
await b.close();
