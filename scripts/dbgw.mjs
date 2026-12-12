import {chromium} from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:900},deviceScaleFactor:1});
await p.goto('http://localhost:4198/',{waitUntil:'networkidle'});await p.waitForTimeout(900);
const info=await p.evaluate(()=>{const w=document.querySelector('.hero__portrait-warm');const i=w?.querySelector('img');const cs=w?getComputedStyle(w):null;const ci=i?getComputedStyle(i):null;
 return {warm:w?JSON.stringify(w.getBoundingClientRect()):null,img:i?JSON.stringify(i.getBoundingClientRect()):null,complete:i?.complete,nat:i?.naturalWidth,src:i?.currentSrc,
 disp:cs?.display,vis:cs?.visibility,op:cs?.opacity,z:cs?.zIndex,pos:cs?.position,imgFilter:ci?.filter,imgDisp:ci?.display,plate:JSON.stringify(document.querySelector('.hero__portrait-plate').getBoundingClientRect()),warmStyleAttr:w?.getAttribute('style')};});
console.log(JSON.stringify(info,null,1));
await b.close();
