// Client-only: promo posters for the Vision Board 2027, drawn on canvas so they can be
// downloaded as PNGs. They sell the Goal Card itself: real cards (made by the same
// renderCard the site uses) shown on phones as social posts, plus a tag-3-friends
// challenge and a QR code. Visual language matches the /vision2027 landing page.

import QRCode from "qrcode";
import { C, loadImage, renderCard, roundRect, wrap, type CardFonts } from "./vision2027-card";

export type PosterFormat = "landscape" | "portrait";
export const POSTER_SIZES: Record<PosterFormat, { w: number; h: number; label: string }> = {
  landscape: { w: 1920, h: 1080, label: "Landscape · 16:9" },
  portrait: { w: 1080, h: 1350, label: "Portrait · 4:5" }
};

export const POSTER_EVENT = "Mon, 21 Dec 2026 · 7.30 pm · Microsoft Teams";

// Illustrative sample cards. Stock photos from Pexels (free licence):
// 4633866 Fadlan Al Sabil · 7972545 George Pak · 15237426.
type Sample = { src: string; focus: number; name: string; programme: string; goal: string; handle: string; app: string };
const SAMPLES: Sample[] = [
  {
    src: "/vision2027/selfie-hijab.jpg",
    focus: 0.3,
    name: "Nurul",
    programme: "Diploma in Business",
    goal: "Speak up more and lead my first group project",
    handle: "nurul.ain",
    app: "Instagram Story"
  },
  {
    src: "/vision2027/phone-student.jpg",
    focus: 0.18,
    name: "Arjun",
    programme: "Bachelor of Business Admin",
    goal: "Make the Dean’s List and land an internship",
    handle: "arjun.k",
    app: "TikTok"
  },
  {
    src: "/vision2027/selfie-man.jpg",
    focus: 0.22,
    name: "Jason",
    programme: "Foundation in Computing",
    goal: "Build my first app and publish it",
    handle: "jasonlim",
    app: "Facebook Story"
  }
];

export type PosterAssets = { logo: HTMLImageElement; cards: HTMLCanvasElement[]; qrUrl: string };

/** 4:5 crop like the site's own photo step, so sample cards look exactly like real ones. */
function crop45(img: HTMLImageElement, focusY: number) {
  const W = 864;
  const H = 1080;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  let sx = 0;
  let sy = 0;
  if (sw / sh > W / H) {
    const nw = sh * (W / H);
    sx = (sw - nw) / 2;
    sw = nw;
  } else {
    const nh = sw / (W / H);
    sy = (sh - nh) * focusY;
    sh = nh;
  }
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  return c;
}

export async function loadPosterAssets(qrUrl: string, fonts: CardFonts): Promise<PosterAssets> {
  const [logo, ...photos] = await Promise.all([loadImage("/logo_unitar_wordmark.png"), ...SAMPLES.map((s) => loadImage(s.src))]);
  const cards = await Promise.all(
    SAMPLES.map(async (s, i) => {
      const c = document.createElement("canvas");
      await renderCard(c, "story", { photo: crop45(photos[i], s.focus), name: s.name, role: "Student", programme: s.programme, goal: s.goal }, fonts);
      return c;
    })
  );
  return { logo, cards, qrUrl };
}

type Ctx = CanvasRenderingContext2D;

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

/** "Post your" / "2027 goal." with an orange rule. Returns the y below it. */
function headline(ctx: Ctx, f: CardFonts, x: number, y: number, maxW: number, size: number) {
  const font = (s: number) => `800 ${s}px ${f.display}`;
  ctx.letterSpacing = `${-size * 0.035}px`;
  ctx.fillStyle = C.ink;
  const s1 = line(ctx, "Post your", x, y, maxW, size, font);
  ctx.fillStyle = C.blue;
  line(ctx, "2027 goal.", x, y + s1 * 1.02, maxW, s1, font);
  ctx.letterSpacing = "0px";
  const bottom = y + s1 * 2.12;
  ctx.fillStyle = C.orange;
  roundRect(ctx, x + 4, bottom, size * 0.9, size * 0.075, size * 0.04);
  ctx.fill();
  return bottom + size * 0.075;
}

