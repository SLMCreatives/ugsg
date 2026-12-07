"use client";

import { useEffect, useRef, useState } from "react";
import {
  POSTER_SIZES,
  loadPosterAssets,
  renderPoster,
  type PosterAssets,
  type PosterFormat
} from "@/lib/vision2027-poster";
import { vbBody, vbDisplay } from "../fonts";

const FONTS = { display: vbDisplay.style.fontFamily, body: vbBody.style.fontFamily };
// Posters always point at production, even when this page is opened locally.
const JOIN_URL = "https://firststeps.unitar.my/vision2027";
const FORMATS: PosterFormat[] = ["landscape", "portrait"];

/** Staff tool: the Vision Board promo posters, downloadable as PNG (2x for print). */
export default function PosterPage() {
  const [assets, setAssets] = useState<PosterAssets | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    loadPosterAssets(JOIN_URL, FONTS)
      .then(setAssets)
      .catch(() => setError("Couldn’t load the poster images."));
  }, []);

  return (
    <div className="vb vbp">
      <header className="vb-header">
        <span className="vb-brand">
          Vision Board <b>2027</b>
          <span>Promo posters · download and share</span>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="vb-logo" src="/logo_unitar_wordmark.png" alt="UNITAR International University" />
      </header>
      <main className="vbp-main">
        {error && <p className="vb-error">{error}</p>}
        {FORMATS.map((f) => (
          <Poster key={f} format={f} assets={assets} />
        ))}
      </main>
    </div>
  );
}

function Poster({ format, assets }: { format: PosterFormat; assets: PosterAssets | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState(false);
  const { w, h, label } = POSTER_SIZES[format];

  useEffect(() => {
    if (assets && ref.current) renderPoster(ref.current, format, FONTS, assets, 1);
  }, [assets, format]);

  async function download() {
    if (!assets) return;
    setBusy(true);
    try {
      const c = document.createElement("canvas");
      await renderPoster(c, format, FONTS, assets, 2);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `unitar-vision-board-2027-${format}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`vbp-item ${format}`}>
      <div className="vbp-head">
        <h2>{label}</h2>
        <span>
          {w * 2} × {h * 2} px PNG
        </span>
        <button type="button" className="vb-primary" onClick={download} disabled={!assets || busy}>
          {busy ? "Preparing…" : "Download PNG"} <span aria-hidden>↓</span>
        </button>
      </div>
      <canvas ref={ref} className="vbp-canvas" aria-label={`Vision Board 2027 poster, ${label}`} />
    </section>
  );
}
