/* The portrait rests as the single-ink dot field and trades for the photograph on a
   pointer, or on a tap where there is no pointer. The mosaic is kept behind
   ?portrait=pixel; ?portrait=clean, =ink and =dotsa are the other review builds.

   The field is chosen in the markup, not here: two AVIF and two WebP sources sit in the
   picture, one pair per ground, and the pair that is not in use is switched off rather
   than left to load. That way the browser's own preload scanner finds the plate before any
   script runs, a dark phone never downloads the paper field, and nothing here has to be
   repeated as a preload link that could disagree with what the markup asks for. */
const builds = ["clean", "ink", "dotsa", "dotsb", "pixel"] as const;

const wanted = new URLSearchParams(window.location.search).get("portrait");
const build = builds.find((name) => name === wanted) ?? "dotsb";

const SIZES = "(max-width: 59.999rem) min(calc(100vw - 3.25rem), 26rem), 34rem";

const figure = document.querySelector<HTMLElement>(".hero__portrait");
const fieldPicture = figure?.querySelector<HTMLPictureElement>("picture");
const fieldSources = fieldPicture ? [...fieldPicture.querySelectorAll("source")] : [];
const fieldImg = fieldPicture?.querySelector("img");
const warmImg = figure?.querySelector<HTMLImageElement>(".hero__portrait-warm img");

if (fieldImg && fieldSources.length) {
  if (build !== "dotsb") {
    /* A review build is one asset for both grounds, and there is no AVIF of it: drop the
       theme sources and let the fallback image carry the build. */
    for (const source of fieldSources) source.remove();
    fieldImg.srcset = `/images/portrait-${build}-1200.png 1200w`;
    fieldImg.src = `/images/portrait-${build}-1200.png`;
    fieldImg.sizes = SIZES;
  } else {
    /* The single-ink field carries the photograph in the dots' alpha, so it needs one asset
       per ground: light dots on the dark ground, and the same field drawn as ink coverage on
       paper, where his dark hair prints dense and his lit face sparse. A filter cannot make
       that swap, because the coverage lives in the alpha channel. */
    const paintRest = () => {
      const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
      for (const source of fieldSources) {
        if (source.dataset.theme === theme) source.removeAttribute("media");
        else source.setAttribute("media", "not all");
      }
      const asset = theme === "light" ? "dotsb-paper" : "dotsb";
      fieldImg.srcset = `/images/portrait-${asset}-800.png 800w, /images/portrait-${asset}-1200.png 1200w`;
      fieldImg.src = `/images/portrait-${asset}-800.png`;
    };
    paintRest();
    new MutationObserver(paintRest).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }

  /* The reveal is the photograph, already feathered away inside the silhouette, laid over
     the field rather than instead of it: the glyphs keep the perimeter while the photograph
     fills the interior. It is the same image on both grounds, an AVIF with a WebP behind it,
     and it loads at the back of the queue so it never competes with the plate for the LCP. */
  if (warmImg) {
    warmImg.sizes = SIZES;
    const asset = build === "ink" ? "ink" : "photo";
    warmImg.srcset = `/images/portrait-${asset}-800.webp 800w, /images/portrait-${asset}-1200.webp 1200w`;
    warmImg.src = `/images/portrait-${asset}-800.webp`;
  }
  if (build === "ink") document.documentElement.dataset.portraitInk = "";
}

/* The pointer never opens it. A click does, and the plate closes again the moment the
   pointer leaves it, which is what a tap does on a phone when you tap somewhere else. */
if (figure && fieldImg) {
  const plate = figure.querySelector<HTMLElement>(".hero__portrait-plate");
  if (!plate) {
    /* nothing to open */
  } else {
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
      if (document.activeElement !== plate) return;
      event.preventDefault();
      set(!revealed());
    });
  }
}
