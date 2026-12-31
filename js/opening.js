// Paper movement: the stop-motion opening, and the cream paper between screens.
// It is only decoration. The quiz works the same without this file.

(() => {
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion:reduce)");

  /* ---------- Between screens ----------
     A sheet of cream paper slides up and away in five steps, in under half a second.
     It never blocks a tap. */

  const paper = document.getElementById("paper");

  addEventListener("hashchange", () => {
    if (still.matches) return;
    const poses = ["none", "translateY(-14%) rotate(1deg)", "translateY(-40%) rotate(-1deg)", "translateY(-72%) rotate(1deg)", "translateY(-106%)", "translateY(-106%)"];
    paper.getAnimations().forEach((old) => old.cancel());
    paper.animate(poses.map((transform) => ({ transform, easing: "step-end" })), 450);
  });

  /* ---------- Your cup ----------
     css/una.css drops the Polaroid in and develops the photo. One small sparkle burst ends it. */

  const cup = document.getElementById("cup");
  cup.addEventListener("animationend", (event) => {
    if (event.animationName !== "develop") return;
    cup.classList.remove("fresh");
    const photo = event.target.getBoundingClientRect();
    Magic.burst(photo.right, photo.top, 10);
  });

  /* ---------- Opening ----------
     index.html adds the "opening" class before the first paint, once per visit.
     css/una.css moves the pieces. Removing the class shows the finished screen. */

  if (!root.classList.contains("opening")) return;

  const welcome = document.getElementById("welcome");
  const find = (name) => welcome.querySelector(name);
  const STOPS = ["pointerdown", "keydown", "hashchange", "resize"];

  // How far each piece must travel to be just off this screen, tilt included.
  // offsetTop ignores the movement itself. #stage may be scaled, so work in its units.
  const stage = document.getElementById("stage"), scale = stage.getBoundingClientRect().width / stage.offsetWidth;
  const above = stage.getBoundingClientRect().top / scale, tall = innerHeight / scale;
  const title = find(".title"), stand = find(".stand");
  welcome.style.setProperty("--rise", tall - above - title.offsetTop + 30 + "px");
  welcome.style.setProperty("--drop", above + stand.offsetTop + stand.offsetHeight + 30 + "px");

  function finish() {
    root.classList.remove("opening");
    STOPS.forEach((type) => removeEventListener(type, skip, true));
  }

  function skip(event) {
    // A press on something that has already appeared must count, even while it is still rising.
    // So everything holds still under the finger, and the opening finishes after the click.
    if (event.type === "pointerdown" && event.target.closest("button, a")) {
      welcome.getAnimations({ subtree: true }).forEach((movement) => movement.pause());
      addEventListener("click", finish, { once: true });
      addEventListener("pointercancel", finish, { once: true });
      addEventListener("pointerup", () => setTimeout(finish, 400), { once: true });
      return;
    }
    // Before the button appears, a tap only skips. It must not also press what it uncovers.
    if (event.type === "pointerdown") {
      const swallow = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
      addEventListener("click", swallow, { capture: true, once: true });
      const letGo = () => setTimeout(() => removeEventListener("click", swallow, true), 400);
      addEventListener("pointerup", letGo, { once: true });
      addEventListener("pointercancel", letGo, { once: true });
    }
    finish();
  }

  STOPS.forEach((type) => addEventListener(type, skip, true));
  still.addEventListener("change", finish, { once: true });
  welcome.addEventListener("animationstart", (event) => {
    if (event.animationName !== "pop") return;
    const heart = event.target.getBoundingClientRect();
    Magic.burst(heart.x + heart.width / 2, heart.y + heart.height / 2, 10);
  });
  find(".btn").addEventListener("animationend", finish, { once: true });
})();
