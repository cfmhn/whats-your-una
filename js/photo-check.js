// Is it a matcha? A small AI model answers inside this browser. The photo is never uploaded.
// The heavy part runs in js/photo-check-worker.js, so the moving cup stays smooth.

const PhotoCheck = (() => {
  // The photo is accepted when these groups together reach ACCEPT_FROM.
  // Green smoothies are let in too, because an iced matcha can look just like one.
  const LET_IN = ["matcha", "powder", "tin", "green smoothie"];
  const ACCEPT_FROM = 0.4;     // Lower lets more photos in. Higher turns more away.
  const LONGEST_WAIT = 10000;  // After this many milliseconds, accept the photo and move on.

  const SIZE = 224;
  const MEAN = [0.48145466, 0.4578275, 0.40821073], SPREAD = [0.26862954, 0.26130258, 0.27577711];
  let worker = null, turn = 0;
  const waiting = new Map();

  function giveUp() {
    waiting.forEach((done) => done(null));
    waiting.clear();
    worker?.terminate();
    worker = null; // The next visit to Add photo tries again.
  }

  function load() {
    if (worker) return;
    try {
      worker = new Worker("js/photo-check-worker.js", { type: "module" });
      worker.onerror = giveUp;
      worker.onmessage = ({ data }) => {
        if (data.failed) return giveUp();
        waiting.get(data.turn)?.(data.groups);
        waiting.delete(data.turn);
      };
    } catch { worker = null; } // Opened without Live Server: every photo is accepted.
  }

  // Cuts the middle square, the same part the Polaroid shows.
  function pixels(img) {
    let side = Math.min(img.naturalWidth, img.naturalHeight), from = img;
    let x = (img.naturalWidth - side) / 2, y = (img.naturalHeight - side) / 2;
    const draw = (n) => {
      const canvas = Object.assign(document.createElement("canvas"), { width: n, height: n });
      const pen = canvas.getContext("2d", { willReadFrequently: n === SIZE });
      pen.imageSmoothingQuality = "high";
      pen.fillStyle = "#fff";
      pen.fillRect(0, 0, n, n);
      pen.drawImage(from, x, y, side, side, 0, 0, n, n);
      [from, x, y, side] = [canvas, 0, 0, n];
      return pen;
    };
    while (side > SIZE * 2) draw(Math.round(side / 2)); // Halves in steps, so small details stay clean.
    const { data } = draw(SIZE).getImageData(0, 0, SIZE, SIZE);
    const out = new Float32Array(3 * SIZE * SIZE);
    for (let i = 0; i < SIZE * SIZE; i++)
      for (let c = 0; c < 3; c++) out[c * SIZE * SIZE + i] = (data[i * 4 + c] / 255 - MEAN[c]) / SPREAD[c];
    return out;
  }

  // Answers false only when the model is sure enough. Any problem means true.
  async function isMatcha(img) {
    try {
      load();
      if (!worker) return true;
      const input = pixels(img), mine = ++turn;
      const groups = await new Promise((done) => {
        waiting.set(mine, done);
        setTimeout(() => { waiting.delete(mine); done(null); }, LONGEST_WAIT);
        worker.postMessage({ turn: mine, input, size: SIZE }, [input.buffer]);
      });
      if (!groups) return true;
      return LET_IN.reduce((sum, name) => sum + groups[name], 0) >= ACCEPT_FROM;
    } catch { return true; }
  }

  return { load, isMatcha };
})();
