import {chromium} from 'playwright';
const b=await chromium.launch();
for(const [w,h] of [[1440,900],[390,844]]){
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});
  await p.goto(process.env.LOCAL,{waitUntil:'networkidle'});await p.waitForTimeout(1000);
  // put the reader in the middle of the page, not on the hero: a middle section must be the bright one
  await p.evaluate(()=>{const s=document.getElementById('approach');window.scrollTo(0,s.offsetTop+120);});
  await p.waitForTimeout(700);
  const before=await p.evaluate(()=>({y:window.scrollY,href:location.href,hist:history.length}));
  await p.locator('.masthead__menu').click();
  await p.waitForTimeout(600);
  const state=await p.evaluate(()=>{
    const links=[...document.querySelectorAll('.site-menu__link')].map(a=>{
      const cs=getComputedStyle(a);
      return {t:a.textContent.trim().slice(0,22),active:a.classList.contains('is-active'),op:cs.opacity,tf:cs.transform};
    });
    return {open:document.querySelector('.site-menu').classList.contains('is-open'),htmlLock:document.documentElement.classList.contains('is-menu-open'),overflow:getComputedStyle(document.documentElement).overflow,links};
  });
  await p.screenshot({path:`/downloads/menu-current-${w}.png`});
  // hover a link that is NOT the current one
  const other=p.locator('.site-menu__link').nth(1);
  await other.hover();await p.waitForTimeout(400);
  const hoverState=await p.evaluate(()=>{
    const links=[...document.querySelectorAll('.site-menu__link')].map(a=>{
      const cs=getComputedStyle(a);
      return {t:a.textContent.trim().slice(0,22),active:a.classList.contains('is-active'),op:cs.opacity,tf:cs.transform};
    });
    return links;
  });
  await p.screenshot({path:`/downloads/menu-hover-${w}.png`});
  // does the page move behind the open menu?
  await p.mouse.wheel(0,700);await p.waitForTimeout(600);
  const lockedY=await p.evaluate(()=>window.scrollY);
  // press the current item
  await p.locator('.site-menu__link.is-active').first().click();
  await p.waitForTimeout(800);
  const after=await p.evaluate(()=>({open:document.querySelector('.site-menu').classList.contains('is-open'),y:window.scrollY,href:location.href,hist:history.length,overflow:getComputedStyle(document.documentElement).overflow}));
  console.log(w, JSON.stringify({before,state,hoverState,lockedY,after}));
  await p.close();
}
await b.close();
