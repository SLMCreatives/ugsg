"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import type { VisionEntry } from "@/lib/vision2027";
import { BoardMusic } from "@/lib/vision2027-music";

const POLL_MS = 15000;
const SPOT_EVERY_MS = 14000;
const SPOT_SHOW_MS = 8000;

type View = "wall" | "all";
/** manual = opened by the operator: stays until closed and pauses the auto rotation. */
type Spot = { id: string; manual: boolean };

function subline(e: VisionEntry) {
  return [e.role, e.programme].filter(Boolean).join(" · ");
}

/**
 * Big-screen board for the live event. Approved entries only, refreshed every 15 s.
 *
 * Wall view: columns auto-scroll once they overflow the screen (hover pauses them);
 * with auto-scroll off, or too few goals to overflow, the wall scrolls by hand.
 * All view: every goal fitted on one screen.
 * Click any goal to spotlight it; ← / → step through goals while a spotlight is open.
 * Keys: V = view all, A = auto-scroll, S = auto spotlight, F = fullscreen, Esc = close.
 */
export default function VisionBoardPage() {
  const [entries, setEntries] = useState<VisionEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [cols, setCols] = useState(5);
  const [view, setView] = useState<View>("wall");
  const [autoScroll, setAutoScroll] = useState(true);
  const [metrics, setMetrics] = useState({ cardH: 0, wallH: 0 });
  // Defaults when the board opens: auto-scroll on, auto spotlight off, music on.
  const [autoSpot, setAutoSpot] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [joinUrl, setJoinUrl] = useState("");
  const qrRef = useRef<HTMLCanvasElement>(null);
  const touchX = useRef<number | null>(null);
  const [canFullscreen, setCanFullscreen] = useState(false);
  // Background music is ON by default. Browsers block sound until the first click or
  // keypress, so we try straight away; if blocked, a hint shows and the first
  // interaction anywhere on the page starts it.
  const music = useRef<BoardMusic | null>(null);
  const musicWanted = useRef(true);
  const [musicOn, setMusicOn] = useState(false);
  const [musicBlocked, setMusicBlocked] = useState(false);
  const playMusic = useCallback(async () => {
    const m = (music.current ??= new BoardMusic());
    const ok = await m.start();
    setMusicOn(m.playing);
    setMusicBlocked(!ok && musicWanted.current);
  }, []);
  useEffect(() => {
    music.current = new BoardMusic();
    playMusic();
    const unlock = (e: Event) => {
      if (!musicWanted.current || music.current?.playing) return;
      // Let the Music button / M key handle their own toggle.
      if (e instanceof KeyboardEvent && e.key.toLowerCase() === "m") return;
      if ((e.target as Element | null)?.closest?.(".vbb-music")) return;
      playMusic();
    };
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("keydown", unlock, true);
    return () => {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
      music.current?.stop();
    };
  }, [playMusic]);
  const toggleMusic = useCallback(() => {
    if (music.current?.playing) {
      musicWanted.current = false;
      music.current.stop();
      setMusicOn(false);
      setMusicBlocked(false);
    } else {
      musicWanted.current = true;
      playMusic();
    }
  }, [playMusic]);

  // Hover-pause for auto-scroll only while the mouse is actually moving over the wall:
  // a resting cursor (e.g. after going fullscreen) no longer freezes the scroll.
  // The cursor also hides itself when idle.
  const [pointerActive, setPointerActive] = useState(false);
  const [cursorIdle, setCursorIdle] = useState(false);
  const pointerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onWallMove = useCallback(() => {
    setPointerActive(true);
    if (pointerTimer.current) clearTimeout(pointerTimer.current);
    pointerTimer.current = setTimeout(() => setPointerActive(false), 2500);
  }, []);
  const onWallLeave = useCallback(() => {
    if (pointerTimer.current) clearTimeout(pointerTimer.current);
    setPointerActive(false);
  }, []);
  useEffect(() => {
    const onMove = () => {
      setCursorIdle(false);
      if (idleTimer.current) clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => setCursorIdle(true), 3000);
    };
    window.addEventListener("mousemove", onMove);
    return () => {
      window.removeEventListener("mousemove", onMove);
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (pointerTimer.current) clearTimeout(pointerTimer.current);
    };
  }, []);
  const wallRef = useRef<HTMLDivElement>(null);
  const allRef = useRef<HTMLDivElement>(null);
  const [allSize, setAllSize] = useState({ w: 0, h: 0 });
  const seen = useRef<Set<string> | null>(null);
  const queue = useRef<string[]>([]);
  const cursor = useRef(0);

  // Newest first: the order for the "all" view, spotlight rotation and ← / →.
  const ordered = useMemo(() => [...entries].reverse(), [entries]);
  const orderedRef = useRef(ordered);
  orderedRef.current = ordered;
  const pausedRef = useRef(false);
  pausedRef.current = view === "all" || !!spot?.manual;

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
    // iPhone Safari has no Fullscreen API: hide the button rather than show a dead one.
    setCanFullscreen(!!document.fullscreenEnabled);
    // QR goes straight to the page; the text shows the short /2027 link (redirect in next.config.mjs).
    const url = `${window.location.origin}/vision2027`;
    setJoinUrl(`${window.location.host}/2027`);
    if (qrRef.current) {
      QRCode.toCanvas(qrRef.current, url, { margin: 0, width: 240, color: { dark: "#034b76", light: "#ffffff" } });
    }
  }, []);

  // Goals dealt across columns in a shuffled (but stable between polls) order.
  const columns = useMemo(() => {
    const out: VisionEntry[][] = Array.from({ length: cols }, () => []);
    shuffled(entries, "wall").forEach((e, i) => out[i % cols].push(e));
    return out;
  }, [entries, cols]);

  // Average card height (incl. gap) and wall height. Measured from whatever is rendered;
  // card width is the same in every layout, so this doesn't depend on the current mode.
  useLayoutEffect(() => {
    const wall = wallRef.current;
    if (!wall || view !== "wall") return;
    const measure = () => {
      const cards = Array.from(wall.querySelectorAll<HTMLElement>(".vbb-card"));
      const set = wall.querySelector<HTMLElement>(".vbb-set");
      const gap = set ? parseFloat(getComputedStyle(set).rowGap) || 0 : 0;
      const avg = cards.length ? cards.reduce((s, c) => s + c.offsetHeight, 0) / cards.length : 0;
      setMetrics((m) => {
        const next = { cardH: Math.round(avg + gap), wallH: wall.clientHeight };
        return m.cardH === next.cardH && m.wallH === next.wallH ? m : next;
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wall);
    wall.querySelectorAll(".vbb-set").forEach((s) => ro.observe(s));
    return () => ro.disconnect();
  }, [columns, view, autoScroll]);

  // Auto-scroll runs whenever it's switched on and there are 2+ goals.
  const scrolling = view === "wall" && autoScroll && entries.length >= 2;

  // Auto-scroll loops: each column plays sequence A then a different shuffle B, rendered
  // [A, B, A, B] and moved by -50%, so the seam is seamless and no goal sits next to
  // itself. If the goals dealt into columns wouldn't fill the screen (or give every
  // column 3+), each column cycles through ALL goals from a different starting point,
  // repeated until it's taller than the screen.
  const loops = useMemo(() => {
    if (!scrolling) return null;
    const { cardH, wallH } = metrics;
    const tallestCol = Math.max(...columns.map((c) => c.length));
    const fillsScreen = cardH > 0 && tallestCol * cardH > wallH;
    const few = entries.length < cols * 3 || !fillsScreen;
    const pool = shuffled(entries, "pool");
    return columns.map((col, ci) => {
      const base = few ? rotate(pool, Math.round((ci * pool.length) / cols)) : col;
      const reps = cardH > 0 ? Math.max(1, Math.ceil((wallH * 1.2) / (base.length * cardH))) : 2;
      const b = fixSeam(base, shuffled(base, `b${ci}`));
      return [repeat(base, reps), repeat(b, reps)];
    });
  }, [scrolling, entries, cols, columns, metrics]);

  // Size of the "all" area, to fit every card on one screen.
  useLayoutEffect(() => {
    const el = allRef.current;
    if (!el || view !== "all") return;
    const measure = () => {
      const cs = getComputedStyle(el);
      const px = (v: string) => parseFloat(v) || 0;
      setAllSize({
        w: el.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight),
        h: el.clientHeight - px(cs.paddingTop) - px(cs.paddingBottom)
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view]);

  const grid = useMemo(() => fitGrid(ordered.length, allSize.w, allSize.h), [ordered.length, allSize]);

  // Automatic spotlight rotation: queued new arrivals first, then everyone, newest first.
  useEffect(() => {
    if (!autoSpot) {
      setSpot((s) => (s && !s.manual ? null : s));
      return;
    }
    let hide: ReturnType<typeof setTimeout>;
    const show = () => {
      if (pausedRef.current) return;
      const list = orderedRef.current;
      if (!list.length) return;
      let next: VisionEntry | undefined;
      while (queue.current.length && !next) {
        const id = queue.current.shift();
        next = list.find((e) => e.id === id);
      }
      if (!next) {
        next = list[cursor.current % list.length];
        cursor.current += 1;
      }
      setSpot({ id: next.id, manual: false });
      clearTimeout(hide);
      hide = setTimeout(() => setSpot((s) => (s && !s.manual ? null : s)), SPOT_SHOW_MS);
    };
    const first = setTimeout(show, 4000);
    const t = setInterval(show, SPOT_EVERY_MS);
    return () => {
      clearTimeout(first);
      clearTimeout(hide);
      clearInterval(t);
    };
  }, [autoSpot]);

  const openSpot = useCallback((id: string) => setSpot({ id, manual: true }), []);

  const step = useCallback((dir: 1 | -1) => {
    setSpot((s) => {
      const list = orderedRef.current;
      if (!s || !list.length) return s;
      const i = list.findIndex((e) => e.id === s.id);
      const next = list[(i + dir + list.length) % list.length];
      return { id: next.id, manual: true };
    });
  }, []);

  // Keyboard shortcuts for the operator.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "f") toggleFullscreen();
      else if (k === "m") toggleMusic();
      else if (k === "s") setAutoSpot((v) => !v);
      else if (k === "a") setAutoScroll((v) => !v);
      else if (k === "v") setView((v) => (v === "all" ? "wall" : "all"));
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Escape") {
        setSpot((s) => {
          if (!s) setView("wall");
          return null;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, toggleMusic]);

  const spotEntry = spot ? entries.find((e) => e.id === spot.id) : undefined;
  const spotIndex = spotEntry ? ordered.indexOf(spotEntry) : -1;

  const card = (e: VisionEntry, key: string, hidden = false) => (
    <button
      key={key}
      type="button"
      className={`vbb-card ${fresh.has(e.id) ? "fresh" : ""}`}
      onClick={() => openSpot(e.id)}
      tabIndex={hidden ? -1 : 0}
      aria-label={hidden ? undefined : `Spotlight ${e.name}: ${e.goal}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={e.photo_url} alt="" loading="lazy" />
      <p>{e.goal}</p>
      <small>
        <b>{e.name}</b> · {subline(e)}
      </small>
    </button>
  );

  return (
    <div className={`vbb ${cursorIdle ? "idle" : ""}`}>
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
            Scan or visit
            <i>{joinUrl || "…"}</i>
          </span>
        </div>
        {/* On a phone a QR code is no use: a plain link instead (shown via CSS). */}
        <a className="vbb-join-link" href="/vision2027">
          + Add your goal
        </a>
      </header>

      {loaded && entries.length === 0 ? (
        <div className="vbb-empty">
          <div>
            <h2>The board is waiting for your goals.</h2>
            <p>Scan the QR code to add yours. It appears here once the SST team approves it.</p>
          </div>
        </div>
      ) : view === "all" ? (
        <div className="vbb-all" ref={allRef}>
          <div
            className={`vbb-all-grid ${grid.captions ? "" : "mosaic"}`}
            style={{
              gridTemplateColumns: `repeat(${grid.cols}, ${grid.cardW}px)`,
              gap: `${grid.gap}px`,
              ["--fs" as string]: `${Math.max(10, grid.cardW * 0.065)}px`
            }}
          >
            {ordered.map((e) => (
              <button
                key={e.id}
                type="button"
                className="vbb-mini"
                onClick={() => openSpot(e.id)}
                title={grid.captions ? undefined : `${e.name}: ${e.goal}`}
                aria-label={`Spotlight ${e.name}: ${e.goal}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={e.photo_url} alt="" loading="lazy" />
                {grid.captions && (
                  <>
                    <p>{e.goal}</p>
                    <small>{e.name}</small>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          className={`vbb-wall ${scrolling ? "auto" : "manual"} ${scrolling && pointerActive ? "paused" : ""}`}
          ref={wallRef}
          onMouseMove={onWallMove}
          onMouseLeave={onWallLeave}
        >
          {columns.map((col, ci) => {
            const loop = loops?.[ci];
            return (
              <div key={ci} className="vbb-col">
                <div
                  className="vbb-col-inner"
                  style={
                    loop
                      ? ({
                          animationDuration: `${(loop[0].length + loop[1].length) * 9 + ci * 4}s`,
                          animationDirection: ci % 2 ? "reverse" : "normal",
                          // Also as variables, for the reduced-motion override in vision.css.
                          "--vbb-dur": `${(loop[0].length + loop[1].length) * 9 + ci * 4}s`,
                          "--vbb-dir": ci % 2 ? "reverse" : "normal"
                        } as React.CSSProperties)
                      : undefined
                  }
                >
                  {loop ? (
                    [loop[0], loop[1], loop[0], loop[1]].map((seq, si) => (
                      <div key={si} className="vbb-set" aria-hidden={si > 0 || undefined}>
                        {seq.map((e, i) => card(e, `${si}-${i}-${e.id}`, si > 0))}
                      </div>
                    ))
                  ) : (
                    <div className="vbb-set">{col.map((e) => card(e, e.id))}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {spotEntry && (
        <div
          className="vbb-spot"
          onClick={() => setSpot(null)}
          onTouchStart={(ev) => (touchX.current = ev.touches[0].clientX)}
          onTouchEnd={(ev) => {
            // Swipe left / right to step through goals on a phone or tablet.
            const start = touchX.current;
            touchX.current = null;
            if (start === null) return;
            const dx = ev.changedTouches[0].clientX - start;
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={`${spotEntry.name}'s 2027 goal`}
        >
          <div className="vbb-spot-card" onClick={(ev) => ev.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={spotEntry.photo_url} alt="" />
            <div>
              <small className="k">{fresh.has(spotEntry.id) ? "JUST PINNED" : "MY 2027 GOAL"}</small>
              <blockquote>“{spotEntry.goal}”</blockquote>
              <div className="who">
                {spotEntry.name}
                <span>{subline(spotEntry)}</span>
              </div>
            </div>
            <button type="button" className="vbb-spot-close" onClick={() => setSpot(null)} aria-label="Close">
              ×
            </button>
          </div>
          {spot?.manual && ordered.length > 1 && (
            <div className="vbb-spot-nav" onClick={(ev) => ev.stopPropagation()}>
              <button type="button" onClick={() => step(-1)} aria-label="Previous goal">
                ←
              </button>
              <span>
                {spotIndex + 1} / {ordered.length}
              </span>
              <button type="button" onClick={() => step(1)} aria-label="Next goal">
                →
              </button>
            </div>
          )}
        </div>
      )}

      {musicBlocked && (
        <div className="vbb-music-hint" role="status">
          ♪ Click anywhere to start the music
        </div>
      )}

      <div className="vbb-controls" role="toolbar" aria-label="Board controls">
        <button
          type="button"
          className={view === "all" ? "on" : ""}
          aria-pressed={view === "all"}
          onClick={() => setView((v) => (v === "all" ? "wall" : "all"))}
        >
          {view === "all" ? "Back to wall" : "View all"} <kbd>V</kbd>
        </button>
        {view === "wall" && (
          <button type="button" className={autoScroll ? "on" : ""} aria-pressed={autoScroll} onClick={() => setAutoScroll((v) => !v)}>
            Auto-scroll <kbd>A</kbd>
          </button>
        )}
        <button type="button" className={autoSpot ? "on" : ""} aria-pressed={autoSpot} onClick={() => setAutoSpot((v) => !v)}>
          Spotlight <kbd>S</kbd>
        </button>
        <button type="button" className={`vbb-music ${musicOn ? "on" : ""}`} aria-pressed={musicOn} onClick={toggleMusic}>
          {musicOn ? "♪ Music" : "Music"} <kbd>M</kbd>
        </button>
        {canFullscreen && (
          <button type="button" className="vbb-fs" onClick={toggleFullscreen}>
            Fullscreen <kbd>F</kbd>
          </button>
        )}
      </div>
    </div>
  );
}

/** FNV-1a hash: a stable pseudo-random rank per goal, so the shuffle doesn't change every poll. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffled(list: VisionEntry[], salt: string) {
  return [...list].sort((a, b) => hash(a.id + salt) - hash(b.id + salt));
}

/** list repeated `times` times. Safe for no-neighbour repeats when list has 2+ distinct goals. */
function repeat<T>(list: T[], times: number) {
  return Array.from({ length: times }, () => list).flat();
}

function rotate<T>(list: T[], by: number) {
  if (!list.length) return list;
  const r = ((by % list.length) + list.length) % list.length;
  return [...list.slice(r), ...list.slice(0, r)];
}

/** Rotate B so it doesn't start with A's last goal or end with A's first (the loop seams). */
function fixSeam(a: VisionEntry[], b: VisionEntry[]) {
  for (let r = 0; r < b.length; r++) {
    const c = rotate(b, r);
    if (c[0].id !== a[a.length - 1].id && c[c.length - 1].id !== a[0].id) return c;
  }
  return b;
}

/**
 * Largest card width at which all `n` cards fit in w×h — always fits, however many.
 * Cards show photo + goal while there's room for readable text (≥ 120px wide);
 * below that they become a photo-only mosaic (goal on hover / click).
 */
function fitGrid(n: number, w: number, h: number) {
  if (!n || !w || !h) return { cols: 1, cardW: 200, gap: 8, captions: true };
  const best = (ratio: number, gap: number) => {
    let out = { cols: 1, cardW: 0 };
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const cardW = Math.min((w - gap * (cols - 1)) / cols, (h - gap * (rows - 1)) / rows / ratio);
      if (cardW > out.cardW) out = { cols, cardW };
    }
    return out;
  };
  const withText = best(1.62, Math.max(8, w * 0.008));
  if (withText.cardW >= 120) {
    return { ...withText, cardW: Math.floor(Math.min(withText.cardW, 320)), gap: Math.max(8, w * 0.008), captions: true };
  }
  const gap = n > 300 ? 2 : 4;
  const mosaic = best(1.25, gap);
  return { ...mosaic, cardW: Math.max(1, Math.floor(mosaic.cardW)), gap, captions: false };
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
  else document.documentElement.requestFullscreen().catch(() => undefined);
}
