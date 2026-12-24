import { cfg } from "./config";
const A = cfg.time;
// Quarter-note grid, two eight-bar phrases.
const phrase = [
  64, 64, 64, 0, 64, 64, 64, 0, 64, 67, 60, 62, 64, 0, 0, 0, 65, 65, 65, 65, 65,
  64, 64, 64,
];
const melody = [
  ...phrase,
  64,
  62,
  62,
  64,
  62,
  0,
  67,
  0,
  ...phrase,
  67,
  67,
  65,
  62,
  60,
  0,
  0,
  0,
];
const chords = [
  [48, 55, 60, 64],
  [45, 52, 60, 64],
  [48, 55, 60, 64],
  [48, 55, 60, 64],
  [41, 48, 57, 60],
  [48, 55, 60, 64],
  [43, 50, 59, 62],
  [43, 53, 59, 62],
];
let ctx: AudioContext,
  bus: GainNode,
  start = 0,
  index = 0,
  timer = 0,
  sample: AudioBuffer | undefined;
export let enabled = true;
function note(n: number, at: number, v: number, len: number, pad = false) {
  for (const [multiple, level] of pad
    ? [
        [1, 1],
        [2, 0.13],
      ]
    : [
        [1, 1],
        [2, 0.29],
        [3.009, 0.105],
        [5.01, 0.043],
      ]) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = 440 * 2 ** ((n - 69) / 12) * multiple;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(v * level, at + (pad ? 0.34 : 0.013));
    g.gain.exponentialRampToValueAtTime(
      0.00005,
      at + len / Math.sqrt(multiple),
    );
    o.connect(g).connect(bus);
    o.start(at);
    o.stop(at + len + 0.1);
  }
}
export function stop() {
  clearInterval(timer);
  if (bus) {
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.035);
    const old = bus;
    setTimeout(() => old.disconnect(), 280);
  }
}
export function sound() {
  stop();
  try {
    ctx ??= new AudioContext();
    ctx.resume().catch(() => {});
    bus = ctx.createGain();
    bus.connect(ctx.destination);
    bus.gain.value = enabled ? cfg.volume : 0;
    start = ctx.currentTime;
    index = 0;
    for (const [i, c] of [
      [48, 55, 64],
      [45, 52, 60],
      [41, 48, 57],
      [43, 50, 59],
    ].entries()) {
      const t = start + (i * A.star) / 4;
      c.forEach((n, j) => {
        note(n, t, 0.112, 4.2, true);
        note(n + 12, t + j * 0.41, 0.114, 2.7);
      });
      note(c[2] + 19, t + 1.42, 0.05, 2);
    }
    [79, 84, 88, 91].forEach((n, i) =>
      note(n, start + A.lid + 0.15 + i * 0.124, 0.058, 2.1),
    );
    [48, 55, 60, 67, 72, 84].forEach((n) =>
      note(n, start + A.star, 0.103, 3.7),
    );
    if (cfg.musicPath && !sample)
      fetch(import.meta.env.BASE_URL + cfg.musicPath)
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .then((b) => (sample = b))
        .catch(() => {});
    function schedule() {
      if (index === 0 && sample && elapsed() > A.chorus - 0.55) {
        const source = ctx.createBufferSource();
        source.buffer = sample;
        source.loop = true;
        source.connect(bus);
        source.start(start + A.chorus);
        clearInterval(timer);
        return;
      }
      while (A.chorus + index * 0.315 < elapsed() + 0.45) {
        const k = index % 64,
          t = start + A.chorus + index * 0.315;
        const chord = k >= 60 ? chords[0] : chords[Math.floor(k / 4) % 8];
        if (k % 4 === 0) chord.forEach((n) => note(n, t, 0.082, 2.8, true));
        note(chord[[0, 1, 2, 1][k % 4]], t, 0.077, 1.6);
        if (melody[k]) {
          note(melody[k] + 12, t, 0.206, 1.84);
          note(melody[k], t, 0.088, 1.75);
        }
        index++;
      }
    }
    timer = window.setInterval(schedule, 140);
  } catch {
    /* Visual timeline runs independently when audio is unavailable. */
  }
}
export function elapsed() {
  return ctx?.state === "running" ? ctx.currentTime - start : -1;
}
export function toggle() {
  enabled = !enabled;
  if (bus)
    bus.gain.setTargetAtTime(enabled ? cfg.volume : 0, ctx.currentTime, 0.06);
}
export function pause(hidden: boolean) {
  if (ctx) (hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
}
