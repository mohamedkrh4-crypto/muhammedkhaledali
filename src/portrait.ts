/* The plate rests pixelated and comes back to the clean cutout on a pointer. The ink
   plate with its red warmth is kept behind ?portrait=ink; ?portrait=clean shows the
   plain cutout. */
const builds = ["clean", "ink"] as const;

const wanted = new URLSearchParams(window.location.search).get("portrait");
const build = builds.find((name) => name === wanted);

if (build) {
  const picture = document.querySelector<HTMLElement>(".hero__portrait picture");
  const img = picture?.querySelector("img");
  const source = picture?.querySelector("source");
  const warm = document.querySelector<HTMLImageElement>(".hero__portrait-warm img");

  if (img && source) {
    const rest = build === "ink" ? "ink" : "clean";
    source.srcset = `/images/portrait-${rest}-800.webp 800w, /images/portrait-${rest}-1200.webp 1200w`;
    img.srcset = `/images/portrait-${rest}-1200.png 1200w`;
    img.src = `/images/portrait-${rest}-1200.png`;
    if (warm) warm.src = `/images/portrait-${build === "ink" ? "ink" : "clean"}-1200.png`;
    /* Only the ink plate takes the warm ramp; the pixel and clean plates are untouched. */
    if (build === "ink") document.documentElement.dataset.portraitInk = "";
  }
}
