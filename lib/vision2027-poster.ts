// Client-only: promo posters for the Vision Board 2027, drawn on canvas so they can be
// downloaded as PNGs. Same visual language as the /vision2027 landing page: off-white
// paper, sun + orbit lines, taped polaroids, Manrope headlines, UNITAR blue.

import QRCode from "qrcode";
import { C, fit, loadImage, roundRect, wrap, type CardFonts } from "./vision2027-card";

export type PosterFormat = "landscape" | "portrait";
export const POSTER_SIZES: Record<PosterFormat, { w: number; h: number; label: string }> = {
  landscape: { w: 1920, h: 1080, label: "Landscape · 16:9" },
  portrait: { w: 1080, h: 1350, label: "Portrait · 4:5" }
};

export const POSTER_EVENT = "Mon, 21 Dec 2026 · 7.30 pm · Microsoft Teams";

type Example = { src: string; goal: string; who: string; focus: number };
const EXAMPLES: Example[] = [
  { src: "/vision2027/hijab-student.jpg", goal: "Make the Dean’s List every semester", who: "Aisyah · Student", focus: 0.22 },
  { src: "/vision2027/indian-student.jpg", goal: "Land my first internship in tech", who: "Priya · Student", focus: 0.18 },
  { src: "/vision2027/graduation.jpg", goal: "Graduate and make my parents proud", who: "Hafiz · Student", focus: 0.3 }
];

export type PosterAssets = { logo: HTMLImageElement; photos: HTMLImageElement[]; qrUrl: string };

export async function loadPosterAssets(qrUrl: string): Promise<PosterAssets> {
  const [logo, ...photos] = await Promise.all([
    loadImage("/logo_unitar_wordmark.png"),
    ...EXAMPLES.map((e) => loadImage(e.src))
  ]);
  return { logo, photos, qrUrl };
}

type Ctx = CanvasRenderingContext2D;

/** Draw `img` into a box like CSS object-fit: cover, with a vertical focus point (0 top … 1 bottom). */
function cover(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number, focusY = 0.5) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / s;
  const sh = h / s;
  const sx = (img.naturalWidth - sw) / 2;
  const sy = (img.naturalHeight - sh) * focusY;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/** Single line of text shrunk to fit maxW. Returns the size used. */
function line(ctx: Ctx, text: string, x: number, y: number, maxW: number, size: number, font: (s: number) => string) {
  let s = size;
  ctx.font = font(s);
  while (ctx.measureText(text).width > maxW && s > 8) {
    s -= 1;
    ctx.font = font(s);
  }
  ctx.fillText(text, x, y);
  return s;
}

function backdrop(ctx: Ctx, w: number, h: number, sun: { x: number; y: number; r: number }, orbit: { x: number; y: number; r: number[] }) {
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = C.orbit;
  ctx.lineWidth = 2;
  for (const r of orbit.r) {
    ctx.beginPath();
    ctx.arc(orbit.x, orbit.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = C.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2);
  ctx.fill();
}

function eyebrow(ctx: Ctx, f: CardFonts, x: number, y: number, size: number) {
  ctx.fillStyle = C.orange;
  ctx.beginPath();
  ctx.arc(x + size * 0.32, y + size * 0.55, size * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.blue;
  ctx.font = `700 ${size}px ${f.body}`;
  ctx.letterSpacing = `${size * 0.22}px`;
  ctx.fillText("BANGKIT SERIES · VISION BOARD 2027", x + size * 1.2, y);
  ctx.letterSpacing = "0px";
}

/** Big two-line headline: "What's your" / "2027 goal?" Returns the y below it. */
function headline(ctx: Ctx, f: CardFonts, x: number, y: number, maxW: number, size: number) {
  const font = (s: number) => `800 ${s}px ${f.display}`;
  ctx.letterSpacing = `${-size * 0.035}px`;
  ctx.fillStyle = C.ink;
  const s1 = line(ctx, "What’s your", x, y, maxW, size, font);
  ctx.fillStyle = C.blue;
  line(ctx, "2027 goal?", x, y + s1 * 1.02, maxW, s1, font);
  ctx.letterSpacing = "0px";
  const bottom = y + s1 * 2.12;
  ctx.fillStyle = C.orange;
  roundRect(ctx, x + 4, bottom, size * 0.9, size * 0.075, size * 0.04);
  ctx.fill();
  return bottom + size * 0.075;
}

function paragraph(ctx: Ctx, f: CardFonts, text: string, x: number, y: number, maxW: number, size: number, color = C.muted) {
  ctx.font = `500 ${size}px ${f.body}`;
  ctx.fillStyle = color;
  const lines = wrap(ctx, text, maxW);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * size * 1.42));
  return y + lines.length * size * 1.42;
}

