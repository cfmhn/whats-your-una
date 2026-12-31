// ============================================================
//  THE QUIZ CONTENT
//  Edit words, scores, links and matches here, then save.
//  Keep the quotation marks and commas where they are.
// ============================================================

// The web app's address, such as "https://example.com".
// While this is empty, the share cards leave out "Find out at ...".
// Add the link between the quotation marks and the line appears by itself.
const APP_LINK = "";

// Which tea each Question 1 answer leads to.
const MATCHES = {
  nutty:  "dainichi",
  savory: "shinju",
  rich:   "kaede",
  roasty: "hoji",
};

// How long the "Whisking up your match..." screen stays, in milliseconds.
const CHECKING_TIME = 2400;

// What the Your Cup screen says. The app picks one from the photo's
// brightness and how much green it has. It never judges the tea itself.
// "caption" is the small line at the bottom of the Polaroid.
const PHOTO_MESSAGES = {
  green: { line1: "So green,",  line2: "so dreamy!",  caption: "matcha mood",     tip: "sift your powder first<br>for a smoother cup." },
  dark:  { line1: "Moody.",     line2: "We like it.", caption: "after-hours sip", tip: "sift your powder first<br>for a smoother cup." },
  other: { line1: "Ooh, a",     line2: "plot twist!", caption: "cup of the day",  tip: "sift your powder first<br>for a smoother cup." },
};

// What the Your Cup screen says when the photo isn't a matcha drink or powder.
// The app picks one at random, and never the same one twice in a row.
const NOT_MATCHA_MESSAGES = [
  { line1: "Cute, but",     line2: "not matcha.",  caption: "matcha not found",   tip: "show us your latte<br>or your powder." },
  { line1: "Hmm, where's",  line2: "the matcha?",  caption: "missing: one matcha", tip: "put your cup in the middle<br>and try again." },
  { line1: "Nice photo.",   line2: "No matcha.",   caption: "searching for green", tip: "got a latte or some<br>powder nearby?" },
];

// The line under the tea's description, picked by the Question 2 answer.
// [tea] becomes the matched tea's name. "both" is "Depends on my mood".
const DRINK_LINES = {
  milk:  "You like it with milk, so try your [tea] as a latte.",
  water: "You like it with water, so let your [tea] shine on its own.",
  both:  "Latte today, straight up tomorrow. Your [tea] is ready for both.",
};

// The four teas. Scores are out of 5, and halves such as 4.5 work.
// "tin" is the cut-out shape of the product photo. Leave it as it is.
const TEAS = {
  dainichi: {
    name: "Dainichi",
    text: "Big, nutty energy with a soft side.",
    scores: { Richness: 4, Nuttiness: 5, Umami: 3, Bitterness: 2 },
    link: "https://unamatchaph.com/products/dainichi-matcha-powder-30g",
    heart: "bow",
    tin: { viewBox: "170 172 277 371", width: 629, height: 828, move: "translate(8.021 7.865) scale(.974 .978)",
      outline: "M174 217 Q172 203 183 197 L218 175 Q255 173 329 174 C401 174 426 180 441 204 Q446 209 445 222 L440 482 C439 521 399 539 320 542 C251 543 192 532 172 495 L174 217 Z" },
  },
  shinju: {
    name: "Shinju",
    text: "Quiet at first. Then all that umami.",
    scores: { Richness: 4, Nuttiness: 2, Umami: 4, Bitterness: 2 },
    link: "https://unamatchaph.com/products/shinju-matcha-powder-30g",
    heart: "sky",
    tin: { viewBox: "167 165 276 372", width: 629, height: 831, move: "translate(7.93 7.722) scale(.974 .978)",
      outline: "M169 222 C165 176 208 168 296 166 Q389 165 423 184 Q443 196 442 216 L439 458 Q440 507 407 520 C365 544 228 538 193 513 Q170 500 171 458 L169 222 Z" },
  },
  kaede: {
    name: "Kaede",
    text: "Rich, nutty and barely bitter. A total smoothie.",
    scores: { Richness: 4.5, Nuttiness: 5, Umami: 4.5, Bitterness: 1 },
    link: "https://unamatchaph.com/products/kaede-matcha-30g",
    heart: "sky",
    tin: { viewBox: "124 161 282 374", width: 579, height: 810, move: "translate(6.89 7.656) scale(.974 .978)",
      outline: "M129 204 C131 180 154 166 204 164 Q351 158 388 182 Q405 193 404 210 L393 499 Q373 527 306 533 Q159 532 129 492 L126 320 Z" },
  },
  hoji: {
    name: "Hoji No. 4",
    text: "Smoky, toasty and made for slow evenings.",
    scores: { Smokiness: 4, Sweetness: 3, Chocolate: 2 },
    link: "https://unamatchaph.com/products/hoji-no-4-hojicha-powder",
    heart: "sky",
    tin: { viewBox: "150 182 295 372", width: 610, height: 843, move: "translate(7.735 8.096) scale(.974 .978)",
      outline: "M152 242 Q150 189 231 185 Q389 178 418 201 Q444 211 443 240 L439 468 Q437 519 408 533 C373 559 228 559 183 529 Q153 510 154 466 Z" },
  },
};
