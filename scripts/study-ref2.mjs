import { chromium } from "playwright";
const URL = "https://ahmedrashwan.design/";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(URL, { waitUntil: "networkidle", timeout: 60000 });
await p.waitForTimeout(2500);
const out = {};
out.chapters = await p.evaluate(() => [...document.querySelectorAll(".slide")].map((el) => ({
  id: el.id, cls: el.className.replace(/\s+/g, "."), z: getComputedStyle(el).zIndex, op: getComputedStyle(el).opacity,
  heading: el.querySelector("h1,h2,h3")?.textContent.trim().replace(/\s+/g, " ").slice(0, 60),
  blocks: [...el.querySelectorAll("h2, h3, h4, p, li, a, button, img, canvas")].slice(0, 14).map((x) => `${x.tagName.toLowerCase()}${x.className ? "." + x.className.toString().split(" ")[0] : ""}`),
})));
out.active = async () => p.evaluate(() => document.querySelector(".slide.active")?.id ?? null);
// what does one wheel notch do
const seq = [];
for (let i = 0; i < 14; i++) {
  await p.mouse.move(700, 450);
  await p.mouse.wheel(0, 240);
  await p.waitForTimeout(900);
  seq.push(await p.evaluate(() => ({ a: document.querySelector(".slide.active")?.id ?? null, y: Math.round(scrollY) })));
  if (i === 2) await p.screenshot({ path: "/downloads/ref-wheel-3.png" });
  if (i === 6) await p.screenshot({ path: "/downloads/ref-wheel-7.png" });
}
out.wheelSeq = seq;
// transition durations on the slides themselves
out.slideTransition = await p.evaluate(() => {
  const s = getComputedStyle(document.querySelector(".slide"));
  return { transition: s.transitionProperty, duration: s.transitionDuration, easing: s.transitionTimingFunction, transform: s.transform };
});
out.navLinks = await p.evaluate(() => [...document.querySelectorAll(".site-nav a, .site-nav button")].map((a) => ({ tag: a.tagName.toLowerCase(), text: a.textContent.trim().slice(0, 30), href: a.getAttribute("href"), aria: a.getAttribute("aria-label") })));
out.cta = await p.evaluate(() => {
  const el = [...document.querySelectorAll("a,button")].find((x) => /Start a Project/i.test(x.textContent));
  if (!el) return null;
  const s = getComputedStyle(el);
  return { text: el.textContent.trim(), pad: s.padding, radius: s.borderRadius, bg: s.backgroundColor, color: s.color, border: s.border, font: s.fontSize + " " + s.fontFamily.split(",")[0], tracking: s.letterSpacing, transition: s.transitionDuration };
});
out.h1 = await p.evaluate(() => {
  const h = document.querySelector(".slide.active h1") || document.querySelector("h1");
  const s = getComputedStyle(h);
  return { text: h.textContent.trim().slice(0, 60), size: s.fontSize, weight: s.fontWeight, ls: s.letterSpacing, lh: s.lineHeight, transform: s.textTransform, family: s.fontFamily.split(",")[0], maxWidth: s.maxWidth };
});
out.grid = await p.evaluate(() => {
  const el = [...document.querySelectorAll("*")].find((x) => getComputedStyle(x).display === "grid" && getComputedStyle(x).gridTemplateColumns.split(" ").length > 2);
  if (!el) return null;
  const s = getComputedStyle(el);
  return { cls: el.className.toString().slice(0, 40), cols: s.gridTemplateColumns.split(" ").length, gap: s.gap, maxWidth: s.maxWidth };
});
console.log(JSON.stringify(out, null, 1));
await b.close();