/**
 * Polaroid with photo + handwritten-style goal caption, rotated around its centre.
 * `ex` null draws the empty "Your goal here?" card that invites people in.
 */
function polaroid(ctx: Ctx, f: CardFonts, cx: number, top: number, w: number, angle: number, ex: Example | null, img?: HTMLImageElement) {
  const p = w * 0.05;
  const pw = w - p * 2;
  const ph = pw * 0.9;
  const capH = w * 0.38;
  const h = p + ph + capH;
  ctx.save();
  ctx.translate(cx, top + h / 2);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = "rgba(19, 41, 61, 0.2)";
  ctx.shadowBlur = w * 0.12;
  ctx.shadowOffsetY = w * 0.05;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 0, 0, w, h, w * 0.025);
  ctx.fill();
  ctx.shadowColor = "transparent";

  if (ex && img) {
    cover(ctx, img, p, p, pw, ph, ex.focus);
  } else {
    // Empty slot: pale-blue panel, dashed border, plus sign — "this one could be yours".
    ctx.fillStyle = C.bluePale;
    ctx.fillRect(p, p, pw, ph);
    ctx.setLineDash([w * 0.03, w * 0.025]);
    ctx.strokeStyle = C.blue;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = Math.max(2, w * 0.008);
    ctx.strokeRect(p + w * 0.03, p + w * 0.03, pw - w * 0.06, ph - w * 0.06);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.blue;
    ctx.textAlign = "center";
    ctx.font = `800 ${w * 0.22}px ${f.display}`;
    ctx.fillText("+", p + pw / 2, p + ph * 0.24);
    ctx.font = `700 ${w * 0.06}px ${f.body}`;
    ctx.fillText("Your photo here", p + pw / 2, p + ph * 0.62);
    ctx.textAlign = "left";
  }

  // tape
  ctx.fillStyle = ex ? "rgba(215, 231, 244, 0.92)" : "rgba(245, 199, 126, 0.85)";
  ctx.save();
  ctx.translate(w / 2, 0);
  ctx.rotate((4 * Math.PI) / 180);
  ctx.fillRect(-w * 0.17, -w * 0.035, w * 0.34, w * 0.08);
  ctx.restore();

  // caption
  const cx0 = p + w * 0.01;
  const capTop = p + ph + w * 0.05;
  const goal = ex ? `“${ex.goal}”` : "Your 2027 goal?";
  const t = fit(ctx, goal, (s) => `800 ${s}px ${f.display}`, pw - w * 0.02, capH * 0.6, w * 0.072, w * 0.05, 1.2);
  ctx.fillStyle = ex ? C.ink : C.orange;
  t.lines.forEach((l, i) => ctx.fillText(l, cx0, capTop + i * t.size * t.lh));
  ctx.font = `500 ${w * 0.05}px ${f.body}`;
  ctx.fillStyle = C.muted;
  ctx.fillText(ex ? ex.who : "Scan the code to add yours", cx0, p + ph + capH - w * 0.1);
  ctx.restore();
  return h;
}

type Chip = { text: string; x: number; y: number; angle: number; tone: "sun" | "blue" | "white" };

function chip(ctx: Ctx, f: CardFonts, c: Chip, size: number) {
  ctx.save();
  ctx.font = `800 ${size}px ${f.display}`;
  const tw = ctx.measureText(c.text).width;
  const w = tw + size * 1.3;
  const h = size * 1.9;
  ctx.translate(c.x + w / 2, c.y + h / 2);
  ctx.rotate((c.angle * Math.PI) / 180);
  ctx.shadowColor = "rgba(19, 41, 61, 0.14)";
  ctx.shadowBlur = size * 0.6;
  ctx.shadowOffsetY = size * 0.2;
  ctx.fillStyle = c.tone === "sun" ? "#fbe2b6" : c.tone === "blue" ? C.bluePale : "#ffffff";
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = C.blue;
  ctx.textBaseline = "middle";
  ctx.fillText(c.text, -tw / 2, size * 0.06);
  ctx.textBaseline = "top";
  ctx.restore();
}

