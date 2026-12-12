import {chromium} from 'playwright';
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1200,height:1000},deviceScaleFactor:2});
await p.goto('file:///tmp/portfolio-stroke2/compare.html');
await p.evaluate(()=>document.fonts.ready);
await p.waitForTimeout(500);
await p.locator('#sheet').screenshot({path:'/downloads/portrait-both-states.png'});
console.log('shot');
await b.close();
