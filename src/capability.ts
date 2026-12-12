/* The six studies. Everything the strip needs about them lives here, so the count,
   the order and each picture's shape are data rather than markup. A seventh entry,
   or one that arrives 3:2 rather than 4:5, costs nothing but a line. */

export type Study = {
  file: string;
  /** Small mono label above the sentence. */
  label: string;
  /** The sentence itself, in his voice. */
  caption: string;
  /** What the picture shows, for a screen reader. */
  alt: string;
  /** Width over height, so a landscape piece can sit in the same row. */
  aspect: string;
};

export const studies: Study[] = [
  {
    file: "01-interface.webp",
    label: "Study 01, checkout",
    caption: "A shop I invented, so the money and the dates had to be right.",
    alt: "A bookshop checkout screen: three books in the basket, a total, a delivery estimate and a tax note.",
    aspect: "4 / 5",
  },
  {
    file: "02-dashboard.webp",
    label: "Study 02, dashboard",
    caption: "Figures I made up, laid out so the shape reads before the numbers do.",
    alt: "A dashboard of sample figures: a set of share bars, a headline number and a short table.",
    aspect: "4 / 5",
  },
  {
    file: "03-poster.webp",
    label: "Study 03, poster",
    caption: "A sentence I believe, set as large as it deserves.",
    alt: "A typographic poster: one sentence set large, with a small mono note beneath it.",
    aspect: "4 / 5",
  },
  {
    file: "04-mark.webp",
    label: "Study 04, mark",
    caption: "This site's own mark, taken down to the size where it still holds.",
    alt: "A mark sheet: the mark on its grid, its clearspace, three lockups and a row of sizes.",
    aspect: "4 / 5",
  },
  {
    file: "05-editorial.webp",
    label: "Study 05, editorial",
    caption: "I set this like the opening page of a magazine.",
    alt: "An editorial spread: a title, two columns of text and a pull quote.",
    aspect: "4 / 5",
  },
  {
    file: "06-motion.webp",
    label: "Study 06, motion",
    caption: "One frame, stopped.",
    alt: "A single frame from a motion piece, with the frame's crop visible.",
    aspect: "4 / 5",
  },
];

export const stripLine = "Six studies I made to show what I can do. None of them was for a client.";
