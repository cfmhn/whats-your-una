// How the quiz works. To change words, scores or links, use content.js instead.

const $ = (id) => document.getElementById(id);
const screens = [...document.querySelectorAll("main")];
const answers = { craving: null, drink: null };
let photoUrl = null;
let photoMood = "other";
let notMatcha = null; // The message for a photo that isn't a matcha, or null.
let photoTurn = 0;    // Goes up when the visitor picks another photo or leaves, so an old check is ignored.
let checkingTimer;

/* ---------- Moving between screens ----------
   The address ends in the screen's name, such as #craving,
   so the browser's own Back button works too. */

const go = (name) => { location.hash = name; };
const swap = (name) => location.replace("#" + name);

function show() {
  const name = location.hash.slice(1) || "welcome";
  const tea = name.startsWith("result-") ? name.slice(7) : null;
  if (name === "cup" && !photoUrl) return swap("photo");
  if ((name === "drink" || name === "checking") && !answers.craving) return swap("craving");
  if (name === "checking" && !answers.drink) return swap("drink");
  if (tea && !Object.hasOwn(TEAS, tea)) return swap("welcome");

  const screen = tea ? $("result") : screens.find((s) => s.id === name);
  if (!screen || name === "result") return swap("welcome");

  photoTurn++;
  clearTimeout(checkingTimer);
  Sound.hush();
  stopCamera();
  if ($("share").open) $("share").close();
  if (tea) drawResult(tea);
  if (name === "photo") {
    cupWhisk.replay();
    PhotoCheck.load(); // Starts the download now, so it's ready when a photo is picked.
  }
  if (name === "cup") drawCup();
  if (name === "checking") {
    Sound.play("whisk");
    checkingTimer = setTimeout(() => swap("result-" + MATCHES[answers.craving]), CHECKING_TIME);
  }

  screens.forEach((s) => { s.hidden = s !== screen; });
  document.title = tea ? `My Una is ${TEAS[tea].name}` : "What's Your Una?";
  fit();
  scrollTo(0, 0);
  const title = screen.querySelector("h1");
  title.tabIndex = -1;
  if (show.ready) title.focus({ preventScroll: true });
  if (tea) Sound.play("chime");
  show.ready = true;
}

/* ---------- Fitting the design to the window ----------
   The screens keep their design sizes (390 x 844 or 1440 x 900)
   and are scaled as one piece. On phones each screen fills the window,
   down to its least height (data-fluid in index.html), so nothing shrinks. */

const layout = (file) => matchMedia(document.querySelector(`link[href="css/${file}.css"]`).media);
const wide = layout("desktop"), sideways = layout("landscape");

function fit() {
  // Colours fill the whole window. Words and buttons keep clear of notches and browser bars.
  const safe = getComputedStyle($("safe"));
  const [above, right, below, left] = ["Top", "Right", "Bottom", "Left"].map((side) => parseFloat(safe["padding" + side]));
  const fullH = $("safe").offsetHeight;
  const winW = document.documentElement.clientWidth - left - right, winH = fullH - above - below;
  const size = document.querySelector("main:not([hidden])")?.dataset ?? {};
  let w, h, scale;
  if (sideways.matches) {
    // A phone on its side: fills the window, and shrinks a little before it scrolls.
    const least = Number(size.short);
    scale = Math.min(winW / 560, Math.max(0.8, Math.min(1.1, winH / least)));
    w = Math.min(900, winW / scale);
    h = Math.max(least, winH / scale);
  } else {
    [w, h] = wide.matches ? [1440, 900] : [390, 844];
    // Welcome does the same on computers (data-wide): its pearl shrinks before anything else.
    const least = Number(wide.matches ? size.wide : size.fluid);
    scale = Math.min(winW / w, Math.max(winH / h, !least ? 0 : wide.matches ? Math.min(1, winH / least) : 1), 1.4);
    if (least) h = Math.max(least, winH / scale);
  }
  const stage = $("stage");
  stage.style.width = w + "px";
  stage.style.height = h + "px";
  const x = left + Math.max(0, (winW - w * scale) / 2), y = above + Math.max(0, (winH - h * scale) / 2);
  stage.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  // On very wide windows the colours reach past the stage. Your cup uses this to stay in the middle of each colour.
  stage.style.setProperty("--spare", Math.max(0, (winW / scale - w) / 2) + "px");
  $("app").scrollTop = 0; // The browser jumps to #photo and the rest by itself. That would slide them under the notch.
  // The share window isn't scaled, so its sound button copies the place and size of this one.
  const corner = wide.matches ? [w - 96, 32] : [w - 64, 8];
  $("share").style.setProperty("--sound-place", `translate(${x + corner[0] * scale}px, ${y + corner[1] * scale}px) scale(${scale})`);
  $("app").style.height = Math.max(fullH, above + h * scale + below) + "px";
}

