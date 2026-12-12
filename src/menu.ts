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
const links = overlay ? Array.from(overlay.querySelectorAll<HTMLAnchorElement>("a")) : [];
const page = document.querySelector("main");
const social = document.querySelector<HTMLElement>(".masthead__social");

if (button && overlay) {
  const open = () => {
    button.classList.add("is-open");
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-label", "Close menu");
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    overlay.inert = false;
    if (page) page.inert = true;
    if (social) social.inert = true;
    links[0]?.focus();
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
    button.focus();
  };

  button.addEventListener("click", () => {
    if (overlay.classList.contains("is-open")) close();
    else open();
  });

  links.forEach((link) => link.addEventListener("click", () => close()));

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
