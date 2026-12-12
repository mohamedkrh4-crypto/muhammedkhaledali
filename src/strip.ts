/* The work strip moves on its own, stops when a pointer or a finger is on it, and can be
   dragged. It is a real horizontal scroller underneath: the script only advances
   scrollLeft, so a phone swipes it, a keyboard arrows it and a trackpad scrolls it, and
   nothing here fights the gesture people actually use. */

const SPEED = 28;          // px per second, slow enough to read a caption as it passes
const RESUME_AFTER = 2200; // ms of quiet after the last interaction before it moves again

export function initStrip() {
  const viewport = document.querySelector<HTMLElement>("[data-strip-viewport]");
  const track = document.querySelector<HTMLElement>("[data-strip-track]");
  if (!viewport || !track) return;

  const originals = Array.from(track.children) as HTMLElement[];
  if (originals.length === 0) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let duplicated = false;
  let paused = false;
  let dragging = false;
  let onScreen = false;
  let holdUntil = 0;
  let frame = 0;
  let last = 0;

  /* A second copy of the row makes the loop seamless: once the first copy has passed, the
     scroller is moved back by exactly one copy's travel and nothing jumps. The copy is
     hidden from assistive technology, so the row is announced once. */
  /* The travel of one copy is measured between the two copies' first cards, so the gap,
     the padding and any change of card width are already in the number. */
  const travel = () => {
    const second = track.children[originals.length] as HTMLElement | undefined;
    if (!second) return 0;
    return second.offsetLeft - originals[0].offsetLeft;
  };

  const duplicate = () => {
    if (duplicated) return;
    for (const card of originals) {
      const copy = card.cloneNode(true) as HTMLElement;
      copy.setAttribute("aria-hidden", "true");
      copy.querySelectorAll("img").forEach((img) => img.setAttribute("alt", ""));
      /* The copy is for the eye, not the keyboard: without this every piece would be a
         second tab stop with the same name. */
      copy.querySelectorAll("a, button").forEach((el) => el.setAttribute("tabindex", "-1"));
      track.append(copy);
    }
    duplicated = true;
  };

  const unduplicate = () => {
    if (!duplicated) return;
    Array.from(track.children).slice(originals.length).forEach((node) => node.remove());
    duplicated = false;
  };

  const wrap = () => {
    if (!duplicated) return;
    const span = travel();
    if (span <= 0) return;
    if (viewport.scrollLeft >= span) viewport.scrollLeft -= span;
    else if (viewport.scrollLeft < 0) viewport.scrollLeft += span;
  };

  /* A scroll offset is whole pixels, so a fraction of a pixel per frame would round away
     to nothing. The remainder is carried between frames and the whole pixels are spent. */
  let carry = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = last === 0 ? 16 : Math.min(64, now - last);
    last = now;
    if (reduce.matches || !onScreen || paused || dragging || now < holdUntil) return;
    carry += (SPEED * dt) / 1000;
    const whole = Math.floor(carry);
    if (whole > 0) {
      carry -= whole;
      viewport.scrollLeft += whole;
      wrap();
    }
  };

  const start = () => {
    if (frame !== 0) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (frame === 0) return;
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const hold = (ms = RESUME_AFTER) => {
    holdUntil = performance.now() + ms;
  };

  /* Nothing moves while the row is off screen, so a visitor reading the hero is not paying
     for a loop they cannot see. */
  new IntersectionObserver(
    (entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
    },
    { rootMargin: "160px" },
  ).observe(viewport);

  viewport.addEventListener("pointerenter", () => {
    paused = true;
  });
  viewport.addEventListener("pointerleave", () => {
    paused = false;
    hold(500);
  });
  viewport.addEventListener("focusin", () => {
    paused = true;
  });
  viewport.addEventListener("focusout", () => {
    paused = false;
    hold(500);
  });
  viewport.addEventListener("wheel", () => hold(), { passive: true });
  viewport.addEventListener("keydown", () => hold());

  /* A finger on the row stops it, and the browser does the scrolling itself. */
  viewport.addEventListener("touchstart", () => {
    dragging = true;
  }, { passive: true });
  viewport.addEventListener("touchend", () => {
    dragging = false;
    hold();
  }, { passive: true });
  viewport.addEventListener("touchcancel", () => {
    dragging = false;
    hold();
  }, { passive: true });

  /* A mouse drags the row. Only the mouse: a pointer that came from a finger is already
     scrolling the row, and taking it over would double the movement. */
  let startX = 0;
  let startLeft = 0;
  let pointer = -1;
  let moved = false;

  viewport.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    dragging = true;
    moved = false;
    startX = event.clientX;
    startLeft = viewport.scrollLeft;
    pointer = event.pointerId;
    viewport.setPointerCapture(pointer);
    viewport.classList.add("is-dragging");
  });

  viewport.addEventListener("pointermove", (event) => {
    if (!dragging || event.pointerId !== pointer) return;
    const dx = event.clientX - startX;
    if (Math.abs(dx) > 3) moved = true;
    viewport.scrollLeft = startLeft - dx;
    wrap();
  });

  const endDrag = (event: PointerEvent) => {
    if (!dragging || event.pointerId !== pointer) return;
    dragging = false;
    pointer = -1;
    viewport.classList.remove("is-dragging");
    hold();
  };

  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", endDrag);

  /* A drag that ends on a picture must not also count as a click on it. */
  viewport.addEventListener("click", (event) => {
    if (moved) event.preventDefault();
  }, true);

  reduce.addEventListener("change", () => {
    if (reduce.matches) {
      unduplicate();
      stop();
    } else {
      duplicate();
      start();
    }
  });

  if (reduce.matches) return;
  duplicate();
  start();
}
