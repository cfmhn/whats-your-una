// Matcha dust: the trail behind the cursor and the sparkles on a click.
// It is only decoration. The quiz works the same without this file.

const Magic = (() => {
  const canvas = document.getElementById("magic");
  const pen = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion:reduce)");
  const MOST = matchMedia("(pointer:coarse)").matches ? 40 : 80;
  const SPACING = 13; // pixels of movement between specks

  // Colours come from :root in css/una.css. The number is how often each appears.
  // Pale specks get a thin green edge, so they show on every background.
  const css = getComputedStyle(document.documentElement);
  const token = (name) => css.getPropertyValue(name).trim();
  const EDGE = token("--leaf");
  const COLOURS = [["--matcha", 45], ["--stripe", 15], ["--sky", 30, true], ["--bow", 10]]
    .flatMap(([name, often, pale]) => Array(often).fill({ fill: token(name), pale }));

  // Pixel shapes, as [x, y, width, height] around their middle.
  const SQUARE = [[-1, -1, 2, 2]];
  const PLUS = [[-0.5, -1.5, 1, 3], [-1.5, -0.5, 3, 1]];
  const SPARKLE = [[-0.5, -3.5, 1, 7], [-3.5, -0.5, 7, 1], [-1.5, -1.5, 3, 3]];
  const SHAPES = [SQUARE, SQUARE, SQUARE, PLUS, PLUS, SPARKLE, SPARKLE];

  const dust = [];
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const between = (a, b) => a + Math.random() * (b - a);
  let frame = 0, last = 0;

  function add(x, y, vx, vy, big = 1) {
    if (dust.length >= MOST) dust.shift();
    const shape = pick(SHAPES);
    dust.push({ x, y, vx, vy, shape, ...pick(COLOURS), age: 0, life: between(0.4, 0.75),
      size: (shape === SPARKLE ? between(1.8, 3) : between(2, 3.4)) * big });
    start();
  }

  function burst(x, y, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + between(-0.2, 0.2), speed = between(50, 150);
      add(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 20, 1.15);
    }
  }

  function drawShape(shape, x, y, size, fill, edge) {
    pen.fillStyle = fill;
    for (const [sx, sy, w, h] of shape) pen.fillRect(x + sx * size - edge, y + sy * size - edge, w * size + edge * 2, h * size + edge * 2);
  }

  /* ---------- Drawing ----------
     Runs only while there is dust. */

  function start() {
    if (!frame && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw); }
  }

  function resize() {
    const sharp = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * sharp), h = Math.round(canvas.clientHeight * sharp);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  }

  function draw(now) {
    frame = 0;
    const step = Math.min((now - last) / 1000, 0.05);
    last = now;
    resize();
    findWords(now);
    pen.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    for (let i = dust.length - 1; i >= 0; i--) {
      const d = dust[i];
      d.age += step;
      if (d.age >= d.life) { dust.splice(i, 1); continue; }
      d.vx *= 1 - 2.5 * step;
      d.vy += (38 - d.vy) * 2 * step; // slows, then drifts down
      d.x += d.vx * step;
      d.y += d.vy * step;
      const t = d.age / d.life, size = d.size * (1 - 0.7 * t);
      pen.globalAlpha = Math.min(1, (1 - t) * 1.7) * (overWords(d.x, d.y) ? 0.7 : 1);
      if (d.pale) drawShape(d.shape, d.x, d.y, size, EDGE, 1);
      drawShape(d.shape, d.x, d.y, size, d.fill, 0);
    }
    pen.globalAlpha = 1;
    if (dust.length) { frame = requestAnimationFrame(draw); }
  }

  // Where the words are, so dust can be 30% lighter as it crosses them.
  let words = [], checked = 0;

  function findWords(now) {
    if (now - checked < 250) return;
    checked = now;
    const screen = document.querySelector("#share[open]") ?? document.querySelector("main:not([hidden])");
    const range = document.createRange();
    words = [...screen.querySelectorAll("h1, h2, p, .step, .label, .hint, .score > span, .btn, .link, .note")].flatMap((element) => {
      range.selectNodeContents(element);
      return [...range.getClientRects()];
    });
  }

  const overWords = (x, y) => words.some((box) => x > box.left && x < box.right && y > box.top && y < box.bottom);

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    dust.length = 0;
    pen.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  }

  /* ---------- Trail ----------
     Listens only. It never blocks scrolling, taps or clicks. */

  let from = null;

  function trail(x, y) {
    if (still.matches) return;
    if (!from) { from = { x, y }; return; }
    const dx = x - from.x, dy = y - from.y, far = Math.hypot(dx, dy);
    if (far < SPACING) return;
    const count = Math.min(Math.floor(far / SPACING), 24);
    for (let i = 1; i <= count; i++) {
      add(from.x + dx * i / count + between(-5, 5), from.y + dy * i / count + between(-5, 5),
        between(-14, 14) + dx * 0.3, between(-10, 14) + dy * 0.3);
    }
    from = { x, y };
  }

  const quiet = { passive: true };
  addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") trail(e.clientX, e.clientY); }, quiet);
  document.documentElement.addEventListener("pointerleave", () => { from = null; });
  // Touch events keep coming while the page scrolls. Pointer events stop.
  addEventListener("touchstart", (e) => { from = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, quiet);
  addEventListener("touchmove", (e) => trail(e.touches[0].clientX, e.touches[0].clientY), quiet);
  addEventListener("touchend", () => { from = null; }, quiet);

  let down = null;
  addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; }, quiet);
  addEventListener("pointercancel", () => { down = null; }, quiet);
  addEventListener("pointerup", (e) => {
    // A drag or a scroll isn't a tap.
    if (down && !still.matches && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10) burst(e.clientX, e.clientY);
    down = null;
  }, quiet);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clear();
  });
  still.addEventListener("change", () => { if (still.matches) clear(); });

  // The share window covers the whole page, so the canvas moves inside it while it is open.
  const share = document.getElementById("share"), home = document.createComment("magic");
  canvas.before(home);
  new MutationObserver(() => { if (share.open) share.append(canvas); else home.after(canvas); })
    .observe(share, { attributes: true, attributeFilter: ["open"] });

  return { dust, burst };
})();