/* ---------- Photo ----------
   The photo is only read inside this browser. It is never uploaded. */

const NOTE = $("photo-note").textContent;
const note = (text) => { $("photo-note").textContent = text; };
let stream = null;

// The moving cup (js/cup-whisk.js). It steps aside while the live camera is in the cup.
const mug = $("photo").querySelector(".mug");
const cupWhisk = startCupWhisk(mug);

function whiskCup(on) {
  if (on) cupWhisk.resume(); else cupWhisk.pause();
  mug.classList.toggle("whisking", on); // Hides the still camera icon and dashed circle.
}

function stopCamera() {
  camera.request++;
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  $("live").hidden = true;
  $("live").srcObject = null;
  whiskCup(true);
  $("take").querySelector("span").textContent = "Take a photo";
  note(NOTE);
}

const camera = { request: 0 };

async function takePhoto() {
  if (stream) return snap();
  // Phones open their own camera app. Computers use the webcam inside the cup.
  if (matchMedia("(pointer:coarse)").matches || !navigator.mediaDevices) return $("camera-file").click();
  const request = ++camera.request;
  try {
    const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    if (request !== camera.request) return opened.getTracks().forEach((t) => t.stop());
    stream = opened;
    const live = $("live");
    live.srcObject = stream;
    live.classList.toggle("mirror", stream.getVideoTracks()[0].getSettings().facingMode !== "environment");
    live.hidden = false;
    whiskCup(false);
    await live.play();
    $("take").querySelector("span").textContent = "Snap it!";
    note("Hold your cup inside the circle.");
  } catch {
    if (request !== camera.request) return;
    stopCamera();
    note("We can't reach a camera. Choose a photo instead.");
  }
}

function snap() {
  const live = $("live");
  if (!live.videoWidth) return;
  const size = Math.min(live.videoWidth, live.videoHeight);
  const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
  canvas.getContext("2d").drawImage(live, (live.videoWidth - size) / 2, (live.videoHeight - size) / 2, size, size, 0, 0, size, size);
  canvas.toBlob(usePhoto, "image/jpeg", 0.92);
}

async function usePhoto(file) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    return note("That photo won't open. Try a JPG or PNG.");
  }
  const turn = ++photoTurn;
  const waiting = setTimeout(() => { if (turn === photoTurn) note("Checking your cup..."); }, 300);
  const isMatcha = await PhotoCheck.isMatcha(img);
  clearTimeout(waiting);
  if (turn !== photoTurn) return URL.revokeObjectURL(url);
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = url;
  photoMood = readMood(img);
  notMatcha = isMatcha ? null : pickNotMatcha();
  $("cup").classList.add("fresh"); // Only a new photo drops in and develops.
  go("cup");
}

// Looks at a tiny copy of the middle of the photo: how bright, how green?
function readMood(img) {
  const n = 40;
  const canvas = Object.assign(document.createElement("canvas"), { width: n, height: n });
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  const size = Math.min(img.naturalWidth, img.naturalHeight) * 0.7;
  pen.drawImage(img, (img.naturalWidth - size) / 2, (img.naturalHeight - size) / 2, size, size, 0, 0, n, n);
  const px = pen.getImageData(0, 0, n, n).data;
  let light = 0, green = 0;
  for (let i = 0; i < px.length; i += 4) {
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    light += 0.299 * r + 0.587 * g + 0.114 * b;
    if (g > r * 1.04 && g > b * 1.15 && g > 40) green++;
  }
  const count = n * n;
  if (light / count < 55) return "dark";
  return green / count > 0.22 ? "green" : "other";
}

let lastNotMatcha;
function pickNotMatcha() {
  const others = NOT_MATCHA_MESSAGES.filter((m) => m !== lastNotMatcha);
  return lastNotMatcha = others[Math.floor(Math.random() * others.length)];
}