function steps(ctx: Ctx, f: CardFonts, x: number, y: number, colW: number, size: number) {
  const items = [
    ["01", "Snap or upload", "a photo of you"],
    ["02", "Write one goal", "for 2027"],
    ["03", "Share your card", "on IG, TikTok, FB"]
  ];
  items.forEach(([n, title, sub], i) => {
    const cx = x + i * colW;
    ctx.fillStyle = C.orange;
    ctx.font = `800 ${size * 0.8}px ${f.display}`;
    ctx.fillText(n, cx, y);
    ctx.fillStyle = C.ink;
    line(ctx, title, cx, y + size * 1.15, colW - size, size, (s) => `800 ${s}px ${f.display}`);
    ctx.fillStyle = C.muted;
    line(ctx, sub, cx, y + size * 2.45, colW - size, size * 0.78, (s) => `500 ${s}px ${f.body}`);
  });
}

/** White tile holding the QR code. */
async function qrTile(ctx: Ctx, url: string, x: number, y: number, size: number, scale: number) {
  const pad = size * 0.08;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
  ctx.shadowBlur = size * 0.12;
  ctx.shadowOffsetY = size * 0.04;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, x, y, size, size, size * 0.08);
  ctx.fill();
  ctx.restore();
  const q = document.createElement("canvas");
  const inner = size - pad * 2;
  await QRCode.toCanvas(q, url, { margin: 0, width: Math.round(inner * scale), color: { dark: C.blue, light: "#ffffff" } });
  ctx.drawImage(q, x + pad, y + pad, inner, inner);
}

