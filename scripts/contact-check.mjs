import {chromium} from 'playwright';
const b=await chromium.launch();
for(const [w,h] of [[1440,720],[390,844]]){
  const p=await b.newPage({viewport:{width:w,height:h},colorScheme:'dark',deviceScaleFactor:2});
  await p.goto('http://localhost:4204/',{waitUntil:'networkidle'});await p.waitForTimeout(1500);
  const target=await p.evaluate(()=>document.getElementById('contact').offsetTop+4);
  for(let i=0;i<40;i++){const y=await p.evaluate(()=>window.scrollY);if(y>=target-60)break;await p.mouse.wheel(0,900);await p.waitForTimeout(260);}
  await p.waitForTimeout(1500);
  const m=await p.evaluate(()=>{
    const sec=document.getElementById('contact');const sb=sec.getBoundingClientRect();
    const img=document.querySelector('.call-dial img');
    const cs=img?getComputedStyle(img):null;
    return {contactH:Math.round(sb.height),y:window.scrollY,
      avatar:img?{src:img.currentSrc.split('/').pop(),filter:cs.filter,border:cs.borderTopColor,bg:cs.backgroundColor}:null,
      hidden:document.querySelector('.call-launch').hidden};
  });
  await p.screenshot({path:`/downloads/contact-back-${w}.png`});
  await p.locator('.call-launch').click();await p.waitForTimeout(700);
  await p.screenshot({path:`/downloads/contact-dialog-${w}.png`});
  const d=await p.evaluate(()=>{const img=document.querySelector('.call-intro img');const cs=getComputedStyle(img);return {open:document.querySelector('.call-dialog').open,src:img.currentSrc.split('/').pop(),filter:cs.filter};});
  console.log(w,JSON.stringify({m,d}));
  await p.close();
}
await b.close();
