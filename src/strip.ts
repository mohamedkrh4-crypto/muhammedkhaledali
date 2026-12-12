/* The work section holds while the page scrolls and the row travels sideways through it,
   which is what the reference does. The hold's own height comes from the row's overflow, so
   the last card lands exactly as the hold ends and there is nothing left to scroll against.
   Where the hold cannot work (no sticky, reduced motion) the section is a plain sideways
   scroller, which is what the markup is before any script runs. */

const ARC_LIFT = 34;   // px a card at the edge of the screen rises
const ARC_TILT = 3.2;  // degrees a card at the edge of the screen turns

export function initStrip() {
  const section = document.querySelector<HTMLElement>(".strip");
  const pin = document.querySelector<HTMLElement>("[data-strip-pin]");
  const inner = document.querySelector<HTMLElement>(".strip__inner");
  const viewport = document.querySelector<HTMLElement>("[data-strip-viewport]");
  const track = document.querySelector<HTMLElement>("[data-strip-track]");
  if (!section || !pin || !inner || !viewport || !track) return;

  const cards = Array.from(track.children) as HTMLElement[];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const supported = CSS.supports("position", "sticky") && CSS.supports("height", "100svh");
  let travel = 0;
  let frame = 0;

  /* The name above the row waves one letter at a time. The letters are split here rather
     than written into the page, so the heading stays one readable string for a screen
     reader and for anyone without script. */
  const name = section.querySelector<HTMLElement>("[data-wave]");
  if (name) {
    const text = (name.textContent ?? "").trim().replace(/\s+/g, " ");
    name.setAttribute("aria-label", text);
    name.textContent = "";
    Array.from(text).forEach((ch, i) => {
      const span = document.createElement("span");
      span.className = "wave__l";
      span.style.setProperty("--i", String(i));
      span.setAttribute("aria-hidden", "true");
      span.textContent = ch === " " ? "\u00a0" : ch;
      name.append(span);
    });
  }

  const measure = () => {
    travel = Math.max(0, Math.round(track.scrollWidth - viewport.clientWidth));
    pin.style.height = `${Math.round(inner.getBoundingClientRect().height + travel)}px`;
  };

  /* The row's arc: a card near the middle of the screen sits flat, and the further out it
     is the higher and more tilted it rides, which is the curve the reference's row has. */
  const place = (progress: number) => {
    const half = viewport.clientWidth / 2;
    track.style.transform = `translate3d(${-Math.round(progress * travel)}px, 0, 0)`;
    for (const card of cards) {
      const centre = card.offsetLeft + card.offsetWidth / 2 - progress * travel;
      const t = Math.max(-1, Math.min(1, (centre - half) / half));
      const lift = -Math.pow(Math.abs(t), 1.7) * ARC_LIFT;
      card.style.transform = `translate3d(0, ${lift.toFixed(2)}px, 0) rotate(${(t * ARC_TILT).toFixed(2)}deg)`;
    }
  };

  const render = () => {
    frame = 0;
    if (travel <= 0) {
      place(0);
      return;
    }
    const rect = pin.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, -rect.top / travel));
    place(progress);
  };

  const onScroll = () => {
    if (frame === 0) frame = requestAnimationFrame(render);
  };

  const enable = () => {
    section.dataset.pin = "on";
    measure();
    render();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", measure);
  };

  const disable = () => {
    section.dataset.pin = "off";
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", measure);
    pin.style.height = "";
    track.style.transform = "";
    for (const card of cards) card.style.transform = "";
  };

  /* Arrow keys on the row move the page through the hold, so the row is reachable by
     keyboard the same way a scroll reaches it. */
  viewport.addEventListener("keydown", (event) => {
    if (section.dataset.pin !== "on" || travel <= 0) return;
    const step = travel / Math.max(1, cards.length - 1);
    if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollBy({ top: step, behavior: "smooth" });
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollBy({ top: -step, behavior: "smooth" });
    }
  });

  /* The wave only runs while the section is on screen: a phone is not asked to animate a
     name nobody is looking at. */
  new IntersectionObserver(
    (entries) => {
      section.classList.toggle("is-paused", !entries.some((entry) => entry.isIntersecting));
    },
    { rootMargin: "0px" },
  ).observe(pin);

  const apply = () => {
    if (reduce.matches || !supported) disable();
    else enable();
  };

  reduce.addEventListener("change", apply);
  apply();

  /* A late webfont or a changed card width changes the row's travel, so the hold is
     measured again once the page has settled. */
  addEventListener("load", () => {
    if (section.dataset.pin === "on") {
      measure();
      render();
    }
  });
}
