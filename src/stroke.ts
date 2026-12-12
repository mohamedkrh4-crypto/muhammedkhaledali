/* The hero name and the line under it take a displaced outline: a red copy and a cyan copy
   a hair apart, both pushed through the same turbulence. Only a soft patch shows, and that
   patch trails the hand by roughly a hundred pixels and fades as it goes, which is what
   makes it read as liquid rather than as a blur. On a phone there is no hand to follow, so
   the name makes one gentle pass when it comes into view. Off when the system asks for
   less motion. */

const hero = document.querySelector<HTMLElement>(".hero");
const map = document.querySelector<SVGFEDisplacementMapElement>("#hero-stroke-map");
const noise = document.querySelector<SVGFETurbulenceElement>("#hero-stroke-noise");
const name = document.querySelector<HTMLElement>(".hero__name");
const lede = document.querySelector<HTMLElement>(".hero__lede");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const coarse = window.matchMedia("(pointer: coarse)");

const layers: HTMLElement[] = [];

/* Each copy is built from the element it copies, so the words, the wrapping and the
   baseline are the same by construction rather than by hand. */
function copyFor(host: HTMLElement | null) {
  if (!host) return;
  const content = host.innerHTML;
  host.classList.add("has-stroke");
  // Set in one place, on the element itself, so no other rule can move it: the copy has to
  // sit exactly over the words it copies or it reads as doubled text.
  host.style.position = "relative";
  for (const kind of ["red", "cyan"]) {
    const copy = document.createElement("div");
    copy.className = `${host.className} hero__stroke hero__stroke--${kind}`;
    copy.setAttribute("aria-hidden", "true");
    copy.innerHTML = content;
    copy.style.position = "absolute";
    copy.style.inset = "0";
    copy.style.margin = "0";
    copy.style.width = "100%";
    copy.style.maxWidth = "none";
    host.append(copy);
    layers.push(copy);
  }
}

copyFor(name);
/* The paragraph carries the same treatment, but off by default: at body size the patch
   doubles whole lines and reads as a printing fault rather than as an effect. One attribute
   on the document turns it on. */
if (document.documentElement.hasAttribute("data-stroke-paragraph")) copyFor(lede);

if (hero && map && noise && layers.length > 0) {
  let want = 0;
  let scale = 0;
  let ink = 0;
  let px = 0;
  let py = 0;
  let lx = 0;
  let ly = 0;
  let primed = false;
  let lastX = 0;
  let lastY = 0;
  let lastT = 0;
  let raf = 0;
  let pass: number | null = null;

  const paintPatch = () => {
    for (const layer of layers) {
      const box = layer.getBoundingClientRect();
      layer.style.setProperty("--sx", `${(lx - box.left).toFixed(0)}px`);
      layer.style.setProperty("--sy", `${(ly - box.top).toFixed(0)}px`);
      layer.style.setProperty("--sr", `${(140 + 150 * Math.min(1, scale / 18)).toFixed(0)}px`);
    }
  };

  const rest = () => {
    scale = 0;
    ink = 0;
    hero.style.setProperty("--stroke-ink", "0");
    hero.style.setProperty("--stroke-shift", "0px");
    map.setAttribute("scale", "0");
  };

  const frame = (now: number) => {
    raf = 0;
    if (pass !== null) {
      const t = Math.min(1, (now - pass) / 1700);
      want = Math.sin(Math.PI * t) * 18;
      if (t === 1) pass = null;
    } else {
      want *= 0.94;
    }
    scale += (want - scale) * 0.13;
    ink += (Math.min(1, scale / 7) - ink) * 0.18;
    // The lag: the patch eases toward the hand instead of sitting under it.
    lx += (px - lx) * 0.11;
    ly += (py - ly) * 0.11;
    hero.style.setProperty("--stroke-ink", ink.toFixed(3));
    hero.style.setProperty("--stroke-shift", `${(scale * 0.14).toFixed(2)}px`);
    map.setAttribute("scale", scale.toFixed(2));
    noise.setAttribute(
      "baseFrequency",
      `${(0.005 + scale * 0.0005).toFixed(5)} ${(0.015 + scale * 0.0011).toFixed(5)}`,
    );
    paintPatch();
    if (pass !== null || scale > 0.05 || ink > 0.006) raf = requestAnimationFrame(frame);
    else rest();
  };

  const start = () => {
    if (raf || reduced.matches) return;
    raf = requestAnimationFrame(frame);
  };

  if (coarse.matches) {
    if (name && !reduced.matches) {
      const view = new IntersectionObserver(([entry]) => {
        if (!entry?.isIntersecting || entry.intersectionRatio < 0.55) return;
        view.disconnect();
        const box = name.getBoundingClientRect();
        px = lx = box.left + box.width * 0.42;
        py = ly = box.top + box.height * 0.45;
        pass = performance.now();
        start();
      }, { threshold: 0.55 });
      view.observe(name);
    }
  } else {
    window.addEventListener("pointermove", (event) => {
      if (reduced.matches) return;
      const now = performance.now();
      const dt = Math.max(8, now - lastT);
      const distance = Math.hypot(event.clientX - lastX, event.clientY - lastY);
      lastX = event.clientX;
      lastY = event.clientY;
      lastT = now;
      px = event.clientX;
      py = event.clientY;
      if (!primed) {
        lx = px;
        ly = py;
        primed = true;
      }
      if (distance < 0.5) return;
      want = Math.min(24, (distance / dt) * 24);
      start();
    }, { passive: true });
  }

  reduced.addEventListener("change", () => {
    if (!reduced.matches) return;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    want = 0;
    pass = null;
    rest();
  });
}
