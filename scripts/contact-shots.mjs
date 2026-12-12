import { chromium } from "playwright";
const b = await chromium.launch();
for (const [w, h, name] of [[1440, 900, "contact-desktop"], [390, 844, "contact-phone"]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto("http://localhost:4173/", { waitUntil: "networkidle" });
  await p.waitForTimeout(1300);
  await p.evaluate(() => document.querySelector("#contact").scrollIntoView({ block: "center" }));
  await p.waitForTimeout(900);
  await p.screenshot({ path: "/downloads/" + name + ".png" });
  await p.close();
}
await b.close();
console.log("ok");
