import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
let started = false;

export function initMotion() {
  if (started) return;
  started = true;

  lenis = new Lenis({ duration: 1.05, wheelMultiplier: 0.92, touchMultiplier: 1.6 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  gsap.to(".progress__bar", {
    scaleX: 1,
    ease: "none",
    scrollTrigger: { start: 0, end: "max", scrub: 0.25 },
  });

  const cards = gsap.utils.toArray<HTMLElement>(".stack > li > .card");
  const wide = window.matchMedia("(min-width: 60rem)");
  const pinned = wide.matches;

  if (pinned) setupPinnedCraft(cards);
  else setupScrollDeck(cards);

  cards.forEach((card, index) => {
    const bits = card.querySelectorAll<HTMLElement>(".card__main > *");

    // The reference's enter values: power2.out, 0.34, stagger 0.03.
    gsap.from(bits, {
      y: 26,
      autoAlpha: 0,
      duration: 0.34,
      stagger: 0.03,
      ease: "power2.out",
      scrollTrigger: { trigger: card, start: "top 80%", once: true },
    });

    const next = cards[index + 1];
    // The settle-back belongs to the pinned deck, where the cards really do stack on top
    // of each other. On a phone they sit in the flow and this would only shrink them.
    if (!next || !pinned) return;

    gsap.to(card, {
      scale: 0.955,
      y: -14,
      rotate: -0.4,
      transformOrigin: "50% 0%",
      ease: "none",
      scrollTrigger: { trigger: next, start: "top bottom", end: "top 12%", scrub: true },
    });
  });

  cards.forEach((card) => {
    const link = document.querySelector<HTMLElement>(`.rail a[href="#${card.id}"]`);
    if (!link) return;

    ScrollTrigger.create({
      trigger: card,
      start: "top 55%",
      end: "bottom 45%",
      onToggle: (self) => {
        if (!self.isActive) return;
        document.querySelectorAll(".rail a").forEach((a) => a.removeAttribute("aria-current"));
        link.setAttribute("aria-current", "true");
      },
    });
  });

  /* A jump is carried by the sheet: it drops, holds while the page changes underneath,
     and lifts. Nothing is scrolled through, so the address bar never grows a fragment and
     the animation is the only cue that a section changed. */
  document.addEventListener("jump:sheet", (event) => {
    const cover = (event as CustomEvent<{ cover: number }>).detail.cover;
    const wipe = document.querySelector<HTMLElement>(".wipe");
    if (!wipe || !cover) return;
    const seconds = cover / 1000;
    wipe.classList.add("is-jump");
    gsap
      .timeline({ onComplete: () => wipe.classList.remove("is-jump") })
      .to(wipe, { scaleY: 1, duration: seconds, ease: "power2.in" })
      .to(wipe, { scaleY: 0, duration: seconds, ease: "power2.out" }, "+=0.09");
  });

  // The page was moved under the sheet, so the smooth scroller is told where it now is
  // rather than being left to animate back to where it thought it was.
  document.addEventListener("jump:landed", (event) => {
    const y = (event as CustomEvent<{ y: number }>).detail.y;
    if (lenis) lenis.scrollTo(y, { immediate: true });
    else window.scrollTo(0, y);
    ScrollTrigger.update();
  });

  document.querySelectorAll<HTMLAnchorElement>('.rail a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (event) => {
      const target = document.querySelector<HTMLElement>(a.getAttribute("href") ?? "");
      if (!target || !lenis) return;
      event.preventDefault();
      lenis.scrollTo(target, { offset: -84, duration: 1.1 });
    });
  });

  const dots = gsap.utils.toArray<HTMLElement>("#dots li");
  document.getElementById("motion-replay")?.addEventListener("click", () => {
    gsap.fromTo(
      dots,
      { y: 0 },
      { y: -18, duration: 0.42, ease: "power2.out", stagger: 0.06, yoyo: true, repeat: 1 },
    );
  });

  // Keyboard focus must land on something visible: Lenis holds the scroll position, so
  // bring an off-screen focused element into view at once.
  document.addEventListener("focusin", (event) => {
    const el = event.target as HTMLElement | null;
    if (!el || !lenis) return;
    const box = el.getBoundingClientRect();
    if (box.top < 0 || box.bottom > window.innerHeight) {
      lenis.scrollTo(el, { immediate: true, offset: -window.innerHeight * 0.3 });
    }
  });

  ScrollTrigger.refresh();
}

/* Below the pin width the deck keeps its character from plain scroll instead: each card
   arrives leaning in from one side, and the tone turns as it lands, with the sheet over
   the swap so nothing changes underneath moving text. Nothing here touches the scroll
   position, so the page still scrolls exactly as it would without it. */

