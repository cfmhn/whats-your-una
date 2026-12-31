// Soft sounds, made in the browser. There are no audio files.
// Nothing plays until the visitor's first click, tap or key press.

const Sound = (() => {
  const KEY = "una-sound";
  let on = true;
  try { on = localStorage.getItem(KEY) !== "off"; } catch { /* Private window: sound still works, the choice isn't kept. */ }
  let ctx = null;

  // One ringing tone that fades away by itself.
  function ring(audio, freq, start, volume, fade) {
    const tone = audio.createOscillator(), level = audio.createGain();
    tone.frequency.value = freq;
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(volume, start + 0.004);
    level.gain.exponentialRampToValueAtTime(0.0001, start + fade);
    tone.connect(level).connect(audio.destination);
    tone.start(start);
    tone.stop(start + fade);
  }

  // A cup set down on a saucer: a tiny knock, then a short ceramic ring.
  function tap(audio, start) {
    const length = Math.ceil(audio.sampleRate * 0.02);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    const knock = audio.createBufferSource(), soften = audio.createBiquadFilter(), level = audio.createGain();
    knock.buffer = buffer;
    soften.type = "lowpass";
    soften.frequency.value = 1800;
    level.gain.value = 0.07;
    knock.connect(soften).connect(level).connect(audio.destination);
    knock.start(start);
    ring(audio, 1460, start, 0.03, 0.12);
    ring(audio, 2510, start, 0.014, 0.08);
    ring(audio, 3890, start, 0.006, 0.05);
  }

  // Two small bells. The uneven overtones make them sound struck, not electronic.
  function chime(audio, start) {
    [[784, 0], [1175, 0.2]].forEach(([freq, wait]) => {
      ring(audio, freq, start + wait, 0.04, 1.8);
      ring(audio, freq * 1.003, start + wait, 0.02, 1.5);
      ring(audio, freq * 2.76, start + wait, 0.01, 0.6);
      ring(audio, freq * 5.4, start + wait, 0.003, 0.25);
    });
  }

  // Picking a card: a soft wooden pop that drops in pitch.
  function pick(audio, start) {
    const tone = audio.createOscillator(), level = audio.createGain();
    tone.frequency.setValueAtTime(430, start);
    tone.frequency.exponentialRampToValueAtTime(240, start + 0.07);
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(0.07, start + 0.005);
    level.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    tone.connect(level).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.16);
    ring(audio, 1460, start + 0.03, 0.01, 0.12);
  }

  // A bamboo whisk: soft brushed strokes that swell and settle, for about two seconds.
  let brush = null;
  function whisk(audio, start) {
    const long = 2.1, buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * long), audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / audio.sampleRate;
      const stroke = 0.15 + 0.85 * Math.sin(Math.PI * 6.5 * t) ** 2;
      data[i] = (Math.random() * 2 - 1) * stroke * Math.sin(Math.PI * t / long) ** 0.6;
    }
    const bristle = audio.createBiquadFilter(), level = audio.createGain();
    brush = audio.createBufferSource();
    brush.buffer = buffer;
    bristle.type = "bandpass";
    bristle.frequency.value = 2300;
    bristle.Q.value = 0.8;
    level.gain.value = 0.07;
    brush.connect(bristle).connect(level).connect(audio.destination);
    brush.start(start);
  }

  // Stops the whisk if the visitor leaves early.
  function hush() {
    brush?.stop();
    brush = null;
  }

  const sounds = { tap, pick, whisk, chime };

  function play(name) {
    if (!on || !ctx) return;
    try { sounds[name](ctx, ctx.currentTime + 0.01); } catch { /* The quiz carries on without sound. */ }
  }

  // Browsers only allow sound after the visitor does something.
  function wake() {
    if (!on) return;
    try {
      ctx ??= new AudioContext();
      if (ctx.state !== "running") ctx.resume().catch(() => {});
    } catch { /* No Web Audio here. */ }
  }

  const label = () => document.querySelectorAll("[data-sound]").forEach((b) => b.setAttribute("aria-pressed", String(on)));

  document.addEventListener("click", (event) => {
    const button = event.target.closest("button, a");
    if (button?.matches("[data-sound]")) {
      on = !on;
      try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* See above. */ }
      label();
      if (!on) ctx?.suspend().catch(() => {});
    }
    wake();
    if (button) play(button.matches(".option") ? "pick" : "tap");
  }, true);

  label();
  return { play, hush, label, sounds };
})();
