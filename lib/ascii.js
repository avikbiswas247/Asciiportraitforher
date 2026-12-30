export const W = 864, H = 1080;
const PH = 900, SW = 432, SH = 450;
export const SETS = { Classic: " .:-=+*#%@", Fine: " .,:;irsXA253hMHGS#9B&@", Blocks: " ░▒▓█", Hearts: " ·˙♡♡♥♥", "Your words": null };
export const INKS = { Photo: null, Rose: "#ff8fab", Gold: "#ffd08a", Moonlight: "#ece8ff" };
export const graphemes = (s) => Array.from(new Intl.Segmenter().segment(s), (x) => x.segment);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };

export function prepare(img, { zoom, x, y }) {
  const c = document.createElement("canvas");
  c.width = SW; c.height = SH;
  const g = c.getContext("2d", { willReadFrequently: true });
  const k = Math.max(SW / img.width, SH / img.height) * zoom;
  g.drawImage(img, (SW - img.width * k) * x, (SH - img.height * k) * y, img.width * k, img.height * k);
  const data = g.getImageData(0, 0, SW, SH).data;
  const hist = new Array(256).fill(0);
  for (let i = 0; i < data.length; i += 4) hist[Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])]++;
  const pct = (p) => { let n = 0, i = 0; while (i < 255 && (n += hist[i]) < SW * SH * p) i++; return i; };
  return { data, lo: pct(0.02), hi: Math.max(pct(0.98), pct(0.02) + 30), url: c.toDataURL("image/jpeg", 0.9) };
}

export function draw(g, src, o, t) {
  g.globalAlpha = 1;
  g.fillStyle = "#140a17";
  g.fillRect(0, 0, W, H);
  const cw = W / o.cols, ch = cw * 1.2, rows = Math.floor(PH / ch);
  const loop = t % 8;
  const s = ease((loop - 2.4) / 1.4) * (1 - ease((loop - 7.2) / 0.8));
  const assembled = 1 - Math.pow(1 - clamp(t / 2.2), 3);
  const [L, R] = o.mouth;
  const m = Math.hypot(R.x - L.x, R.y - L.y) || 0.2;
  const mid = { x: (L.x + R.x) / 2, y: (L.y + R.y) / 2 };
  const fall = (x, y, p, r) => Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / (r * r));
  const word = graphemes(o.word.replace(/\s+/g, "♥") || "♥");
  const ramp = SETS[o.set] && Array.from(SETS[o.set]);
  g.font = `bold ${ch * 1.08}px ui-monospace, Menlo, monospace`;
  g.textAlign = "center"; g.textBaseline = "middle";
  for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < o.cols; c++, i++) {
    let x = (c + 0.5) / o.cols, y = (r + 0.5) / rows;
    let sx = x, sy = y;
    [L, R].forEach((p, n) => {
      const a = fall(x, y, p, m * 0.42) * s * m;
      sx -= (n ? 1 : -1) * 0.1 * a;
      sy += 0.24 * a;
      sy += 0.07 * m * s * fall(x, y, { x: p.x, y: p.y - m * 0.7 }, m * 0.4);
    });
    sy -= 0.06 * m * s * fall(x, y, mid, m * 0.3);
    const j = (Math.floor(clamp(sy, 0, 0.999) * SH) * SW + Math.floor(clamp(sx, 0, 0.999) * SW)) * 4;
    const R0 = src.data[j], G0 = src.data[j + 1], B0 = src.data[j + 2];
    const v = Math.pow(clamp((0.299 * R0 + 0.587 * G0 + 0.114 * B0 - src.lo) / (src.hi - src.lo)), 1 / o.light);
    const char = ramp ? ramp[Math.round(v * (ramp.length - 1))] : word[i % word.length];
    if (char === " ") continue;
    const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const far = (1 - assembled) * (200 + h * 500);
    const ink = INKS[o.ink];
    g.fillStyle = ink || `rgb(${Math.min(255, R0 * 1.25 + 18)},${Math.min(255, G0 * 1.25 + 14)},${Math.min(255, B0 * 1.25 + 18)})`;
    g.globalAlpha = ink ? (ramp ? 0.35 + 0.65 * v : 0.08 + 0.92 * v) : 1;
    g.fillText(char, x * W + Math.cos(h * 40) * far, y * rows * ch + Math.sin(h * 40) * far);
  }
  g.fillStyle = "#ff7a9c";
  for (let i = 0; i < 16; i++) {
    const p = (t * (0.08 + (i % 4) * 0.02) + i * 0.137) % 1;
    g.globalAlpha = s * (1 - p) * 0.8;
    g.font = `${18 + (i % 5) * 8}px serif`;
    g.fillText("♥", i % 2 ? 30 + (i * 11) % 110 : W - 30 - (i * 13) % 110, PH - p * PH);
  }
  g.globalAlpha = 1;
  g.fillStyle = "#fff1e8";
  g.font = "italic 36px Georgia, serif";
  const lines = [""];
  for (const w of o.msg.split(/\s+/)) {
    const next = (lines.at(-1) + " " + w).trim();
    if (g.measureText(next).width > W - 80 && lines.at(-1)) lines.push(w);
    else lines[lines.length - 1] = next;
  }
  let left = Math.max(0, Math.floor((t - 2.8) * 22));
  lines.slice(0, 3).forEach((line, n) => {
    const parts = graphemes(line);
    g.fillText(parts.slice(0, left).join(""), W / 2, PH + 45 + n * 46);
    left = Math.max(0, left - parts.length);
  });
}
