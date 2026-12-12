import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
let started = false;
let pinnedDeck: ScrollTrigger | undefined;
let pinnedTimeline: gsap.core.Timeline | undefined;
let deckCards: HTMLElement[] = [];
let deckSettled: number[] = [];
const deckWipes = new Set<gsap.core.Timeline>();

/* An open menu holds the page still. Lenis owns the scroll, so overflow alone does not
   stop it: the wheel is swallowed by the scroller before the browser ever sees a scroll. */
export function holdScroll(hold: boolean) {
  if (!lenis) return;
  if (hold) lenis.stop();
  else lenis.start();
}

export function landJump(y: number) {
  for (const wipe of deckWipes) wipe.kill();
  deckWipes.clear();
  if (lenis) lenis.scrollTo(y, { immediate: true });
  else window.scrollTo({ top: y, behavior: "instant" });
  ScrollTrigger.update();
  // Flush the pinned animation's catch-up before revealing the destination.
  pinnedDeck?.getTween()?.progress(1);
  gsap.set(".wipe", { scaleY: 0 });
}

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
  deckCards = cards;
  const wide = window.matchMedia("(min-width: 60rem)");
  const pinned = wide.matches;

  if (pinned) setupPinnedCraft(cards);
  else setupScrollDeck(cards);

  cards.forEach((card, index) => {
    const bits = card.querySelectorAll<HTMLElement>(".card__main > *");

    // The reference's enter values: power2.out, 0.34, stagger 0.03.
    if (pinned && index === 0) gsap.from(bits, {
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
    const link = document.querySelector<HTMLElement>(`.rail button[data-decision="${card.id}"]`);
    if (!link) return;

    ScrollTrigger.create({
      trigger: card,
      start: "top 55%",
      end: "bottom 45%",
      onToggle: (self) => {
        if (!self.isActive) return;
        document.querySelectorAll(".rail button").forEach((a) => a.removeAttribute("aria-current"));
        link.setAttribute("aria-current", "true");
      },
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
    if (!el || !lenis || document.documentElement.classList.contains("is-jumping")) return;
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
    if (!wipe || document.documentElement.classList.contains("is-jumping")) return;
    const transition = gsap.timeline({ onComplete: () => { deckWipes.delete(transition); } });
    deckWipes.add(transition);
    transition
      .to(wipe, { scaleY: 1, duration: 0.4, ease: "power2.inOut" })
      .call(() => document.dispatchEvent(new CustomEvent("pin:theme")))
      .to(wipe, { scaleY: 0, duration: 0.4, ease: "power2.inOut" });
  };

  const flipOnceOnScroll = (card: HTMLElement, start: string) => {
    let played = false;
    ScrollTrigger.create({ trigger: card, start, onEnter: () => {
      if (played || document.documentElement.classList.contains("is-jumping")) return;
      played = true;
      flip();
    } });
  };

  cards.slice(1).forEach((card, i) => {
    const fromLeft = i % 2 === 0;
    gsap.from(card, {
      xPercent: fromLeft ? -3 : 3,
      rotate: fromLeft ? -0.5 : 0.5,
      opacity: 0,
      duration: 0.6,
      ease: "power2.out",
      scrollTrigger: { trigger: card, start: "top 87%", once: true },
    });

    flipOnceOnScroll(card, "top 62%");
  });

  // One last turn as the deck leaves, so the rest of the page keeps the tone it was
  // written for, the same way the pin ends on its opening tone.
  const last = cards[cards.length - 1];
  flipOnceOnScroll(last, "bottom 45%");
}

function setMastheadHidden(hidden: boolean) {
  document.querySelector(".masthead")?.classList.toggle("is-hidden", hidden);
}

function setupPinnedCraft(cards: HTMLElement[]) {
  const craft = document.querySelector<HTMLElement>(".craft");
  const rail = document.querySelectorAll<HTMLButtonElement>(".rail button");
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
        setMastheadHidden(self.progress * (self.end - self.start) > 60);
      },
      onLeave: () => setMastheadHidden(false),
      onLeaveBack: () => setMastheadHidden(false),
    },
  });

  pinnedDeck = timeline.scrollTrigger;
  pinnedTimeline = timeline;
  deckSettled = [0];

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

    const previous = cards[i];
    gsap.set(card, { xPercent: fromLeft ? -4.5 : 4.5, scale: 0.93, rotate: fromLeft ? -1.75 : 1.75, opacity: 0, visibility: "hidden" });

    at = flip(at) + AIR;
    // The old card clears first; the next keeps its words on the same opacity
    // curve as its paper. The entry stays inside the reading area.
    timeline.set(card, { visibility: "visible" }, at);
    timeline.to(card, { xPercent: 0, scale: 1, rotate: 0, duration: 0.84 }, at + 0.17);
    timeline.to(previous, { opacity: 0, scale: 0.965, y: -10, duration: 0.17 }, at);
    timeline.to(card, { opacity: 1, duration: 0.25, ease: "power2.out" }, at + 0.17);
    // Where this card is settled and legible: the rail brings the deck here in one step.
    deckSettled[i + 1] = at + 1;
    at += 1 + AIR;
  });

  // One last turn after the deck, so the page leaves the pin on its opening tone.
  flip(at);

  timeline.to({}, { duration: 0.6 });

  setActive(0);
}

