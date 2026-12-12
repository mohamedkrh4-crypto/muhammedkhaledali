/* The hero portrait ships as the ink treatment. The clean cutout, the pixelated cutout
   and ink over pixels stay in the build so they can be judged from the page rather than
   from a flat image: ?portrait=clean, ?portrait=pixel, ?portrait=ink-pixel. */
const builds = ["clean", "pixel", "ink-pixel"] as const;

const wanted = new URLSearchParams(window.location.search).get("portrait");
const build = builds.find((name) => name === wanted);

if (build) {
  const picture = document.querySelector<HTMLElement>(".hero__portrait picture");
  const img = picture?.querySelector("img");
  const source = picture?.querySelector("source");

  if (img && source) {
    source.srcset = `/images/portrait-${build}-800.webp 800w, /images/portrait-${build}-1200.webp 1200w`;
    img.srcset = `/images/portrait-${build}-1200.jpg 1200w`;
    img.src = `/images/portrait-${build}-1200.jpg`;
    /* Only the ink build is already ink on paper; the others take the at-rest proof. */
    if (build !== "ink-pixel") delete document.documentElement.dataset.portraitInk;
    /* The warmth belongs to the ink build; a review build shows only its own plate. */
    picture?.querySelector(".hero__portrait-warm")?.remove();
  }
}
