// Client-only canvas helpers for /vision2027: photo crop/compress and the shareable card.

export type CardFormat = "story" | "post";
export const CARD_SIZES: Record<CardFormat, { w: number; h: number; label: string }> = {
  story: { w: 1080, h: 1920, label: "Story · 9:16" },
  post: { w: 1080, h: 1350, label: "Post · 4:5" }
};

export const C = {
  paper: "#f6f8fb",
  ink: "#13293d",
  muted: "#5d6b7a",
  blue: "#034b76",
  bluePale: "#d7e7f4",
  sun: "#f5c77e",
  orange: "#e8862a",
  orbit: "#c0cedc"
};

export type CardData = {
  photo: HTMLImageElement | HTMLCanvasElement;
  name: string;
  role: string;
  programme: string;
  goal: string;
};

export type CardFonts = { display: string; body: string };

export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn’t open that image."));
    img.src = src;
  });
}

/**
 * Crops the photo to 4:5 (biased towards the top, where faces usually are),
 * scales it to 864×1080 and re-encodes as JPEG. Browsers apply EXIF rotation
 * when drawing an <img>, so phone photos come out upright.
 */
export async function preparePhoto(file: File) {
  if (!file.type.startsWith("image/") && file.type !== "") throw new Error("Please choose an image file.");
  const src = URL.createObjectURL(file);
  try {
    const img = await loadImage(src);
    const W = 864;
    const H = 1080;
    const target = W / H;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    let sx = 0;
    let sy = 0;
    if (sw / sh > target) {
      const nw = sh * target;
      sx = (sw - nw) / 2;
      sw = nw;
    } else {
      const nh = sw / target;
      sy = (sh - nh) * 0.3;
      sh = nh;
    }
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn’t process that photo."))), "image/jpeg", 0.85)
    );
    return { blob, canvas, previewUrl: URL.createObjectURL(blob) };
  } finally {
    URL.revokeObjectURL(src);
  }
}

let logoPromise: Promise<HTMLImageElement> | null = null;
const getLogo = () => (logoPromise ??= loadImage("/logo_unitar_wordmark.png"));