/* The rail switches the deck instead of moving the page. While the section is pinned the
   cards sit in one place stacked, so a decision can come to the front where the visitor
   already is. The scroll offset is aligned in the same frame, without animation, so the
   scroll-driven state agrees with the card on screen and the next scroll carries on from
   there. Only opacity and lateral position move, so the deck's own settle-back tweens are
   left alone. */
export function showDecision(index: number): boolean {
  const timeline = pinnedTimeline;
  const st = pinnedDeck;
  if (!timeline || !st || deckCards.length === 0) return false;
  const card = deckCards[index];
  if (!card) return false;
  const shown = deckCards.filter((c) => Number(getComputedStyle(c).opacity) > 0.5);
  if (shown.includes(card)) return true;

  const target = st.start + ((deckSettled[index] ?? 0) / (timeline.duration() || 1)) * (st.end - st.start);
  if (lenis) lenis.scrollTo(target, { immediate: true });
  else window.scrollTo({ top: target, behavior: "instant" });
  ScrollTrigger.update();
  st.getTween()?.progress(1);

  const outgoing = shown.filter((c) => c !== card);
  if (outgoing.length > 0) {
    gsap.set(outgoing, { opacity: 1, visibility: "visible" });
    gsap.to(outgoing, { opacity: 0, duration: 0.42, ease: "power2.in" });
  }
  const side = index % 2 === 0 ? -1 : 1;
  gsap.set(card, { visibility: "visible" });
  gsap.fromTo(card, { opacity: 0, xPercent: side * 2.6 },
    { opacity: 1, xPercent: 0, duration: 0.62, ease: "power2.out" });
  return true;
}

/* Below the pin the cards sit one after another, so the same press moves the reading
   position to that decision instead. No fragment is written either way. */
export function glideTo(y: number, animate: boolean) {
  if (lenis) lenis.scrollTo(y, animate ? { duration: 0.9 } : { immediate: true });
  else window.scrollTo({ top: y, behavior: animate ? "smooth" : "instant" });
}

export function stopMotion() {
  if (!started) return;
  ScrollTrigger.getAll().forEach((t) => t.kill());
  pinnedDeck = undefined;
  pinnedTimeline = undefined;
  deckCards = [];
  deckSettled = [];
  deckWipes.clear();
  lenis?.destroy();
  lenis = null;
  document.documentElement.classList.remove("is-pinned");
  gsap.set(".stack > li > .card", { clearProps: "transform,opacity,visibility" });
  gsap.set(".card__main, .card__facts, .card__main > *", { clearProps: "transform,opacity,visibility" });
  gsap.globalTimeline.clear();
  started = false;
}
