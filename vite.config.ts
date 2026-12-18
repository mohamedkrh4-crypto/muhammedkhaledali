import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/* Each work piece is its own page, so it gets its own HTML entry and its own bundle:
   nothing from the portfolio's main module loads on them. */
const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// One place for the place name: edit site.json and both the page and the OG card follow.
const { place } = JSON.parse(readFileSync("site.json", "utf8")) as { place: string };

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: page("./index.html"),
        workCard: page("./work/card/index.html"),
      },
    },
  },
  plugins: [
    {
      name: "place-token",
      transformIndexHtml(html: string) {
        return html
          .replaceAll("%PLACE%", place)
          .replaceAll("%PLACE_LC%", place.toLowerCase());
      },
    },
  ],
});
