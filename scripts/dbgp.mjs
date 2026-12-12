import {chromium} from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:900}});
await p.goto('http://localhost:4198/',{waitUntil:'networkidle'});await p.waitForTimeout(800);
const st=()=>p.evaluate(()=>{const f=document.querySelector('.hero__portrait');const w=document.querySelector('.hero__portrait-warm');
 return {htmlAttr:document.documentElement.dataset.portraitInk!==undefined, warmExists:!!w, op:w?getComputedStyle(w).opacity:null, tr:w?getComputedStyle(w).transitionDuration:null, hoverMatch:f.matches(':hover'), rect:w?JSON.stringify(w.getBoundingClientRect()):null}});
console.log('before',JSON.stringify(await st()));
await p.locator('.hero__portrait-plate').hover();await p.waitForTimeout(700);
console.log('after',JSON.stringify(await st()));
await b.close();
