/* The plate rests pixelated and comes back to the clean cutout on a pointer. The ink
   plate with its red warmth is kept behind ?portrait=ink; ?portrait=clean shows the
   plain cutout. */
const builds = ["clean", "ink", "dotsa", "dotsb"] as const;

const wanted = new URLSearchParams(window.location.search).get("portrait");
const build = builds.find((name) => name === wanted);

if (build) {
  const picture = document.querySelector<HTMLElement>(".hero__portrait picture");
  const img = picture?.querySelector("img");
  const source = picture?.querySelector("source");
  const warm = document.querySelector<HTMLImageElement>(".hero__portrait-warm img");

  if (img && source) {
    const rest = build;
    source.srcset = `/images/portrait-${rest}-800.webp 800w, /images/portrait-${rest}-1200.webp 1200w`;
    img.srcset = `/images/portrait-${rest}-1200.png 1200w`;
    img.src = `/images/portrait-${rest}-1200.png`;
    /* Every dot build clears to the same plain cutout on a pointer. */
    if (warm) warm.src = `/images/portrait-${build === "ink" ? "ink" : "clean"}-1200.png`;
    /* Only the ink plate takes the warm ramp; the pixel and clean plates are untouched. */
    if (build === "ink") document.documentElement.dataset.portraitInk = "";
    /* The single-ink field carries the photograph in the dots' alpha, so it needs one
       asset per ground: light dots on the dark ground, and the same field drawn as ink
       coverage on paper, where his dark hair prints dense and his lit face sparse.
       A filter cannot do that swap, because the coverage lives in the alpha channel. */
    if (build === "dotsb") {
      document.documentElement.dataset.portraitDots = "ink";
      const root = document.documentElement;
      const paint = () => {
        const ink = root.dataset.theme === "light" ? "b-paper" : "b";
        source.srcset = `/images/portrait-dots${ink}-800.webp 800w, /images/portrait-dots${ink}-1200.webp 1200w`;
        img.srcset = `/images/portrait-dots${ink}-1200.png 1200w`;
        img.src = `/images/portrait-dots${ink}-1200.png`;
      };
      paint();
      new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    }
  }
}
