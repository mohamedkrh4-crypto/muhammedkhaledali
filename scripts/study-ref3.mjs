import { chromium } from "playwright";

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("https://ahmedrashwan.design/", { waitUntil: "networkidle", timeout: 60000 });
await p.waitForTimeout(2500);
const out = {};

const state = () =>
  p.evaluate(() => {
    const active = document.querySelector(".slide.active");
    const head = active?.querySelector("h1, h2");
    const bgOf = (el) => (el ? getComputedStyle(el).backgroundColor : null);
    return {
      active: active?.id ?? null,
      slideBg: bgOf(active),
      bodyBg: getComputedStyle(document.body).backgroundColor,
      headText: head?.textContent.trim().replace(/\s+/g, " ").slice(0, 40) ?? null,
      headColor: head ? getComputedStyle(head).color : null,
      visibleSlides: [...document.querySelectorAll(".slide")].filter((s) => +getComputedStyle(s).opacity > 0.5).map((s) => `${s.id}:${getComputedStyle(s).backgroundColor}`),
    };
  });

out.start = await state();

// how do chapters advance? try a few inputs and see what moves
const tryInput = async (label, fn) => {
  const before = (await state()).active;
  await fn();
  await p.waitForTimeout(1600);
  const after = (await state()).active;
  return { label, before, after, changed: before !== after };
};
out.inputs = [];
out.inputs.push(await tryInput("wheel 120", async () => { await p.mouse.move(700, 450); await p.mouse.wheel(0, 120); }));
out.inputs.push(await tryInput("wheel 900", async () => { await p.mouse.wheel(0, 900); }));
out.inputs.push(await tryInput("ArrowDown", async () => { await p.keyboard.press("ArrowDown"); }));
out.inputs.push(await tryInput("PageDown", async () => { await p.keyboard.press("PageDown"); }));
out.inputs.push(await tryInput("Space", async () => { await p.keyboard.press(" "); }));
out.inputs.push(await tryInput("wheel -900", async () => { await p.mouse.wheel(0, -900); }));

// walk forward with whichever input moved, recording each chapter
const walker = out.inputs.find((x) => x.changed)?.label ?? null;
out.walker = walker;
out.chapters = [];
for (let i = 0; i < 7; i++) {
  const s = await state();
  out.chapters.push(s);
  await p.screenshot({ path: `/downloads/refc-${i}.png` });
  if (walker === "wheel 900" || walker === "wheel 120") { await p.mouse.move(700, 450); await p.mouse.wheel(0, 900); }
  else if (walker === "ArrowDown") await p.keyboard.press("ArrowDown");
  else if (walker === "PageDown") await p.keyboard.press("PageDown");
  else if (walker === "Space") await p.keyboard.press(" ");
  else break;
  await p.waitForTimeout(1500);
}

// hover pass on text: what changes?
const probe = async (selector, index = 0) => {
  const box = await p.evaluate(
    ([sel, i]) => {
      const el = [...document.querySelectorAll(sel)][i];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.top < 0 || r.bottom > innerHeight) return null;
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    },
    [selector, index],
  );
  if (!box) return { selector, index, skipped: true };
  const snap = () =>
    p.evaluate(
      ([sel, i]) => {
        const el = [...document.querySelectorAll(sel)][i];
        const s = getComputedStyle(el);
        return {
          filter: s.filter,
          textShadow: s.textShadow,
          opacity: s.opacity,
          transform: s.transform,
          color: s.color,
          letterSpacing: s.letterSpacing,
          children: el.children.length,
          html: el.innerHTML.length,
        };
      },
      [selector, index],
    );
  const before = await snap();
  await p.mouse.move(box.x, box.y, { steps: 6 });
  await p.waitForTimeout(700);
  const after = await snap();
  const diff = Object.keys(before).filter((k) => before[k] !== after[k]).map((k) => `${k}: ${before[k]} -> ${after[k]}`);
  return { selector, index, changed: diff.length > 0, diff };
};

out.hover = [];
for (const sel of [".nav-section-link", ".nav-social-link", ".hero-contact-btn", ".filmstrip-title", ".filmstrip-card-link", ".aller-shimmer-btn", ".action-btn"]) {
  out.hover.push(await probe(sel, 0));
}

await b.close();
console.log(JSON.stringify(out, null, 1));
