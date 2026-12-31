// Lets the quiz open without internet after the first visit.
// It always asks the internet first, so visitors get the newest version.
// The saved copy is used only when there is no connection.
//
// Only the files listed here are ever saved. A visitor's photo can't be:
// it never leaves the page, and it isn't on the list.
// If you add or rename a file the quiz needs, change it here too.

const SAVED = "whats-your-una";

const QUIZ = [
  "./",
  "manifest.webmanifest",
  "css/una.css", "css/mobile.css", "css/desktop.css", "css/landscape.css",
  "js/content.js", "js/sound.js", "js/cup-whisk.js", "js/photo-check.js", "js/app.js", "js/magic.js", "js/opening.js",
  "fonts/fredoka-latin-variable.woff2",
  "fonts/outfit-latin-400-normal.woff2", "fonts/outfit-latin-500-normal.woff2", "fonts/outfit-latin-600-normal.woff2",
  "images/favicon.png", "images/icons/icon-192.png",
  "images/pearl-back.webp", "images/pearl-ripple-1.webp", "images/pearl-ripple-2.webp", "images/pearl-foam.webp",
  "images/pearl-head.webp", "images/pearl-whisk.webp", "images/pearl-front.webp",
  "images/cup-frame.webp", "images/quiz-icons.webp", "images/mascot.webp",
  "images/tin-dainichi.webp", "images/tin-shinju.webp", "images/tin-kaede.webp", "images/tin-hoji.webp",
];
const CARDS = ["dainichi", "shinju", "kaede", "hoji"]
  .flatMap((tea) => [`images/share/${tea}-portrait.png`, `images/share/${tea}-landscape.png`]);

// The matcha check is big (37 MB), so it isn't fetched up front.
// It is saved the first time a visitor opens Add photo.
const CHECK = ["js/photo-check-worker.js",
  ...["ort.mjs", "ort-wasm-simd-threaded.mjs", "ort.wasm", "tinyclip-22m.onnx", "descriptions.json"].map((file) => "check/" + file)];

const address = (file) => new URL(file, registration.scope).href;
const HOME = address("./");
const allowed = new Set([...QUIZ, ...CARDS, ...CHECK].map(address));

const save = async (files) => (await caches.open(SAVED)).addAll(files.map((file) => new Request(address(file), { cache: "no-cache" })));

addEventListener("install", (event) => {
  event.waitUntil(save(QUIZ).then(() => {
    save(CARDS).catch(() => {}); // The share cards are big, so they follow without holding anything up.
    return skipWaiting();
  }));
});

addEventListener("activate", (event) => event.waitUntil(clients.claim()));

addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  let key = url.origin + url.pathname;
  if (key === HOME + "index.html") key = HOME;
  if (!allowed.has(key)) return;
  event.respondWith(newest(event, key));
});

async function newest(event, key) {
  try {
    const answer = await fetch(event.request, { cache: "no-cache" });
    if (answer.status === 200) {
      const copy = answer.clone();
      event.waitUntil(caches.open(SAVED).then((cache) => cache.put(key, copy)).catch(() => {}));
    }
    return answer;
  } catch (offline) {
    const copy = await caches.match(key);
    if (copy) return copy;
    throw offline;
  }
}
