// The moving cup: matcha pours in, a bamboo whisk froths it, then the camera pops up.
// Everything is drawn in code on a small pixel canvas laid over cup-frame.webp.
//
//   const cup = startCupWhisk(document.querySelector(".mug"));
//   cup.replay();  cup.pause();  cup.resume();
//
// The canvas ignores clicks, so nothing underneath stops working.

function startCupWhisk(mug, { fps = 10 } = {}) {
  const W = 124, H = 124, UP = 80;          // cup grid, plus room above for the pour
  const CX = 52, CY = 72.4, R = 43.8;        // the round opening inside the cup
  const POUR = 22, WHISK = 46, REST = 44;   // how many frames each part lasts

  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H + UP;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = `position:absolute;left:0;bottom:0;width:100%;height:${(H + UP) / H * 100}%;image-rendering:pixelated;pointer-events:none`;
  mug.append(canvas);
  const pen = canvas.getContext("2d");

  const C = {
    line: "#3D4409", deep: "#5F7F22", tea: "#76982F", ring: "#96B548",
    foam: "#B9D06C", froth: "#CFE08F", bubble: "#E6EFB9", cream: "#FFF9E8",
    wood: "#E6B260", woodLight: "#F6D594", woodDark: "#BF8138", tie: "#5A3517",
  };
  const dot = (x, y, c, w = 1, h = 1) => { pen.fillStyle = c; pen.fillRect(Math.round(x), Math.round(y) + UP, w, h); };
  const rnd = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  const soft = (x, y) => {                  // smooth noise, used for the froth patches
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    const mix = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t);
    return mix(mix(rnd(i, j), rnd(i + 1, j), u), mix(rnd(i, j + 1), rnd(i + 1, j + 1), u), v);
  };

  // f = frame, size = how far the tea has spread (0-1), froth = 0-1, (sx, sy) = centre of the rings
  function tea(f, size, froth, sx, sy, calm) {
    const edge = R * size;
    for (let y = -44; y <= 44; y++) for (let x = -44; x <= 44; x++) {
      const d = Math.hypot(x, y);
      if (d > R || Math.hypot(CX + x - 82, CY + y - 105) < 5.6) continue;   // keep the blossom on the rim clear
      const angle = Math.atan2(y, x);
      const wob = size < 1 ? Math.sin(angle * 5 + f) * 1.6 + Math.sin(angle * 3 - f * 0.7) * 1.4 : 0;
      if (d > edge + wob) continue;
      if (size < 1 && d > edge + wob - 1.3) { dot(CX + x, CY + y, C.deep); continue; }

      const rx = x - sx, ry = y - sy, rd = Math.hypot(rx, ry), ra = Math.atan2(ry, rx);
      const spin = calm ? f * 0.035 : f * 0.5;
      const swirl = rd + Math.sin(ra * 2 + spin) * 1.6;
      const band = Math.floor(swirl / 8);
      const on = swirl % 8 < 1.15 && rnd(Math.floor((ra + spin + 40) * 2.2), band) > 0.38 && rd > 5;

      const n = soft((x + 60) / 7 + (calm ? 0 : f * 0.03), (y + 60) / 7) * 0.75 + rnd(x, y) * 0.25;
      const covered = n < froth * 1.15;
      let c = covered ? C.foam : C.tea;
      if (covered && n < froth * 0.42) c = C.froth;
      if (covered && rnd(x, y, 3) > 0.972) c = C.bubble;
      if (on) c = covered ? (n < froth * 0.42 ? C.bubble : C.froth) : C.ring;
      if (d > R - 2.4 || (x + y < -40 && d > R - 5)) c = covered ? C.ring : C.deep;  // shade under the rim
      dot(CX + x, CY + y, c);
    }
  }

  // The stream of tea. top and bottom are heights on the cup grid.
  function stream(f, top, bottom) {
    for (let y = Math.floor(top); y < bottom; y++) {
      const mid = CX + 4 + Math.sin(y * 0.09 + f * 1.3) * 0.9, half = 3.2 + Math.sin(y * 0.16 - f) * 0.7;
      const l = Math.round(mid - half), r = Math.round(mid + half);
      dot(l - 1, y, C.line, r - l + 3);
      dot(l, y, C.tea, r - l + 1);
      dot(l + 1, y, rnd(Math.floor(y / 6), f) > 0.25 ? C.foam : C.ring);
      dot(r, y, C.deep);
    }
    if (bottom > CY - 6) for (let i = 0; i < 9; i++) {       // splash
      const a = i / 9 * 6.28 + f, d = 7 + rnd(i, f) * 5;
      dot(CX + 4 + Math.cos(a) * d, bottom + Math.sin(a) * d * 0.6, i % 3 ? C.foam : C.bubble, 2, 1);
    }
  }

  // The bamboo whisk. (tx, ty) is where the tips touch the tea, lean is its tilt.
  const LONG = 66;
  function whiskColour(u, v) {
    if (u < 0) return null;
    const wide = u < 27 ? 6 - Math.sin(u / 27 * 3.14) * 0.9 : u < 32 ? 6 : 6 + Math.pow((u - 32) / 34, 0.8) * 13;
    const k = v / wide;
    if (Math.abs(k) > 1 || u > LONG - k * k * 6) return null;
    if (u < 32) {
      const lip = Math.pow((u - 3) / 3, 2) + k * k;
      if (u < 3 && lip > 1) return null;
      if (lip < 0.42) return C.tie;
      if (u > 25 && Math.floor(u) % 3 === 0) return C.tie;
      if (Math.floor(u) === 15) return C.woodDark;
      return k < -0.45 ? C.woodLight : k > 0.4 ? C.woodDark : C.wood;
    }
    const tine = ((k + 1) * 5.5) % 1;
    if (u > LONG - 5 - k * k * 6) return tine < 0.55 ? C.ring : null;   // tips dipped in the tea
    if (tine < 0.6) return k < -0.3 ? C.woodLight : C.wood;
    return u < 44 ? C.woodDark : u < 52 ? C.tie : null;
  }
  function whisk(tx, ty, lean) {
    const s = Math.sin(lean), c = Math.cos(lean);
    const at = (x, y) => { const dx = x - tx, dy = y - ty; return whiskColour(LONG + dy * c - dx * s, dx * c + dy * s); };
    for (let y = Math.floor(ty - 76); y < ty + 12; y++) for (let x = Math.floor(tx - 26); x < tx + 52; x++) {
      const colour = at(x, y);
      if (colour) dot(x, y, colour);
      else if (y < ty - 7 && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) dot(x, y, C.line);
    }
  }

  const camera = [
    ["#345932", "M10 1H22V3H24V6H30V8H32V25H30V27H2V25H0V8H2V6H8V3H10Z M3 3H7V6H3Z"],
    ["#FFF9E8", "M12 3H20V5H22V8H29V9H30V24H29V25H3V24H2V9H3V8H10V5H12Z"],
    ["#B5CF6E", "M2 12H30V24H29V25H3V24H2Z"], ["#92AC58", "M2 22H30V24H29V25H3V24H2Z"],
    ["#ED8394", "M25 9H28V11H25Z"],
    ["#345932", "M13 8H19V9H21V11H23V13H24V19H23V21H21V23H19V24H13V23H11V21H9V19H8V13H9V11H11V9H13Z"],
    ["#FFF9E8", "M13 10H19V11H21V13H22V19H21V21H19V22H13V21H11V19H10V13H11V11H13Z"],
    ["#345932", "M14 12H18V13H19V14H20V18H19V19H18V20H14V19H13V18H12V14H13V13H14Z"],
    ["#FFF9E8", "M14 13H16V15H14Z"],
  ].map(([c, d]) => [c, new Path2D(d)]);
  function drawCamera(lift, flash) {
    pen.save();
    pen.translate(CX - 16, Math.round(CY - 14 - lift) + UP);
    pen.fillStyle = C.cream;                                  // cream sticker edge
    for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [0, 2], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      pen.save(); pen.translate(x, y); pen.fill(camera[0][1]); pen.restore();
    }
    for (const [c, shape] of camera) { pen.fillStyle = c; pen.fill(shape); }
    pen.restore();
    if (flash) for (const [x, y, w, h] of [[13, -17, 1, 9], [9, -13, 9, 1], [12, -14, 3, 3], [21, -20, 1, 3], [20, -19, 3, 1]]) dot(CX + x, CY + y, C.cream, w, h);
  }
  function target(f, amount) {
    const parts = 24;
    for (let a = 0; a < 720 * amount; a++) {
      const t = a / 720;
      if ((t * parts + f * 0.06) % 1 < 0.55) dot(CX - 0.5 + Math.cos(t * 6.283 - 1.57) * 34, CY - 0.5 + Math.sin(t * 6.283 - 1.57) * 34, C.cream, 2, 2);
    }
  }
  function blink() {                                          // the pearl's eyes, in cup-frame.webp
    for (const [x, y] of [[27.3, 20.5], [37.8, 17.8]]) {
      dot(x - 2, y - 2, "#FDE9BC", 4, 5);
      dot(x - 2, y, "#3B4003", 3, 1);
    }
  }

  const PATH = [[-13, 3], [-5, -3], [5, 2], [12, -2], [6, 4], [-4, -2]];   // the whisking zigzag
  function draw(f) {
    pen.clearRect(0, 0, W, H + UP);
    if (f < POUR) {
      const fall = Math.min(CY, -UP + f * 38);
      if (f > 3) tea(f, Math.min(1, Math.pow((f - 3) / (POUR - 5), 0.6)), 0, 4, 0, false);
      if (f < POUR - 2) stream(f, f > POUR - 6 ? -UP + (f - POUR + 6) * 34 : -UP, fall);
      return;
    }
    const loop = Math.floor((f - POUR) / (WHISK + REST)), g = (f - POUR) % (WHISK + REST);
    if (g < WHISK) {
      const down = Math.max(0, 4 - g) * 26;
      const up = Math.max(0, g - (WHISK - 4)) * 30;
      const busy = g >= 4 && g < WHISK - 3;
      const [x, y] = busy ? PATH[g % PATH.length] : [0, 0];
      const froth = loop ? 1 - Math.sin(g / WHISK * 3.14) * 0.35 : Math.pow(g / WHISK, 0.8);
      tea(f, 1, froth, x, y + 4, false);
      whisk(CX + x + (down + up) * 0.35, CY + 17 + y - down - up, 0.3 + (busy ? x * 0.009 : 0));
    } else {
      const r = g - WHISK, last = REST - r;
      tea(f, 1, 1, 0, 0, true);
      target(f, last < 4 ? last / 4 : Math.min(1, r / 6));
      if (r > 1 && last > 2) drawCamera([, , -3, 3, 1][r] || 0, r > 9 && r < 13);
    }
    if (g % 37 === 20 || g % 37 === 21) blink();
  }

  const still = matchMedia("(prefers-reduced-motion:reduce)");
  let frame = 0, before = 0, paused = false, request;
  function tick(now) {
    request = requestAnimationFrame(tick);
    if (paused || now - before < 1000 / fps || !mug.offsetWidth) return;
    before = now;
    draw(still.matches ? POUR + WHISK + 20 : frame++);
  }
  request = requestAnimationFrame(tick);
  return {
    canvas, draw,
    replay() { frame = 0; },
    pause() { paused = true; canvas.hidden = true; },
    resume() { paused = false; canvas.hidden = false; },
    stop() { cancelAnimationFrame(request); canvas.remove(); },
  };
}
