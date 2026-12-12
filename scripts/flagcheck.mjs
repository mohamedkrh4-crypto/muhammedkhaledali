import {chromium} from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},colorScheme:'dark',deviceScaleFactor:2});
for (const q of ['', '?portrait=ink']) {
  await p.goto((process.env.LOCAL||'http://localhost:4198/')+q,{waitUntil:'networkidle'});await p.waitForTimeout(900);
  const info=await p.evaluate(()=>({rest:document.querySelector('.hero__portrait img').currentSrc.split('/').pop(),warm:document.querySelector('.hero__portrait-warm img').currentSrc.split('/').pop(),inkFlag:document.documentElement.dataset.portraitInk!==undefined,restFilter:getComputedStyle(document.querySelector('.hero__portrait img')).filter,warmFilter:getComputedStyle(document.querySelector('.hero__portrait-warm img')).filter}));
  console.log(q||'default',JSON.stringify(info));
  if(q) { const pl=p.locator('.hero__portrait-plate'); await pl.hover(); await p.waitForTimeout(800); await pl.screenshot({path:'/downloads/hero2-inkflag-hover.png'}); }
}
await b.close();