function paragraph(ctx: Ctx, f: CardFonts, text: string, x: number, y: number, maxW: number, size: number, bold?: string) {
  ctx.font = `500 ${size}px ${f.body}`;
  ctx.fillStyle = C.muted;
  const lines = wrap(ctx, text, maxW);
  lines.forEach((l, i) => {
    // Optionally emphasise one phrase (first occurrence) in ink + bold.
    if (bold && l.includes(bold)) {
      const [a, b] = [l.slice(0, l.indexOf(bold)), l.slice(l.indexOf(bold) + bold.length)];
      let cx = x;
      ctx.fillText(a, cx, y + i * size * 1.42);
      cx += ctx.measureText(a).width;
      ctx.font = `700 ${size}px ${f.body}`;
      ctx.fillStyle = C.ink;
      ctx.fillText(bold, cx, y + i * size * 1.42);
      cx += ctx.measureText(bold).width;
      ctx.font = `500 ${size}px ${f.body}`;
      ctx.fillStyle = C.muted;
      ctx.fillText(b, cx, y + i * size * 1.42);
    } else {
      ctx.fillText(l, x, y + i * size * 1.42);
    }
  });
  return y + lines.length * size * 1.42;
}

function heartPath(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  ctx.closePath();
}

/**
 * A phone showing a Goal Card as a story post: frame, screen, story progress bars,
 * avatar + handle at the top, reply bar + heart at the bottom. Rotated about its centre.
 */
