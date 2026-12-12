import {chromium} from 'playwright';
const b=await chromium.launch();
for(const [q,scheme] of [['?portrait=pixel','dark'],['?portrait=pixel','light'],['','dark'],['','light']]){
  const p=await b.newPage({viewport:{width:1440,height:720},colorScheme:scheme,deviceScaleFactor:1});
  await p.goto('http://localhost:4206/'+q,{waitUntil:'networkidle'});
  await p.waitForTimeout(1200);
  const m=await p.evaluate(()=>({src:document.querySelector('.hero__portrait picture img').currentSrc.split('/').pop(),theme:document.documentElement.dataset.theme,warm:document.querySelector('.hero__portrait-warm img').getAttribute('src').split('/').pop()}));
  console.log(q||'(default)',scheme,JSON.stringify(m));
  await p.close();
}
await b.close();
