import {chromium} from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:720},colorScheme:'dark'});
await p.goto(process.env.LOCAL,{waitUntil:'networkidle'});await p.waitForTimeout(1000);
const rows=await p.evaluate(()=>[...document.querySelector('.hero').children].map(el=>{const cs=getComputedStyle(el);const r=el.getBoundingClientRect();return `${el.tagName.toLowerCase()} gc=${cs.gridColumn} gr=${cs.gridRow} pos=${cs.position} rect=${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`;}));
console.log(rows.join('\n'));
await b.close();
