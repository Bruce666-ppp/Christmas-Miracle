import { cfg } from "./config";
export const mix = (v: number) => {
  v = Math.min(1, Math.max(0, v));
  return v * v * (3 - 2 * v);
};
export function seeded() {
  let n = 1827;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}
export type C = CanvasRenderingContext2D;
export function glow(
  c: C,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
  ratio = 1,
) {
  c.save();
  c.translate(x, y);
  c.scale(1, ratio);
  c.globalAlpha = alpha;
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, color);
  g.addColorStop(0.32, color + "73");
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}
export function forest(c: C, w: number, h: number) {
  const rnd = seeded(),
    g = c.createLinearGradient(0, 0, 0, h);
  [
    "#020f10",
    cfg.colors.night,
    "#17473e",
    "#47736a",
    "#12332f",
    "#020f10",
  ].forEach((v, i) => g.addColorStop([0, 0.3, 0.58, 0.72, 0.84, 1][i], v));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 65; i++)
    glow(
      c,
      rnd() * w,
      h * (0.2 + rnd() * 0.56),
      h * 0.43,
      "#6cdbc1",
      rnd() * 0.042,
      0.35,
    );
  for (let i = 0; i < (w * h) / 2350; i++) {
    let x = rnd() * w,
      y = rnd() * h * 0.7,
      r = rnd() ** 6 * 2 + 0.4;
    glow(c, x, y, r * 5, "#ffd782", 0.35);
    c.fillStyle = "#ffe9b2";
    c.fillRect(x, y, r * 0.63, r * 0.63);
    if (r > 2.2) {
      glow(c, x, y, 1, "#fffadc", 1, 10);
      glow(c, x, y, 7, "#fffadc", 1, 0.15);
    }
  }
  function pine(x: number, y: number, size: number, layer: number) {
    c.save();
    c.translate(x, y);
    c.scale(Math.min(size, w * 0.97) / 500, size / 500);
    const tone = ["#34615b", "#174139", "#082922", "#031714"][layer];
    c.fillStyle = tone;
    c.fillRect(-3, -484, 6, 484);
    for (let j = 0; j < 100; j++) {
      let f = 1 - j / 103,
        b = -500 + 460 * f,
        a = j * 2.4,
        len = (0.4 + 0.6 * rnd()) * (f * 145 + 9) * Math.cos(a);
      for (let k = 0; k < 32; k++) {
        let t = k / 32,
          X = len * t,
          Y = b + f * 58 * t - 26 * t ** 5,
          dx = (rnd() - 0.5) * 22;
        c.strokeStyle = k % 5 === 0 ? "#759e932f" : tone;
        c.lineWidth = 4 + (1 - t) * 9;
        c.beginPath();
        c.moveTo(X, Y);
        c.lineTo(X + dx, Y - 6 - rnd() * 21);
        c.stroke();
        if (k % 4 === 0) {
          c.fillStyle = layer < 2 ? "#99c9c025" : "#b2d8cd55";
          c.beginPath();
          c.ellipse(X, Y - 16, rnd() * 13, 2 + rnd() * 5, t * 0.3, 0, 7);
          c.fill();
        }
      }
      if (layer >= 2 && rnd() < 0.63) {
        let X = len * rnd(),
          Y = b + 12;
        glow(c, X, Y, 20, "#ff991d", 0.55);
        glow(c, X, Y, 5, "#ffdc67", 1);
        glow(c, X, Y, 2, "#ffffdf", 1);
      }
    }
    c.restore();
  }
  for (let l = 0; l < 4; l++)
    for (let s of [-1, 1])
      for (let i = 0; i < [14, 8, 3, 1][l]; i++) {
        let f = (i + rnd()) / [26, 20, 13, 40][l],
          x = w * (s > 0 ? 1 - f : f);
        pine(
          x,
          h * (0.77 + 0.045 * l),
          h *
            (0.08 + l * 0.105 + rnd() * 0.23) *
            (1 - f * 1.7) *
            (l === 3 ? 1.38 : 1),
          l,
        );
      }
  for (let s of [-1, 1]) {
    glow(
      c,
      w * (0.5 + s * 0.42),
      h * 0.83,
      w * 0.39,
      "#a3d1c4",
      0.54,
      (h / w) * 0.18,
    );
    glow(c, w * (0.5 + s * 0.48), h * 0.98, w * 0.52, "#00110e", 0.96, 0.65);
  }
  glow(c, w * 0.5, h * 0.8, w * 0.48, "#001916", 0.84, 0.48);
  if (w < h) glow(c, w * 0.5, h * 0.76, w * 0.85, "#001411", 0.82, 1.13);
  for (let i = 0; i < 90; i++)
    glow(
      c,
      rnd() ** 4 * w * 0.38 * (i % 2 ? 1 : -1) + (i % 2 ? 0 : w),
      rnd() * h,
      h * rnd() * 0.037,
      "#ffc362",
      rnd() * 0.35,
    );
}