function drawCup() {
  const m = notMatcha ?? PHOTO_MESSAGES[photoMood];
  // A photo that isn't a matcha gets three choices instead of the usual two.
  const extra = ["cup-retry", "cup-promise", "cup-skip"];
  $("cup").querySelectorAll(".details > button").forEach((b) => { b.hidden = extra.includes(b.id) !== Boolean(notMatcha); });
  $("cup").dataset.short = notMatcha ? 330 : 300; // One more button needs a little more height on a sideways phone.
  $("cup-title").setAttribute("aria-label", `${m.line1} ${m.line2}`);
  $("cup-line-1").textContent = m.line1;
  $("cup-line-2").textContent = m.line2;
  $("cup-tip").innerHTML = m.tip;
  $("cup-caption").textContent = m.caption;
  $("cup-photo").src = photoUrl;
}

/* ---------- Result ---------- */

// "row" keeps the flowers filling in order, one after another.
function flowers(score, row) {
  return [1, 2, 3, 4, 5].map((n) => {
    const fill = score >= n ? "" : score >= n - 0.5 ? ' clip-path="url(#half)"' : null;
    return `<svg class="floret" viewBox="0 0 24 24" aria-hidden="true"><use href="#flower" class="outline"/>${fill === null ? "" : `<g${fill}><use href="#flower" class="filled" style="--n:${row * 5 + n}"/></g>`}</svg>`;
  }).join("");
}

function drawResult(id) {
  const tea = TEAS[id], tin = tea.tin;
  // Keeps names such as "Hoji No. 4" on one line. There is no drink line if Question 2 was skipped.
  const drinkLine = answers.drink ? DRINK_LINES[answers.drink].replace("[tea]", tea.name.replaceAll(" ", "\u00a0")) : "";
  const ratings = Object.entries(tea.scores).map(([label, score], row) =>
    `<div class="score"><span>${label}</span><div class="blossoms" role="img" aria-label="${score} out of 5">${flowers(score, row)}</div></div>`).join("");
  $("result").className = "scene result " + id;
  $("result").innerHTML = `
    <button class="sound" data-sound aria-label="Sound"><svg class="on" aria-hidden="true"><use href="#sound-on"/></svg><svg class="off" aria-hidden="true"><use href="#sound-off"/></svg></button>
    <section class="details">
      <h1 class="eyebrow" aria-label="Meet Your Una: ${tea.name}">Meet Your Una</h1>
      <h2 class="title">${tea.name}</h2>
      <p class="lead">${tea.text}</p>
      ${drinkLine && `<p class="lead">${drinkLine}</p>`}
      <div class="scores">${ratings}</div>
      <div class="actions">
        <a class="btn" href="${tea.link}" target="_blank" rel="noopener"><span>Take ${tea.name} home</span><svg aria-hidden="true"><use href="#arrow"/></svg></a>
        <button class="btn line share-action"><svg aria-hidden="true"><use href="#upload"/></svg>Share my Una</button>
      </div>
      <a class="link again" href="#welcome">Try again</a>
    </section>
    <section class="art">
      <div class="tin">
        <svg viewBox="${tin.viewBox}" role="img" aria-label="Una Matcha ${tea.name}, 30 grams">
          <defs><clipPath id="pack"><path transform="${tin.move}" d="${tin.outline}"/></clipPath></defs>
          <image href="images/tin-${id}.webp" width="${tin.width}" height="${tin.height}" clip-path="url(#pack)"/>
        </svg>
        <img src="images/mascot.webp" alt="">
      </div>
    </section>`;
  Sound.label();
  $("result").querySelector(".share-action").onclick = () => openShare(id);
  $("result").querySelector(".again").onclick = startOver;
}

function forgetPhoto() {
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = null;
  notMatcha = null;
}

function startOver() {
  answers.craving = answers.drink = null;
  forgetPhoto();
  document.querySelectorAll(".option").forEach((o) => o.setAttribute("aria-pressed", "false"));
  document.querySelectorAll(".question .btn").forEach((b) => { b.disabled = true; });
}

/* ---------- Share ---------- */

let shareFile = null;
let shareUrls = [];

