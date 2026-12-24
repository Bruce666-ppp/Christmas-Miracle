import { cfg } from "./config";
import { forest, glow, mix, seeded } from "./world";
import * as audio from "./audio";
import { tree } from "./tree";
const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const bg = $<HTMLCanvasElement>("#forest"),
  snow = $<HTMLCanvasElement>("#snow"),
  c = snow.getContext("2d")!;
const stage = $("#stage"),
  gift = $("#gift"),
  main = $("main"),
  wish = $("section"),
  replay = $("#replay"),
  music = $("#music"),
  A = cfg.time;
Object.entries(cfg.colors).forEach(([k, v]) =>
  document.body.style.setProperty("--" + k, v),
);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let low = navigator.hardwareConcurrency <= 4,
  draw: ReturnType<typeof tree> = null;
let w = 0,
  h = 0,
  dpr = 1,
  portrait = false,
  t = -1,
  now = 0,
  last = 0,
  angle = 0,
  zoom = 1,
  pulse = -5,
  touched = -5,
  x = 0,
  y = 0,
  size = 0,
  slow = 0;
let started = false;
const rnd = seeded(),
  flakes = Array.from({ length: cfg.snow + cfg.particles }, () => [
    rnd(),
    rnd(),
    rnd(),
    rnd(),
  ]);