/** Blue call-to-action band along the bottom, with the QR tile breaking out of it. */
async function ctaBand(
  ctx: Ctx,
  f: CardFonts,
  a: PosterAssets,
  scale: number,
  o: { w: number; h: number; bandTop: number; pad: number; qr: number; title: number; layout: "row" | "stack" }
) {
  const { w, h, bandTop, pad, qr } = o;
  ctx.fillStyle = C.blue;
  ctx.fillRect(0, bandTop, w, h - bandTop);
  const qrY = bandTop + (h - bandTop - qr) / 2 - (o.layout === "row" ? qr * 0.14 : qr * 0.1);
  await qrTile(ctx, a.qrUrl, pad, qrY, qr, scale);

  const tx = pad + qr + pad * 0.7;
  const short = a.qrUrl.replace(/^https?:\/\//, "").replace(/\/vision2027$/, "/2027");
  ctx.textBaseline = "top";
  const textW = o.layout === "row" ? w * 0.36 : w - tx - pad;
  let y = bandTop + (h - bandTop) * (o.layout === "row" ? 0.2 : 0.14);
  ctx.fillStyle = "#ffffff";
  const s = line(ctx, "Scan to pin your goal", tx, y, textW, o.title, (n) => `800 ${n}px ${f.display}`);
  y += s * 1.25;
  ctx.fillStyle = C.sun;
  line(ctx, short, tx, y, textW, o.title * 0.66, (n) => `700 ${n}px ${f.body}`);
  y += o.title * 0.66 * 1.45;

  if (o.layout === "row") {
    // Event info on the right of the band.
    const rx = w - pad;
    ctx.textAlign = "right";
    let ry = bandTop + (h - bandTop) * 0.2;
    ctx.fillStyle = C.bluePale;
    ctx.font = `700 ${o.title * 0.42}px ${f.body}`;
    ctx.letterSpacing = `${o.title * 0.08}px`;
    ctx.fillText("SEE IT LIVE ON THE BIG SCREEN", rx, ry);
    ctx.letterSpacing = "0px";
    ry += o.title * 0.8;
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${o.title * 0.72}px ${f.display}`;
    ctx.fillText(POSTER_EVENT, rx, ry);
    ry += o.title * 1.05;
    ctx.fillStyle = C.bluePale;
    ctx.font = `500 ${o.title * 0.55}px ${f.body}`;
    ctx.fillText("#UNITARVision2027 · Inspire one another", rx, ry);
    ctx.textAlign = "left";
  } else {
    ctx.fillStyle = "#ffffff";
    line(ctx, `Live on the big screen · ${POSTER_EVENT}`, tx, y, textW, o.title * 0.5, (n) => `700 ${n}px ${f.body}`);
    y += o.title * 0.5 * 1.5;
    ctx.fillStyle = C.bluePale;
    line(ctx, "#UNITARVision2027 · Inspire one another", tx, y, textW, o.title * 0.5, (n) => `500 ${n}px ${f.body}`);
  }
}

export async function renderPoster(canvas: HTMLCanvasElement, format: PosterFormat, f: CardFonts, a: PosterAssets, scale = 1) {
  await Promise.all([
    document.fonts.load(`800 60px ${f.display}`),
    document.fonts.load(`700 30px ${f.body}`),
    document.fonts.load(`500 30px ${f.body}`)
  ]).catch(() => undefined);
  const { w, h } = POSTER_SIZES[format];
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingQuality = "high";
  ctx.textBaseline = "top";
  const logoH = (wd: number) => (a.logo.naturalHeight / a.logo.naturalWidth) * wd;

  if (format === "landscape") {
    backdrop(ctx, w, h, { x: 1730, y: 150, r: 190 }, { x: 1380, y: 1180, r: [640, 800] });
    const L = 100;
    ctx.drawImage(a.logo, L, 64, 270, logoH(270));
    eyebrow(ctx, f, L, 196, 22);
    const below = headline(ctx, f, L, 244, 800, 140);
    const subEnd = paragraph(
      ctx,
      f,
      "Pin it to the UNITAR Vision Board. Snap a photo, write one goal and get a card to share with your friends.",
      L,
      below + 34,
      760,
      31
    );
    steps(ctx, f, L, subEnd + 34, 265, 28);

    // Collage
    polaroid(ctx, f, 1170, 140, 300, -6, EXAMPLES[0], a.photos[0]);
    polaroid(ctx, f, 1560, 110, 300, 5, EXAMPLES[1], a.photos[1]);
    polaroid(ctx, f, 1755, 470, 270, 7, null);
    polaroid(ctx, f, 1365, 488, 320, -2, EXAMPLES[2], a.photos[2]);
    const chips: Chip[] = [
      { text: "Studies", x: 985, y: 560, angle: -7, tone: "sun" },
      { text: "Career", x: 1040, y: 690, angle: 4, tone: "blue" },
      { text: "Wellbeing", x: 1390, y: 76, angle: -4, tone: "white" },
      { text: "Family", x: 1050, y: 815, angle: -3, tone: "white" },
      { text: "Savings", x: 1700, y: 420, angle: 6, tone: "blue" }
    ];
    chips.forEach((c) => chip(ctx, f, c, 24));

    await ctaBand(ctx, f, a, scale, { w, h, bandTop: 905, pad: L, qr: 200, title: 44, layout: "row" });
  } else {
    backdrop(ctx, w, h, { x: 950, y: 150, r: 150 }, { x: -60, y: 860, r: [430, 560] });
    const L = 72;
    ctx.drawImage(a.logo, L, 58, 230, logoH(230));
    eyebrow(ctx, f, L, 172, 19);
    const below = headline(ctx, f, L, 212, 930, 120);
    paragraph(ctx, f, "Snap a photo, write one goal and pin it to the UNITAR Vision Board. Get a card to share with your friends.", L, below + 26, 900, 29);

    // Four cards evenly across the width, gently staggered.
    polaroid(ctx, f, 165, 645, 228, -5, EXAMPLES[0], a.photos[0]);
    polaroid(ctx, f, 412, 668, 228, 3, EXAMPLES[1], a.photos[1]);
    polaroid(ctx, f, 659, 648, 228, -3, EXAMPLES[2], a.photos[2]);
    polaroid(ctx, f, 908, 670, 228, 5, null);
    const chips: Chip[] = [
      { text: "Studies", x: 48, y: 598, angle: -6, tone: "sun" },
      { text: "Family", x: 318, y: 616, angle: -3, tone: "white" },
      { text: "Career", x: 566, y: 600, angle: 3, tone: "blue" },
      { text: "Wellbeing", x: 790, y: 618, angle: 5, tone: "white" }
    ];
    chips.forEach((c) => chip(ctx, f, c, 21));
    steps(ctx, f, L, 990, 320, 25);

    await ctaBand(ctx, f, a, scale, { w, h, bandTop: 1100, pad: L, qr: 200, title: 42, layout: "stack" });
  }
}
