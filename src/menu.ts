import { holdScroll } from "./motion";

const button = document.querySelector<HTMLButtonElement>(".masthead__menu");
const masthead = document.querySelector<HTMLElement>(".masthead");

/* The masthead is fixed, so the page reserves exactly the height it really takes: it wraps
   to two rows on a phone, and that height changes when the fonts land. */
if (masthead) {
  const reserve = () => {
    document.documentElement.style.setProperty("--masthead-space", `${masthead.offsetHeight + 1}px`);
  };
  reserve();
  new ResizeObserver(reserve).observe(masthead);
  window.addEventListener("resize", reserve);
}
const overlay = document.getElementById("site-menu");
const links = overlay ? Array.from(overlay.querySelectorAll<HTMLElement>("button, a")) : [];
const sectionLinks = overlay ? Array.from(overlay.querySelectorAll<HTMLButtonElement>("button[data-goto]")) : [];
const page = document.querySelector("main");
const social = document.querySelector<HTMLElement>(".masthead__social");

/* Which section the reader is in, asked of the page rather than remembered from the last
   click: the answer has to survive a plain scroll, a jump, a resize and a return from
   another tab. The reading line sits a little under halfway down the viewport, so a
   section counts as current once its top has crossed it. */
const sections = sectionLinks
  .map((link) => document.getElementById(link.dataset.goto ?? ""))
  .filter((section): section is HTMLElement => section !== null);

/* Where a section really sits: the offset of every parent added up, rather than a single
   offsetTop, because a section inside the pinned row reports zero, and rather than a
   bounding rect, because a bounding rect carries whatever transform the smooth scroller
   is holding at that moment. Layout offsets are true in both cases. */
const docTop = (element: HTMLElement) => {
  let top = 0;
  let node: HTMLElement | null = element;
  while (node) {
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return top;
};

const currentSectionId = () => {
  const line = window.scrollY + window.innerHeight * 0.45;
  let found: string | null = null;
  for (const section of sections) {
    if (docTop(section) <= line) found = section.id;
  }
  return found;
};

const markCurrent = () => {
  const id = currentSectionId();
  sectionLinks.forEach((link) => link.classList.toggle("is-active", link.dataset.goto === id));
};

if (sections.length > 0) {
  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      markCurrent();
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  markCurrent();
}

if (button && overlay) {
  /* While the menu is up the page must not move at all, and Lenis swallows the wheel
     before the browser can ignore it: the gesture is stopped at the window in the capture
     phase, so neither the scroller nor a native scroll ever sees it. */
  const scrollKeys = new Set([" ", "PageUp", "PageDown", "ArrowUp", "ArrowDown", "Home", "End"]);
  const swallow = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const swallowKey = (event: KeyboardEvent) => {
    if (!scrollKeys.has(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const hold = () => {
    window.addEventListener("wheel", swallow, { passive: false, capture: true });
    window.addEventListener("touchmove", swallow, { passive: false, capture: true });
    window.addEventListener("keydown", swallowKey, { capture: true });
    hold();
  };
  const release = () => {
    window.removeEventListener("wheel", swallow, { capture: true });
    window.removeEventListener("touchmove", swallow, { capture: true });
    window.removeEventListener("keydown", swallowKey, { capture: true });
    release();
  };
  const open = () => {
    button.classList.add("is-open");
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-label", "Close menu");
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    overlay.inert = false;
    if (page) page.inert = true;
    if (social) social.inert = true;
    /* The page cannot move behind an open menu, so the mark is settled on open and stays
       true for as long as the menu is up rather than going stale. */
    markCurrent();
    document.documentElement.classList.add("is-menu-open");
    holdScroll(true);
    const currentLink = sectionLinks.find((link) => link.classList.contains("is-active"));
    (currentLink ?? links[0])?.focus({ preventScroll: true });
  };

  const close = () => {
    if (!overlay.classList.contains("is-open")) return;
    button.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Menu");
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    overlay.inert = true;
    if (page) page.inert = false;
    if (social) social.inert = false;
    document.documentElement.classList.remove("is-menu-open");
    holdScroll(false);
    button.focus({ preventScroll: true });
  };

  button.addEventListener("click", () => {
    if (overlay.classList.contains("is-open")) close();
    else open();
  });

  links.forEach((link) => link.addEventListener("click", () => close()));

  /* A section is asked for by name, never by fragment: no address change, no history
     entry, and the page travels with the same shutter its other in-page links use. */
  /* Pressing the section you are already in closes the menu and does nothing else: no
     travel, no address change, no history entry. The menu closes first either way, so the
     page is never left locked behind a link that decided not to move. */
  overlay.querySelectorAll<HTMLButtonElement>("button[data-goto]").forEach((item) => {
    item.addEventListener("click", () => {
      const id = item.dataset.goto;
      const alreadyHere = id !== undefined && id === currentSectionId();
      close();
      if (id && !alreadyHere) document.dispatchEvent(new CustomEvent("menu:goto", { detail: id }));
    });
  });

  document.addEventListener("keydown", (event) => {
    if (!overlay.classList.contains("is-open")) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab" || links.length === 0) return;
    const last = links[links.length - 1];
    if (event.shiftKey && document.activeElement === button) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      button.focus();
    }
  });
}
