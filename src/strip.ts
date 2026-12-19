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
  const captions = cards.map((card) => card.querySelector<HTMLElement>(".strip__caption"));

  /* The dock under the row. On a phone one card fills the width, so a caption inside the
     card would be cut by the edge of the screen; the dock carries the caption of the card
     in the middle instead, whole. Each card's caption is copied in once and all of them
     share one grid cell, so the dock is as tall as the longest caption at that width and
     nothing moves as the row travels. */
  const dock = section.querySelector<HTMLElement>("[data-strip-dock]");
  const dockItems = dock
    ? cards.map((card, index) => {
        const item = document.createElement("div");
        item.className = "strip__dock-item";
        const caption = captions[index];
        if (caption) item.innerHTML = caption.innerHTML;
        /* On a phone the caption is here rather than in the card, so this is where the
           card's link has to be for a finger to reach it: the caption someone is reading
           is also the way in. */
        const source = card.querySelector<HTMLAnchorElement>("a.strip__link");
        if (source) {
          const copy = document.createElement("a");
          copy.className = "strip__dock-link";
          copy.href = source.getAttribute("href") ?? "";
          const label = source.getAttribute("aria-label");
          if (label) copy.setAttribute("aria-label", label);
          copy.innerHTML = item.innerHTML;
          item.replaceChildren(copy);
        }
        dock.append(item);
        return item;
      })
    : [];

  const setDock = (index: number) => {
    dockItems.forEach((item, i) => item.classList.toggle("is-on", i === index));
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = matchMedia("(min-width: 48rem)");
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

  /* The name is one line at every width, so its size is measured rather than trusted to a
     clamp: if the letters are wider than the box they sit in, the type comes down until
     they are not. A rotation in the wave adds a pixel or two, so it stops just short. */
  const fitName = () => {
    if (!name) return;
    name.style.fontSize = "";
    const avail = name.clientWidth;
    const used = name.scrollWidth;
    /* Six percent of slack, so the line ends with air round it instead of touching the
       gutter, which is what made a fitted name look cut at the edge. */
    if (avail > 0 && used > avail * 0.94) {
      const size = parseFloat(getComputedStyle(name).fontSize);
      name.style.fontSize = `${Math.floor(size * (avail / used) * 0.94 * 100) / 100}px`;
    }
  };

  const measure = () => {
    fitName();
    travel = Math.max(0, Math.round(track.scrollWidth - viewport.clientWidth));
    pin.style.height = `${Math.round(inner.getBoundingClientRect().height + travel)}px`;
  };

  /* The row's arc: a card near the middle of the screen sits flat, and the further out it
     is the higher and more tilted it rides, which is the curve the reference's row has. */
  const place = (progress: number) => {
    const half = viewport.clientWidth / 2;
    const centres = cards.map((card) => card.offsetLeft + card.offsetWidth / 2 - progress * travel);
    track.style.transform = `translate3d(${-Math.round(progress * travel)}px, 0, 0)`;
    cards.forEach((card, index) => {
      const t = Math.max(-1, Math.min(1, (centres[index] - half) / half));
      const lift = -Math.pow(Math.abs(t), 1.7) * ARC_LIFT;
      card.style.transform = `translate3d(0, ${lift.toFixed(2)}px, 0) rotate(${(t * ARC_TILT).toFixed(2)}deg)`;

      /* Where two cards can be whole on the screen at once, a caption only shows while it
         is whole too, so no line of text is ever cut through its letters. */
      const caption = captions[index];
      if (!caption) return;
      const line = caption.querySelector<HTMLElement>(".strip__line");
      if (!wide.matches) {
        caption.style.opacity = "";
        if (line) line.style.opacity = "";
        return;
      }
      const box = caption.getBoundingClientRect();
      const whole = box.left >= -1 && box.right <= viewport.clientWidth + 1;
      /* The label stays: a card at the edge of the screen should still say which piece it
         is. Only the description dims while it is not whole. */
      caption.style.opacity = "1";
      if (line) line.style.opacity = whole ? "1" : "0.3";
    });

    /* On a phone the dock carries whichever card is nearest the middle of the screen. */
    if (!wide.matches && dockItems.length) {
      let nearest = 0;
      centres.forEach((centre, index) => {
        if (Math.abs(centre - half) < Math.abs(centres[nearest] - half)) nearest = index;
      });
      setDock(nearest);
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
    setDock(-1);
  };

  /* A tap opens a piece only when it was meant as one. The row travels as the page scrolls,
     so a finger that lands on a card to keep scrolling, or to stop a scroll already running,
     has not asked for anything: if it moved, or if the page scrolled while it was down, the
     click is dropped. A still tap opens, however long it is held. */
  const TAP_SLOP = 12;
  const SCROLL_SLOP = 4;
  let press: { x: number; y: number; scroll: number; moved: boolean; armed: boolean } | null = null;

  section.addEventListener(
    "pointerdown",
    (event) => {
      press = { x: event.clientX, y: event.clientY, scroll: scrollY, moved: false, armed: true };
    },
    { passive: true },
  );
  section.addEventListener(
    "pointermove",
    (event) => {
      if (!press) return;
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > TAP_SLOP) press.moved = true;
    },
    { passive: true },
  );
  section.addEventListener(
    "click",
    (event) => {
      const target = event.target as Element | null;
      if (!target?.closest("a.strip__link, a.strip__dock-link")) return;
      /* A click from the keyboard has no press behind it, and is always meant. */
      if (!press?.armed) return;
      press.armed = false;
      if (press.moved || Math.abs(scrollY - press.scroll) > SCROLL_SLOP) event.preventDefault();
    },
    { capture: true },
  );

  /* Tabbing to a card that is off the row brings the page to that card, so the piece
     someone tabbed to is the one in front of them rather than one they cannot see. */
  track.addEventListener("focusin", (event) => {
    if (section.dataset.pin !== "on" || travel <= 0) return;
    const card = (event.target as Element).closest(".strip__card");
    if (!card) return;
    const index = cards.indexOf(card as HTMLElement);
    if (index < 0) return;
    const progress = cards.length > 1 ? index / (cards.length - 1) : 0;
    scrollTo({ top: pin.getBoundingClientRect().top + scrollY + progress * travel, behavior: "smooth" });
  });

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
  document.fonts?.ready.then(() => {
    if (section.dataset.pin === "on") measure();
  });
}