// "Find out at ..." appears only when APP_LINK is filled in (js/content.js).
const shareLine = APP_LINK && `Find out at ${APP_LINK.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;

// Returns the card's address, with the small line drawn on a copy if there is a link.
async function shareCard(id, shape) {
  const path = `images/share/${id}-${shape}.png`;
  if (!shareLine) return path;
  try {
    const img = new Image();
    img.src = path;
    await Promise.all([img.decode(), document.fonts.load("500 30px Outfit")]);
    const canvas = Object.assign(document.createElement("canvas"), { width: img.naturalWidth, height: img.naturalHeight });
    const pen = canvas.getContext("2d");
    const [x, y, size, room] = shape === "portrait" ? [540, 1794, 32, 780] : [417, 752, 24, 500];
    pen.drawImage(img, 0, 0);
    pen.fillStyle = getComputedStyle($("result")).color;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = `500 ${size}px Outfit`;
    // A long link shrinks to fit the card.
    pen.font = `500 ${size * Math.min(1, room / pen.measureText(shareLine).width)}px Outfit`;
    pen.fillText(shareLine, x, y);
    const url = URL.createObjectURL(await new Promise((done) => canvas.toBlob(done, "image/png")));
    shareUrls.push(url);
    return url;
  } catch {
    return path; // Opened without Live Server: show the plain card.
  }
}

async function openShare(id) {
  const name = TEAS[id].name;
  shareUrls.forEach((url) => URL.revokeObjectURL(url));
  shareUrls = [];
  const screen = location.hash;
  const [landscape, portrait] = await Promise.all([shareCard(id, "landscape"), shareCard(id, "portrait")]);
  if (location.hash !== screen || $("share").open) return;
  const picked = wide.matches || sideways.matches ? landscape : portrait;
  $("share-wide").srcset = landscape;
  $("share-tall").src = portrait;
  $("share-tall").alt = `My Una is ${name}. What's yours?${shareLine && ` ${shareLine}`}`;
  $("share-save").href = picked;
  $("share-save").download = `my-una-is-${id}.png`;
  // Opened without Live Server, the picture opens in a new tab to save from there.
  if (location.protocol === "file:") $("share-save").target = "_blank";
  $("share-send").hidden = true;
  shareFile = null;
  $("share").showModal();
  // The Share button appears only where the browser can send pictures to other apps.
  try {
    const blob = await (await fetch(picked)).blob();
    const file = new File([blob], `my-una-is-${id}.png`, { type: "image/png" });
    if ($("share-save").getAttribute("href") !== picked || !navigator.canShare?.({ files: [file] })) return;
    shareFile = file;
    $("share-send").hidden = false;
  } catch { /* Save image still works. */ }
}

$("share-send").onclick = () => navigator.share({ files: [shareFile], text: $("share-tall").alt }).catch(() => {});
$("share-close").onclick = () => $("share").close();

/* ---------- Buttons ---------- */

document.querySelectorAll("[data-go]").forEach((b) => { b.onclick = () => go(b.dataset.go); });
document.querySelectorAll("[data-back]").forEach((b) => {
  const from = b.closest("main").id;
  b.onclick = () => go(from === "drink" ? "craving" : from === "craving" && photoUrl ? "cup" : "welcome");
});
document.querySelectorAll(".option").forEach((option) => {
  option.onclick = () => {
    const screen = option.closest("main");
    screen.querySelectorAll(".option").forEach((o) => o.setAttribute("aria-pressed", String(o === option)));
    answers[screen.id] = option.dataset.answer;
    screen.querySelector(".btn").disabled = false;
  };
});
$("cup-promise").onclick = () => { notMatcha = null; show(); };
$("cup-skip").onclick = () => { forgetPhoto(); go("craving"); };
$("take").onclick = takePhoto;
$("choose").onclick = () => $("photo-file").click();
[$("camera-file"), $("photo-file")].forEach((input) => {
  input.onchange = () => { usePhoto(input.files[0]); input.value = ""; };
});

// The pearl stops whisking while the tab is hidden.
document.addEventListener("visibilitychange", () => document.documentElement.classList.toggle("away", document.hidden));

addEventListener("hashchange", show);
addEventListener("resize", fit);
// Turning the phone swaps the share card, so the saved picture matches the one on screen.
sideways.addEventListener("change", () => {
  if (!$("share").open) return;
  $("share").close();
  openShare(location.hash.slice(8));
});
show();