function setupScrollDeck(cards: HTMLElement[]) {
  if (cards.length === 0) return;

  const flip = () => {
    const wipe = document.querySelector<HTMLElement>(".wipe");
    if (!wipe) return;
    gsap
      .timeline()
      .to(wipe, { scaleY: 1, duration: 0.4, ease: "power2.inOut" })
      .call(() => document.dispatchEvent(new CustomEvent("pin:theme")))
      .to(wipe, { scaleY: 0, duration: 0.4, ease: "power2.inOut" });
  };

  cards.slice(1).forEach((card, i) => {
    const fromLeft = i % 2 === 0;
    gsap.from(card, {
      xPercent: fromLeft ? -8 : 8,
      rotate: fromLeft ? -1.1 : 1.1,
      duration: 0.6,
      ease: "power2.out",
      scrollTrigger: { trigger: card, start: "top 92%", once: true },
    });
    // The surface stays opaque; only what is written on it climbs in, and not until the
    // card is wholly on screen.
    gsap.from(card.querySelectorAll(".card__main, .card__facts"), {
      opacity: 0,
      duration: 0.5,
      delay: 0.6,
      stagger: 0.08,
      ease: "power2.out",
      scrollTrigger: { trigger: card, start: "top 92%", once: true },
    });
    ScrollTrigger.create({ trigger: card, start: "top 62%", once: true, onEnter: flip });
  });

  // One last turn as the deck leaves, so the rest of the page keeps the tone it was
  // written for, the same way the pin ends on its opening tone.
  const last = cards[cards.length - 1];
  ScrollTrigger.create({ trigger: last, start: "bottom 45%", once: true, onEnter: flip });
}

function setupPinnedCraft(cards: HTMLElement[]) {
  const craft = document.querySelector<HTMLElement>(".craft");
  const rail = document.querySelectorAll<HTMLAnchorElement>(".rail a");
  if (!craft || cards.length === 0) return;

  document.documentElement.classList.add("is-pinned");

  const setActive = (index: number) => {
    rail.forEach((a, i) => {
      if (i === index) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  };

  const timeline = gsap.timeline({
    defaults: { ease: "power2.out" },
    scrollTrigger: {
      trigger: craft,
      start: "top top",
      end: () => `+=${window.innerHeight * (cards.length * 1.4)}`,
      pin: true,
      pinSpacing: true,
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        setActive(Math.min(cards.length - 1, Math.round(self.progress * (cards.length - 1))));
      },
    },
  });

  // The tone turns with every card: the sheet rises, the theme flips while the sheet
  // is the only thing on screen, and the sheet falls away onto the new tone. Each flip
  // gets its own beat, and no card starts dealing in until the sheet is fully gone.
  const wipe = document.querySelector<HTMLElement>(".wipe");
  const SHEET = 0.45;
  const AIR = 0.3;

  const flip = (at: number) => {
    if (!wipe) return at;
    timeline.to(wipe, { scaleY: 1, duration: SHEET, ease: "power2.inOut" }, at);
    timeline.call(() => document.dispatchEvent(new CustomEvent("pin:theme")), undefined, at + SHEET - 0.01);
    timeline.to(wipe, { scaleY: 0, duration: SHEET, ease: "power2.inOut" }, at + SHEET + 0.02);
    return at + SHEET * 2 + 0.02;
  };

  // The first card is already in place when the section arrives; the other three deal in.
  gsap.set(cards[0], { xPercent: 0, rotate: 0, opacity: 1 });

  let at = 0.4;

  cards.slice(1).forEach((card, i) => {
    const fromLeft = i % 2 === 0;

    // Keep future cards out of the stack until their deal starts. The slab itself
    // is always opaque. Only the writing fades, after all lateral travel ends.
    const written = card.querySelectorAll<HTMLElement>(".card__main, .card__facts");
    gsap.set(card, { xPercent: fromLeft ? -132 : 132, rotate: fromLeft ? -6 : 6, visibility: "hidden" });
    gsap.set(written, { opacity: 0 });

    at = flip(at) + AIR;
    const previousWriting = cards[i].querySelectorAll<HTMLElement>(".card__main, .card__facts");
    // The previous card loses its writing before the next slab crosses it.
    timeline.to(previousWriting, { opacity: 0, duration: 0.14 }, at - 0.14);
    timeline.set(card, { visibility: "visible" }, at);
    timeline.to(card, { xPercent: 0, rotate: 0, duration: 1 }, at);
    timeline.to(written, { opacity: 1, duration: 0.26 }, at + 1);
    // the card underneath settles back a touch, so the deck reads as stacked
    timeline.to(cards[i], { scale: 0.965, y: -10, duration: 1 }, at);
    at += 1 + AIR;
  });

  // One last turn after the deck, so the page leaves the pin on its opening tone.
  flip(at);

  timeline.to({}, { duration: 0.6 });

  setActive(0);
}

export function stopMotion() {
  if (!started) return;
  ScrollTrigger.getAll().forEach((t) => t.kill());
  lenis?.destroy();
  lenis = null;
  document.documentElement.classList.remove("is-pinned");
  gsap.set(".stack > li > .card", { clearProps: "transform,opacity,visibility" });
  gsap.set(".card__main, .card__facts, .card__main > *", { clearProps: "transform,opacity,visibility" });
  gsap.globalTimeline.clear();
  started = false;
}