function resize() {
  w = innerWidth;
  h = innerHeight;
  portrait = w <= h;
  dpr = Math.min(devicePixelRatio, low ? 1 : 1.75);
  for (const el of [snow, bg]) {
    el.width = w * dpr;
    el.height = h * dpr;
    el.getContext("2d")!.scale(dpr, dpr);
  }
  forest(bg.getContext("2d")!, w, h);
}
resize();
window.addEventListener("resize", resize);
function init() {
  try {
    draw = tree(stage, low);
  } catch {
    draw = null;
  }
}
setTimeout(init, 180);
function openGift() {
  if (started) return;
  started = true;
  t = 0;
  audio.sound();
  main.inert = true;
  replay.hidden = false;
  [cfg.heading, ...cfg.lines].forEach((v, i) => {
    const el = document.createElement(i ? "p" : "h2");
    el.textContent = v;
    el.style.opacity = "0";
    wish.append(el);
  });
}
gift.onclick = openGift;
$("#open").onclick = openGift;
const pointers = new Map<number, PointerEvent>();
replay.onclick = () => {
  started = false;
  audio.stop();
  $("output").textContent = "";
  t = -1;
  angle = 0;
  zoom = 1;
  pulse = touched = -5;
  pointers.clear();
  wish.replaceChildren();
  main.inert = false;
  main.hidden = false;
  replay.hidden = true;
};
music.onclick = () => {
  audio.toggle();
  music.setAttribute("aria-pressed", String(audio.enabled));
};
let timeout = 0;
$("#share").onclick = async () => {
  try {
    if (navigator.share) {
      await navigator.share({
        title: cfg.share,
        text: cfg.description,
        url: cfg.url,
      });
      return;
    }
  } catch (e) {
    if ((e as Error).name === "AbortError") return;
  }
  const out = $("output");
  try {
    await navigator.clipboard.writeText(cfg.url);
    out.textContent = "链接已复制，快把这份圣诞祝福分享给朋友吧。";
  } catch {
    out.textContent = cfg.url;
  }
  clearTimeout(timeout);
  timeout = window.setTimeout(() => (out.textContent = ""), 4800);
};
function distance() {
  let [a, b] = pointers.values();
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
}
function magnify(scale: number) {
  zoom = Math.min(1.1, Math.max(0.75, zoom * scale));
  touched = now;
}
stage.onpointerdown = (e) => {
  if (t < A.star) return;
  stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, e);
  touched = now;
  if (
    Math.hypot(e.clientX - x, e.clientY - y + size * 0.438) <
    Math.max(28, size * 0.074)
  )
    pulse = now;
};
stage.onpointermove = (e) => {
  const before = pointers.get(e.pointerId);
  if (!before) return;
  const d = pointers.size === 2 ? distance() : 0;
  pointers.set(e.pointerId, e);
  if (d) magnify(distance() / d);
  else angle += ((e.clientX - before.clientX) * 5) / size;
  touched = now;
};
stage.onlostpointercapture = (e) => {
  pointers.delete(e.pointerId);
  touched = now;
};
stage.onwheel = (e) => {
  e.preventDefault();
  if (t > A.star) magnify(Math.exp(-e.deltaY * 0.001));
};
document.onvisibilitychange = () => {
  last = 0;
  if (started) audio.pause(document.hidden);
};
function fade(el: HTMLElement, opacity: number) {
  el.style.opacity = String(opacity);
}
function sparkle(X: number, Y: number, r: number, a: number) {
  glow(c, X, Y, r, "#ffb331", a);
  glow(c, X, Y, r * 0.21, "#fff8cc", a);
  glow(c, X, Y, r * 0.054, "#ffefad", a, 15);
  glow(c, X, Y, r * 0.72, "#ffefad", a, 0.08);
}
function fallback(light: number) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const random = seeded();
  for (let i = 0; i < 760; i++) {
    let f = i / 760,
      X = (random() - 0.5) * 0.56 * (1 - f),
      Y = 0.34 - 0.73 * f;
    c.fillStyle = f < light ? "#196044" : "#092a22";
    c.beginPath();
    c.ellipse(X, Y, 0.011, 0.048, X * 4, 0, 7);
    c.fill();
    if (i % 4 === 0 && f < light) sparkle(X, Y, 0.035, 0.97);
  }
  c.restore();
}
function frame(ms: number) {
  requestAnimationFrame(frame);
  if (document.hidden || ms - last < (low ? 31 : 15)) return;
  let dt = last ? (ms - last) / 1000 : 0;
  last = ms;
  now += dt;
  if (started) {
    const at = audio.elapsed();
    t = at > t && Math.abs(at - t) < Math.max(0.3, dt + 0.1) ? at : t + dt;
  }
  if (!low && t > 3 && t < 8 && dt > 0.049 && ++slow === 13) {
    low = true;
    resize();
  }
  const u = reduced ? 0 : now,
    lit = mix((t - A.star + 0.84) / 0.84),
    appear = mix((t - A.tree) / 1.57),
    shift = mix((t - A.star + 0.2) / 2.15);
  c.clearRect(0, 0, w, h);
  if (!main.hidden) {
    const k = mix((t - A.lid) / 1.32),
      v = mix((t - A.fade) / 1.15),
      b = gift.offsetWidth;
    fade($("header"), 1 - mix(t / 0.84));
    fade($("footer"), 1 - mix(t / 0.67));
    fade(gift, 1 - v);
    gift.style.marginTop =
      (reduced ? 0 : Math.sin(u * 1.5) * b * 0.018 + v * b * 0.12) + "px";
    const lid = $("#gift img:nth-child(2)"),
      bow = $("#gift img:last-child");
    lid.style.transform =
      "translateY(" +
      -k * (reduced ? 10 : 58) +
      "%) rotate(" +
      (-k * 14 + mix(t / 0.55) * 3) +
      "deg) scale(" +
      (1 + mix(t / 0.55) * 0.05) +
      ")";
    fade(lid, 1 - k ** 3);
    const loose = reduced ? 0 : mix(t / (A.lid + 0.28));
    bow.style.transformOrigin = "50% 32%";
    bow.style.transform =
      lid.style.transform +
      " translateY(" +
      -loose * 7 +
      "%) scale(" +
      (1 + 0.19 * loose) +
      "," +
      (1 - 0.17 * loose) +
      ")";
    fade(bow, 1 - mix((t - A.lid) / 0.87));
    glow(
      c,
      w / 2,
      h * 0.52,
      b * 0.91,
      "#ffb543",
      (0.24 + 0.045 * Math.sin(u * 2)) * (1 - v),
    );
    glow(c, w / 2, h * 0.404, b * 0.75, "#ffce64", k * (1 - v));
    glow(c, w / 2, h * 0.425, b * 0.44, "#fffcd4", k * (1 - v));
    glow(c, w / 2, h * 0.695, b * 0.63, "#ffe19b", 0.34 * (1 - v), 0.09);
    if (v === 1) main.hidden = true;
  }
  fade(stage, appear);
  if (appear) {
    if (!reduced && !pointers.size && now - touched > 2.4)
      angle += dt * (t < A.star ? 0.154 : cfg.speed);
    const finalSize = portrait
      ? Math.min(w * 1.39, h * 0.54)
      : Math.min(w * 0.77, h * 0.92);
    size =
      (finalSize + (Math.min(w * 1.37, h * 0.88) - finalSize) * (1 - shift)) *
      (reduced ? 1 : 0.91 + 0.09 * mix((t - 2) / 6)) *
      zoom;
    x = w * (0.5 - (portrait ? 0 : 0.238) * shift);
    y = h * (0.535 - (portrait ? 0.221 : 0) * shift);
    Object.assign(stage.style, {
      left: x - size / 2 + "px",
      top: y - size / 2 + "px",
      width: size + "px",
      height: size + "px",
      cursor: t > A.star ? "grab" : "default",
    });
    const light = mix((t - A.lights) / (A.endLights - A.lights));
    glow(c, x, y + size * 0.346, size * 0.43, "#fff5cf", 0.54 * appear, 0.132);
    glow(c, x, y + size * 0.375, size * 0.32, "#ffaf32", 0.4 * light, 0.28);
    glow(c, x, y, size * 0.65, "#ffc359", 0.074 * light);
    if (draw) draw(size, low ? 1 : dpr, u, t, angle, lit);
    else fallback(light);
    let Y = y - size * 0.438;
    if (lit) {
      glow(
        c,
        x,
        Y,
        size * (0.13 + 0.23 * mix((t - A.star + 1) / 1.8)),
        "#ffd047",
        lit * 0.45,
      );
      sparkle(x, Y, size * 0.119, lit * (0.91 + 0.08 * Math.sin(u * 2)));
    }
    for (let i = 0; i < (low ? 24 : 54); i++) {
      const a = i * 2.4,
        p = flakes[i % flakes.length]?.[0] ?? 0.5;
      const k =
        t < A.star
          ? 1 - mix((t - A.star + 1.74 - p * 0.46) / 1.62)
          : mix(Math.min(t - A.star, now - pulse) / 3);
      if (k > 0 && k < 1)
        sparkle(
          x + Math.sin(a) * k * size * 0.31,
          Y + size * k * (0.28 * Math.cos(a) + (t > A.star ? 0.29 : 0.17)),
          size * 0.018,
          Math.sin(k * Math.PI),
        );
    }
    Array.from(wish.children).forEach((el, i) => {
      let k = mix((t - A.wishes - i * A.lineGap) / A.reveal);
      fade(el as HTMLElement, k);
      (el as HTMLElement).style.transform =
        "translateY(" + (reduced ? 0 : 12 * (1 - k)) + "px)";
    });
  }
  flakes.forEach(([a, b, f, s], i) => {
    if ((low || portrait) && i % 2) return;
    if (i < cfg.snow) {
      const X = a * w + Math.sin(u * 0.41 + b * 60) * 23,
        Y = ((b + u * (0.012 + 0.046 * f)) % 1) * (h + 25) - 12;
      const r = 0.43 + f * f * 1.81;
      if (s > 0.89) glow(c, X, Y, r * 4, "#fffbe4", 0.56);
      else {
        c.fillStyle = "rgba(255,253,231," + (0.22 + 0.68 * s) + ")";
        c.beginPath();
        c.arc(X, Y, r, 0, 7);
        c.fill();
      }
    } else {
      if (t > 4) {
        const p = (a + u * 0.006) % 1;
        sparkle(
          w * p,
          h * (0.93 - b * 0.86),
          3 + f * 5,
          0.27 + 0.18 * Math.sin(u + b * 30),
        );
        return;
      }
      const k = mix((t - 0.63) / 2.18),
        r = (0.2 + 0.39 * f + k * 0.54) * Math.min(h * 0.59, w * 0.8);
      let X = w * 0.5 + r * Math.sin(a * 6.28 + u * 0.07),
        Y = h * 0.49 + r * Math.cos(a * 6.28 + u * 0.07) - k * h * 0.22;
      sparkle(
        X,
        Y,
        3 + s * 11,
        (0.55 + 0.4 * Math.sin(70 * b + u * 1.6)) * (1 - mix((t - 2) / 1.67)),
      );
    }
  });
}
requestAnimationFrame(frame);