export function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxW || !line) {
      line = test;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Largest font size (step 2px) at which `text` fits in the box. */
export function fit(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (size: number) => string,
  maxW: number,
  maxH: number,
  maxSize: number,
  minSize: number,
  lh = 1.18
) {
  for (let size = maxSize; size >= minSize; size -= 2) {
    ctx.font = font(size);
    const lines = wrap(ctx, text, maxW);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (lines.length * size * lh <= maxH && widest <= maxW) return { size, lines, lh };
  }
  ctx.font = font(minSize);
  return { size: minSize, lines: wrap(ctx, text, maxW), lh };
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Polaroid-style photo, rotated around its centre. Returns nothing; draws in place. */
function polaroid(
  ctx: CanvasRenderingContext2D,
  photo: CardData["photo"],
  cx: number,
  top: number,
  photoW: number,
  angle: number
) {
  const pad = Math.round(photoW * 0.04);
  const bottomPad = Math.round(photoW * 0.13);
  const photoH = Math.round(photoW * 1.25);
  const fw = photoW + pad * 2;
  const fh = photoH + pad + bottomPad;
  ctx.save();
  ctx.translate(cx, top + fh / 2);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.shadowColor = "rgba(19, 41, 61, 0.22)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, -fw / 2, -fh / 2, fw, fh, 10);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.drawImage(photo, -fw / 2 + pad, -fh / 2 + pad, photoW, photoH);
  // a strip of "tape"
  ctx.fillStyle = "rgba(215, 231, 244, 0.92)";
  ctx.rotate((4 * Math.PI) / 180);
  ctx.fillRect(-photoW * 0.17, -fh / 2 - photoW * 0.035, photoW * 0.34, photoW * 0.08);
  ctx.restore();
  return fh;
}

function backdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = C.sun;
  ctx.beginPath();
  ctx.arc(w - 150, 190, 210, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = C.orbit;
  ctx.lineWidth = 2;
  for (const r of [520, 660]) {
    ctx.beginPath();
    ctx.arc(-80, h * 0.42, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function header(ctx: CanvasRenderingContext2D, logo: HTMLImageElement, f: CardFonts, x: number, y: number) {
  const lw = 300;
  const lh = (logo.naturalHeight / logo.naturalWidth) * lw;
  ctx.drawImage(logo, x, y, lw, lh);
  ctx.fillStyle = C.blue;
  ctx.font = `700 24px ${f.body}`;
  ctx.letterSpacing = "5px";
  ctx.fillText("VISION BOARD 2027", x + 4, y + lh + 46);
  ctx.letterSpacing = "0px";
}

function goalBlock(
  ctx: CanvasRenderingContext2D,
  d: CardData,
  f: CardFonts,
  x: number,
  y: number,
  maxW: number,
  maxH: number,
  maxSize: number
) {
  const goal = d.goal.trim();
  // opening quote mark
  ctx.fillStyle = C.orange;
  ctx.font = `800 ${Math.round(maxSize * 1.9)}px ${f.display}`;
  ctx.textBaseline = "top";
  ctx.fillText("“", x - 6, y - maxSize * 0.35);
  const top = y + maxSize * 0.95;
  const t = fit(ctx, goal, (s) => `800 ${s}px ${f.display}`, maxW, maxH - maxSize * 0.95, maxSize, 30);
  ctx.fillStyle = C.ink;
  ctx.letterSpacing = `${-t.size * 0.02}px`;
  t.lines.forEach((line, i) => ctx.fillText(line, x, top + i * t.size * t.lh));
  ctx.letterSpacing = "0px";
  return top + t.lines.length * t.size * t.lh;
}

function byline(ctx: CanvasRenderingContext2D, d: CardData, f: CardFonts, x: number, y: number, maxW: number, size: number) {
  ctx.textBaseline = "top";
  ctx.fillStyle = C.blue;
  ctx.fillRect(x, y + size * 0.55, 46, 4);
  ctx.font = `700 ${size}px ${f.body}`;
  ctx.fillStyle = C.ink;
  const name = d.name.trim() || "Your name";
  ctx.fillText(name, x + 64, y, maxW - 64);
  const sub = [d.role, d.programme.trim()].filter(Boolean).join(" · ");
  if (sub) {
    ctx.font = `500 ${Math.round(size * 0.72)}px ${f.body}`;
    ctx.fillStyle = C.muted;
    ctx.fillText(sub, x + 64, y + size * 1.3, maxW - 64);
  }
}

function footer(ctx: CanvasRenderingContext2D, f: CardFonts, w: number, h: number, pad: number) {
  ctx.fillStyle = C.blue;
  ctx.fillRect(0, h - 110, w, 110);
  ctx.textBaseline = "middle";
  ctx.font = `800 34px ${f.display}`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("#UNITARVision2027", pad, h - 55);
  ctx.font = `500 24px ${f.body}`;
  ctx.fillStyle = C.bluePale;
  ctx.textAlign = "right";
  ctx.fillText("Bangkit Series · 2026 Recap, 2027 Reset", w - pad, h - 55);
  ctx.textAlign = "left";
}

export async function renderCard(canvas: HTMLCanvasElement, format: CardFormat, d: CardData, f: CardFonts) {
  await Promise.all([
    document.fonts.load(`800 60px ${f.display}`),
    document.fonts.load(`700 30px ${f.body}`),
    document.fonts.load(`500 30px ${f.body}`)
  ]).catch(() => undefined);
  const logo = await getLogo();
  const { w, h } = CARD_SIZES[format];
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.textBaseline = "top";
  backdrop(ctx, w, h);
  header(ctx, logo, f, 80, 76);

  if (format === "story") {
    polaroid(ctx, d.photo, w / 2, 340, 600, -3);
    const end = goalBlock(ctx, d, f, 90, 1300, 900, 330, 62);
    byline(ctx, d, f, 90, Math.max(end + 40, 1660), 900, 38);
    footer(ctx, f, w, h, 80);
  } else {
    polaroid(ctx, d.photo, 305, 330, 450, -3.5);
    const end = goalBlock(ctx, d, f, 585, 390, 420, 560, 54);
    byline(ctx, d, f, 585, Math.min(Math.max(end + 40, 900), 1110), 420, 32);
    footer(ctx, f, w, h, 70);
  }
}

export function canvasToFile(canvas: HTMLCanvasElement, name: string) {
  return new Promise<File>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(new File([b], name, { type: "image/png" })) : reject(new Error("Couldn’t create image."))),
      "image/png"
    )
  );
}
