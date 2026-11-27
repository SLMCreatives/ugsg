"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import type { VisionEntry } from "@/lib/vision2027";

const POLL_MS = 15000;
const SPOT_EVERY_MS = 14000;
const SPOT_SHOW_MS = 8000;

function subline(e: VisionEntry) {
  return [e.role, e.programme].filter(Boolean).join(" · ");
}

/**
 * Big-screen wall for the live event. Shows approved entries only, refreshes
 * every 15 s, auto-scrolls columns, and spotlights one goal at a time
 * (new arrivals first). Keys: F = fullscreen, S = spotlight on/off.
 */
export default function VisionBoardPage() {
  const [entries, setEntries] = useState<VisionEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [cols, setCols] = useState(5);
  const [spotOn, setSpotOn] = useState(true);
  const [spot, setSpot] = useState<VisionEntry | null>(null);
  const [joinUrl, setJoinUrl] = useState("");
  const qrRef = useRef<HTMLCanvasElement>(null);
  const seen = useRef<Set<string> | null>(null);
  const queue = useRef<string[]>([]);
  const cursor = useRef(0);
  const entriesRef = useRef<VisionEntry[]>([]);
  entriesRef.current = entries;

  // Poll approved entries.
  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const res = await fetch("/api/vision2027/entries", { cache: "no-store" });
        if (!res.ok) return;
        const { entries: list } = (await res.json()) as { entries: VisionEntry[] };
        if (!alive) return;
        const sorted = [...list].sort((a, b) => a.created_at.localeCompare(b.created_at));
        if (seen.current) {
          const added = sorted.filter((e) => !seen.current!.has(e.id)).map((e) => e.id);
          if (added.length) {
            queue.current.push(...added);
            setFresh((prev) => new Set([...prev, ...added]));
          }
        }
        seen.current = new Set(sorted.map((e) => e.id));
        setEntries(sorted);
        setLoaded(true);
      } catch {
        /* keep showing what we have */
      }
    }
    load();
    const t = setInterval(load, POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  // Column count follows screen width.
  useEffect(() => {
    const fit = () => setCols(Math.max(2, Math.min(7, Math.round(window.innerWidth / 290))));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // QR code pointing at the submission page.
  useEffect(() => {
    const url = `${window.location.origin}/vision2027`;
    setJoinUrl(url.replace(/^https?:\/\//, ""));
    if (qrRef.current) {
      QRCode.toCanvas(qrRef.current, url, { margin: 0, width: 240, color: { dark: "#164e48", light: "#ffffff" } });
    }
  }, []);

  // Spotlight rotation: queued new arrivals first, then cycle through everyone.
  useEffect(() => {
    if (!spotOn) {
      setSpot(null);
      return;
    }
    let hide: ReturnType<typeof setTimeout>;
    const show = () => {
      const list = entriesRef.current;
      if (!list.length) return;
      let next: VisionEntry | undefined;
      while (queue.current.length && !next) {
        const id = queue.current.shift();
        next = list.find((e) => e.id === id);
      }
      if (!next) {
        // newest-first cycle so recent goals come round sooner
        const byNew = [...list].reverse();
        next = byNew[cursor.current % byNew.length];
        cursor.current += 1;
      }
      setSpot(next);
      hide = setTimeout(() => setSpot(null), SPOT_SHOW_MS);
    };
    const first = setTimeout(show, 4000);
    const t = setInterval(show, SPOT_EVERY_MS);
    return () => {
      clearTimeout(first);
      clearTimeout(hide);
      clearInterval(t);
    };
  }, [spotOn]);

  // Keyboard shortcuts for the operator.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "f" || e.key === "F") toggleFullscreen();
      if (e.key === "s" || e.key === "S") setSpotOn((v) => !v);
      if (e.key === "Escape") setSpot(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const columns = useMemo(() => {
    const out: VisionEntry[][] = Array.from({ length: cols }, () => []);
    entries.forEach((e, i) => out[i % cols].push(e));
    return out;
  }, [entries, cols]);

  const scroll = entries.length >= cols * 3;

  return (
    <div className="vbb">
      <header className="vbb-top">
        <div className="vbb-title">
          <small>UNITAR · BANGKIT SERIES · 2026 RECAP, 2027 RESET</small>
          <h1>
            Vision Board <em>2027</em>
          </h1>
        </div>
        <div className="vbb-count">
          <b>{entries.length}</b>
          goals pinned
        </div>
        <div className="vbb-join">
          <canvas ref={qrRef} aria-label="QR code to add your goal" />
          <span>
            <b>Add your goal</b>
            Scan or visit {joinUrl || "…"}
          </span>
        </div>
      </header>

      {loaded && entries.length === 0 ? (
        <div className="vbb-empty">
          <div>
            <h2>The board is waiting for your goals.</h2>
            <p>Scan the QR code to add yours. It appears here once the SST team approves it.</p>
          </div>
        </div>
      ) : (
        <div className="vbb-wall">
          {columns.map((col, ci) => (
            <div key={ci} className={`vbb-col ${scroll ? "scroll" : ""}`}>
              <div
                className="vbb-col-inner"
                style={scroll ? { animationDuration: `${col.length * 9 + ci * 4}s`, animationDirection: ci % 2 ? "reverse" : "normal" } : undefined}
              >
                {(scroll ? [...col, ...col] : col).map((e, i) => (
                  <figure key={`${e.id}-${i}`} className={`vbb-card ${fresh.has(e.id) ? "fresh" : ""}`} style={{ margin: 0 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={e.photo_url} alt="" loading="lazy" />
                    <p>{e.goal}</p>
                    <small>
                      <b>{e.name}</b> · {subline(e)}
                    </small>
                  </figure>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {spot && (
        <div className="vbb-spot" onClick={() => setSpot(null)}>
          <div className="vbb-spot-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={spot.photo_url} alt="" />
            <div>
              <small className="k">{fresh.has(spot.id) ? "JUST PINNED" : "MY 2027 GOAL"}</small>
              <blockquote>“{spot.goal}”</blockquote>
              <div className="who">
                {spot.name}
                <span>{subline(spot)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="vbb-controls">
        <button type="button" className={spotOn ? "on" : ""} onClick={() => setSpotOn((v) => !v)}>
          Spotlight (S)
        </button>
        <button type="button" onClick={toggleFullscreen}>
          Fullscreen (F)
        </button>
      </div>
    </div>
  );
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
  else document.documentElement.requestFullscreen().catch(() => undefined);
}