function phone(ctx: Ctx, f: CardFonts, card: HTMLCanvasElement, s: Sample, cx: number, top: number, sw: number, angle: number) {
  // Modern 19.5:9 phone: the 9:16 Goal Card sits between the story header and the reply bar.
  const sh = sw * (19.5 / 9);
  const bz = sw * 0.045;
  const fw = sw + bz * 2;
  const fh = sh + bz * 2;
  ctx.save();
  ctx.translate(cx, top + fh / 2);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.translate(-fw / 2, -fh / 2);

  // frame
  ctx.shadowColor = "rgba(19, 41, 61, 0.35)";
  ctx.shadowBlur = sw * 0.16;
  ctx.shadowOffsetY = sw * 0.07;
  ctx.fillStyle = "#0e1b29";
  roundRect(ctx, 0, 0, fw, fh, sw * 0.13);
  ctx.fill();
  ctx.shadowColor = "transparent";

  // screen
  ctx.save();
  roundRect(ctx, bz, bz, sw, sh, sw * 0.095);
  ctx.clip();
  ctx.fillStyle = "#05090f";
  ctx.fillRect(bz, bz, sw, sh);

  const u = sw / 100; // UI unit
  const contentTop = bz + u * 20;
  const contentH = sw * (16 / 9);
  ctx.drawImage(card, bz, contentTop, sw, contentH);

  // progress bars
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  roundRect(ctx, bz + u * 5, bz + u * 6, u * 43, u * 0.9, u * 0.45);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  roundRect(ctx, bz + u * 52, bz + u * 6, u * 43, u * 0.9, u * 0.45);
  ctx.fill();
  // avatar + handle, above the card
  const ay = bz + u * 13.2;
  ctx.fillStyle = C.sun;
  ctx.beginPath();
  ctx.arc(bz + u * 10, ay, u * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.blue;
  ctx.font = `800 ${u * 4.3}px ${f.display}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s.name[0], bz + u * 10, ay + u * 0.2);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${u * 4.2}px ${f.body}`;
  ctx.fillText(s.handle, bz + u * 17, ay);
  const hw = ctx.measureText(s.handle).width;
  ctx.globalAlpha = 0.6;
  ctx.font = `500 ${u * 3.6}px ${f.body}`;
  ctx.fillText("2m", bz + u * 19 + hw, ay + u * 0.1);
  ctx.globalAlpha = 1;
  ctx.textBaseline = "top";

  // reply bar + heart, below the card
  const by = contentTop + contentH + u * 5;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = Math.max(1.5, u * 0.5);
  roundRect(ctx, bz + u * 4, by, u * 74, u * 9, u * 4.5);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = `500 ${u * 3.6}px ${f.body}`;
  ctx.textBaseline = "middle";
  ctx.fillText("Send message", bz + u * 8, by + u * 4.6);
  ctx.textBaseline = "top";
  heartPath(ctx, bz + u * 88, by + u * 1.2, u * 7);
  ctx.fillStyle = "#ff4d6d";
  ctx.fill();
  ctx.restore(); // screen clip

  ctx.restore();

  // app label above the phone (not rotated, so it stays crisp and readable)
  ctx.save();
  ctx.font = `800 ${sw * 0.065}px ${f.display}`;
  const lw = ctx.measureText(s.app).width + sw * 0.1;
  const lh = sw * 0.12;
  const lx = cx - lw / 2;
  const ly = top - lh - sw * 0.06;
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(19, 41, 61, 0.15)";
  ctx.shadowBlur = sw * 0.05;
  roundRect(ctx, lx, ly, lw, lh, lh / 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = C.blue;
  ctx.textBaseline = "middle";
  ctx.fillText(s.app, lx + sw * 0.05, ly + lh / 2 + sw * 0.004);
  ctx.textBaseline = "top";
  ctx.restore();
}

/** Floating social reaction: a white bubble with heart + count, or a short comment. */
function bubble(ctx: Ctx, f: CardFonts, x: number, y: number, size: number, kind: "likes" | "comment", text: string) {
  ctx.save();
  ctx.font = `700 ${size}px ${f.body}`;
  const tw = ctx.measureText(text).width;
  const lead = kind === "likes" ? size * 1.5 : size * 1.75;
  const w = tw + lead + size * 1.1;
  const h = size * 2.1;
  ctx.shadowColor = "rgba(19, 41, 61, 0.2)";
  ctx.shadowBlur = size * 0.9;
  ctx.shadowOffsetY = size * 0.3;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  if (kind === "likes") {
    heartPath(ctx, x + size * 1.05, y + size * 0.55, size);
    ctx.fillStyle = "#ff4d6d";
    ctx.fill();
  } else {
    ctx.fillStyle = C.bluePale;
    ctx.beginPath();
    ctx.arc(x + size * 1.1, y + h / 2, size * 0.68, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = C.ink;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + lead + size * 0.35, y + h / 2 + size * 0.04);
  ctx.textBaseline = "top";
  ctx.restore();
}

/** Sun-tinted box with the tag-3-friends challenge. */
function challenge(ctx: Ctx, f: CardFonts, x: number, y: number, w: number, size: number) {
  const pad = size * 0.9;
  ctx.font = `800 ${size}px ${f.display}`;
  const body = "Post it. Tag 3 friends. Pass it on.";
  const lines = wrap(ctx, body, w - pad * 2);
  const h = pad * 2 + size * 0.62 * 1.9 + lines.length * size * 1.22;
  ctx.fillStyle = "#fdf0d8";
  roundRect(ctx, x, y, w, h, size * 0.5);
  ctx.fill();
  ctx.fillStyle = C.orange;
  roundRect(ctx, x, y, size * 0.3, h, size * 0.15);
  ctx.fill();
  ctx.fillStyle = C.orange;
  ctx.font = `700 ${size * 0.62}px ${f.body}`;
  ctx.letterSpacing = `${size * 0.1}px`;
  ctx.fillText("THE #UNITARVISION2027 CHALLENGE", x + pad, y + pad);
  ctx.letterSpacing = "0px";
  ctx.fillStyle = C.ink;
  ctx.font = `800 ${size}px ${f.display}`;
  lines.forEach((l, i) => ctx.fillText(l, x + pad, y + pad + size * 0.62 * 1.9 + i * size * 1.22));
  return y + h;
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
  const s = line(ctx, "Scan to get your Goal Card", tx, y, textW, o.title, (n) => `800 ${n}px ${f.display}`);
  y += s * 1.25;
  ctx.fillStyle = C.sun;
  line(ctx, `${short} · free, 2 minutes`, tx, y, textW, o.title * 0.62, (n) => `700 ${n}px ${f.body}`);
  y += o.title * 0.62 * 1.5;

  if (o.layout === "row") {
    const rx = w - pad;
    ctx.textAlign = "right";
    let ry = bandTop + (h - bandTop) * 0.2;
    ctx.fillStyle = C.bluePale;
    ctx.font = `700 ${o.title * 0.42}px ${f.body}`;
    ctx.letterSpacing = `${o.title * 0.08}px`;
    ctx.fillText("EVERY CARD JOINS THE BIG BOARD", rx, ry);
    ctx.letterSpacing = "0px";
    ry += o.title * 0.8;
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${o.title * 0.72}px ${f.display}`;
    ctx.fillText(`Live: ${POSTER_EVENT}`, rx, ry);
    ry += o.title * 1.05;
    ctx.fillStyle = C.bluePale;
    ctx.font = `500 ${o.title * 0.55}px ${f.body}`;
    ctx.fillText("#UNITARVision2027 · Inspire one another", rx, ry);
    ctx.textAlign = "left";
  } else {
    ctx.fillStyle = "#ffffff";
    line(ctx, `Every card joins the big board · ${POSTER_EVENT}`, tx, y, textW, o.title * 0.5, (n) => `700 ${n}px ${f.body}`);
    y += o.title * 0.5 * 1.5;
    ctx.fillStyle = C.bluePale;
    line(ctx, "#UNITARVision2027 · Inspire one another", tx, y, textW, o.title * 0.5, (n) => `500 ${n}px ${f.body}`);
  }
}

const SUB = "Make your free Goal Card in 2 minutes. Add a photo, write one goal, and it’s ready for your Story.";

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
  const [c0, c1, c2] = a.cards;

  if (format === "landscape") {
    backdrop(ctx, w, h, { x: 1460, y: 260, r: 250 }, { x: 1400, y: 1200, r: [620, 780] });
    const L = 100;
    ctx.drawImage(a.logo, L, 64, 270, logoH(270));
    eyebrow(ctx, f, L, 196, 22);
    const below = headline(ctx, f, L, 240, 780, 126);
    const subEnd = paragraph(ctx, f, SUB, L, below + 28, 760, 30, "free Goal Card");
    challenge(ctx, f, L, subEnd + 28, 720, 30);

    // Three phones, the middle one in front.
    phone(ctx, f, c0, SAMPLES[0], 1140, 210, 270, -8);
    phone(ctx, f, c2, SAMPLES[2], 1700, 210, 270, 8);
    phone(ctx, f, c1, SAMPLES[1], 1420, 120, 312, 0);
    bubble(ctx, f, 940, 770, 22, "likes", "248");
    bubble(ctx, f, 1600, 800, 21, "comment", "Same goal! Let’s go 🙌");
    bubble(ctx, f, 1560, 50, 20, "comment", "Tag me next! 👀");

    await ctaBand(ctx, f, a, scale, { w, h, bandTop: 905, pad: L, qr: 200, title: 44, layout: "row" });
  } else {
    backdrop(ctx, w, h, { x: 930, y: 140, r: 160 }, { x: -60, y: 900, r: [430, 560] });
    const L = 72;
    ctx.drawImage(a.logo, L, 58, 230, logoH(230));
    eyebrow(ctx, f, L, 172, 19);
    const below = headline(ctx, f, L, 212, 930, 118);
    paragraph(ctx, f, SUB, L, below + 24, 900, 28, "free Goal Card");

    phone(ctx, f, c0, SAMPLES[0], 245, 660, 190, -8);
    phone(ctx, f, c2, SAMPLES[2], 835, 660, 190, 8);
    phone(ctx, f, c1, SAMPLES[1], 540, 612, 216, 0);
    bubble(ctx, f, 790, 860, 18, "comment", "Tag me next! 👀");
    bubble(ctx, f, 58, 880, 19, "likes", "248");

    // The challenge as a tilted sticky note over the phones.
    ctx.save();
    ctx.translate(205, 1012);
    ctx.rotate((-4 * Math.PI) / 180);
    ctx.shadowColor = "rgba(19, 41, 61, 0.22)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = "#fbe2b6";
    ctx.fillRect(-160, -58, 320, 116);
    ctx.shadowColor = "transparent";
    ctx.fillStyle = C.orange;
    ctx.font = `700 15px ${f.body}`;
    ctx.letterSpacing = "2px";
    ctx.fillText("THE CHALLENGE", -138, -40);
    ctx.letterSpacing = "0px";
    ctx.fillStyle = C.ink;
    ctx.font = `800 25px ${f.display}`;
    ctx.fillText("Post it. Tag 3 friends.", -138, -14);
    ctx.fillText("Pass it on.", -138, 16);
    ctx.restore();

    await ctaBand(ctx, f, a, scale, { w, h, bandTop: 1110, pad: L, qr: 200, title: 40, layout: "stack" });
  }
}
