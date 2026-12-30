// How the quiz works. To change words, scores or links, use content.js instead.

const $ = (id) => document.getElementById(id);
const screens = [...document.querySelectorAll("main")];
const answers = { craving: null, drink: null };
let photoUrl = null;
let photoMood = "other";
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

  clearTimeout(checkingTimer);
  stopCamera();
  if ($("share").open) $("share").close();
  if (tea) drawResult(tea);
  if (name === "cup") drawCup();
  if (name === "checking") {
    checkingTimer = setTimeout(() => swap("result-" + MATCHES[answers.craving]), CHECKING_TIME);
  }

  screens.forEach((s) => { s.hidden = s !== screen; });
  const backdrop = $("backdrop");
  backdrop.className = screen.dataset.backdrop || "";
  // Question and result screens carry a plain colour out to the window's edges.
  backdrop.style.backgroundColor = tea ? "var(--theme)" : "";
  if (tea) backdrop.classList.add(tea);
  document.title = tea ? `My Una is ${TEAS[tea].name}` : "What's Your Una?";
  fit();
  scrollTo(0, 0);
  const title = screen.querySelector("h1");
  title.tabIndex = -1;
  if (show.ready) title.focus({ preventScroll: true });
  show.ready = true;
}

/* ---------- Fitting the design to the window ----------
   The screens keep their design sizes (390 x 844 or 1440 x 900)
   and are scaled as one piece. */

const wide = matchMedia(document.querySelector('link[href="css/desktop.css"]').media);

function fit() {
  const [w, h] = wide.matches ? [1440, 900] : [390, 844];
  const winW = document.documentElement.clientWidth, winH = innerHeight;
  const byWidth = winW / w;
  // Short phone screens shrink a little, then scroll, so text stays readable.
  const smallest = wide.matches ? 0 : 0.86 * Math.min(1, byWidth);
  const scale = Math.min(byWidth, Math.max(winH / h, smallest), 1.4);
  const stage = $("stage");
  stage.style.width = w + "px";
  stage.style.height = h + "px";
  const left = Math.max(0, (winW - w * scale) / 2), top = Math.max(0, (winH - h * scale) / 2);
  stage.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
  $("app").style.height = Math.max(winH, h * scale) + "px";
}

/* ---------- Photo ----------
   The photo is only read inside this browser. It is never uploaded. */

const NOTE = $("photo-note").textContent;
const note = (text) => { $("photo-note").textContent = text; };
let stream = null;

function stopCamera() {
  camera.request++;
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  $("live").hidden = true;
  $("live").srcObject = null;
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
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = url;
  photoMood = readMood(img);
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

function drawCup() {
  const m = PHOTO_MESSAGES[photoMood];
  $("cup-title").setAttribute("aria-label", `${m.line1} ${m.line2}`);
  $("cup-line-1").textContent = m.line1;
  $("cup-line-2").textContent = m.line2;
  $("cup-tip").innerHTML = m.tip;
  $("cup-photo").src = photoUrl;
}

/* ---------- Result ---------- */

const spark = (shape, left, top, colour, scale) =>
  `<svg class="spark" width="1" height="1" style="left:${left}px;top:${top}px" aria-hidden="true" fill="var(--${colour})" shape-rendering="crispEdges"><use href="#${shape}" transform="scale(${scale})"/></svg>`;

function flowers(score) {
  return [1, 2, 3, 4, 5].map((n) => {
    const fill = score >= n ? "" : score >= n - 0.5 ? ' clip-path="url(#half)"' : null;
    return `<svg class="floret" viewBox="0 0 24 24" aria-hidden="true"><use href="#flower" class="outline"/>${fill === null ? "" : `<g${fill}><use href="#flower" class="filled"/></g>`}</svg>`;
  }).join("");
}

function drawResult(id) {
  const tea = TEAS[id], tin = tea.tin;
  // Keeps names such as "Hoji No. 4" on one line. There is no drink line if Question 2 was skipped.
  const drinkLine = answers.drink ? DRINK_LINES[answers.drink].replace("[tea]", tea.name.replaceAll(" ", "\u00a0")) : "";
  const ratings = Object.entries(tea.scores).map(([label, score]) =>
    `<div class="rating"><span>${label}</span><div class="blossoms" role="img" aria-label="${score} out of 5">${flowers(score)}</div></div>`).join("");
  $("result").className = "result " + id;
  $("result").innerHTML = `
    <section class="product">
      <h1 aria-label="Meet Your Una: ${tea.name}"><svg width="390" height="80" viewBox="0 0 390 80" fill="currentColor" aria-hidden="true"><defs><path id="arc-result" d="M20 65Q195 35 370 65"/></defs><text><textPath href="#arc-result" startOffset="50%" text-anchor="middle">Meet Your Una</textPath></text></svg></h1>
      <div class="reveal"><div class="group">
        <div class="shade"></div>
        <svg class="tin" viewBox="${tin.viewBox}" role="img" aria-label="Una Matcha ${tea.name}, 30 grams">
          <defs><clipPath id="pack"><path transform="${tin.move}" d="${tin.outline}"/></clipPath></defs>
          <image href="images/tin-${id}.webp" width="${tin.width}" height="${tin.height}" clip-path="url(#pack)"/>
        </svg>
        <img src="images/mascot.webp" class="pearl pixel" alt="">
      </div>${spark("shine", 42, 66, "oat", 1)}${spark("shine", 54, 47, "oat", 0.52)}${spark("heart", 312, 61, tea.heart, 1.1)}${spark("shine", 353, 143, "oat", 0.86)}${spark("heart", 37, 161, "berry", 0.78)}</div>
      <h2>${tea.name}</h2>
      <p><span>${tea.text}</span>${drinkLine && ` <span class="drink-line">${drinkLine}</span>`}</p>
    </section>
    <section class="data">
      <div class="ratings">${ratings}</div>
      <a class="pill" href="${tea.link}" target="_blank" rel="noopener">Take ${tea.name} home<svg width="22" height="22" aria-hidden="true"><use href="#arrow"/></svg></a>
      <button class="pill share-action"><svg width="22" height="22" aria-hidden="true"><use href="#upload"/></svg>Share my Una</button>
      <a class="again" href="#welcome">Try again</a>
    </section>`;
  $("result").querySelector(".share-action").onclick = () => openShare(id);
  $("result").querySelector(".again").onclick = startOver;
}

function startOver() {
  answers.craving = answers.drink = null;
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = null;
  document.querySelectorAll(".option").forEach((o) => o.setAttribute("aria-pressed", "false"));
  document.querySelectorAll(".question .pill").forEach((b) => { b.disabled = true; });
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
  const picked = wide.matches ? landscape : portrait;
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
    screen.querySelector(".pill").disabled = false;
  };
});
$("take").onclick = takePhoto;
$("choose").onclick = () => $("photo-file").click();
[$("camera-file"), $("photo-file")].forEach((input) => {
  input.onchange = () => { usePhoto(input.files[0]); input.value = ""; };
});

addEventListener("hashchange", show);
addEventListener("resize", fit);
show();
