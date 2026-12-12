/* The portrait rests as the single-ink dot field and trades for the photograph on a
   pointer, or on a tap where there is no pointer. The mosaic is kept behind
   ?portrait=pixel; ?portrait=clean, =ink and =dotsa are the other review builds. */
const builds = ["clean", "ink", "dotsa", "dotsb", "pixel"] as const;

const wanted = new URLSearchParams(window.location.search).get("portrait");
const build = builds.find((name) => name === wanted) ?? "dotsb";

const figure = document.querySelector<HTMLElement>(".hero__portrait");
const plate = figure?.querySelector<HTMLElement>(".hero__portrait-plate");
const picture = figure?.querySelector<HTMLElement>("picture");
const img = picture?.querySelector("img");
const source = picture?.querySelector("source");
const warm = figure?.querySelector<HTMLImageElement>(".hero__portrait-warm img");

if (img && source) {
  /* The single-ink field carries the photograph in the dots' alpha, so it needs one asset
     per ground: light dots on the dark ground, and the same field drawn as ink coverage on
     paper, where his dark hair prints dense and his lit face sparse. A filter cannot make
     that swap, because the coverage lives in the alpha channel. */
  const paintRest = () => {
    const asset =
      build === "dotsb"
        ? document.documentElement.dataset.theme === "light"
          ? "dotsb-paper"
          : "dotsb"
        : build;
    source.srcset = `/images/portrait-${asset}-800.webp 800w, /images/portrait-${asset}-1200.webp 1200w`;
    img.srcset = `/images/portrait-${asset}-1200.png 1200w`;
    img.src = `/images/portrait-${asset}-1200.png`;
  };
  paintRest();
  new MutationObserver(paintRest).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  /* The reveal is the photograph, already feathered away inside the silhouette, laid over
     the field rather than instead of it: the glyphs keep the perimeter while the photograph
     fills the interior. It is a webp for the load, with the png behind it. */
  if (warm) {
    const asset = build === "ink" ? "ink" : "photo";
    warm.srcset = `/images/portrait-${asset}-800.webp 800w, /images/portrait-${asset}-1200.webp 1200w`;
    warm.sizes = "(max-width: 60rem) 100vw, 34rem";
    warm.src = `/images/portrait-${asset}-1200.png`;
  }
  if (build === "ink") document.documentElement.dataset.portraitInk = "";
}

/* The pointer never opens it. A click does, and the plate closes again the moment the
   pointer leaves it, which is what a tap does on a phone when you tap somewhere else. */
if (figure && plate) {
  const coarse = window.matchMedia("(hover: none)");
  const set = (on: boolean) => {
    figure.classList.toggle("is-revealed", on);
    plate.setAttribute("aria-pressed", String(on));
  };
  const revealed = () => figure.classList.contains("is-revealed");

  plate.addEventListener("click", () => set(!revealed()));
  figure.addEventListener("pointerleave", () => {
    if (!coarse.matches) set(false);
  });

  document.addEventListener("click", (event) => {
    if (!coarse.matches) return;
    if (!figure.contains(event.target as Node)) set(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (!plate || document.activeElement !== plate) return;
    event.preventDefault();
    set(!revealed());
  });
}
