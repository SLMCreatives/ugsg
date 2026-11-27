"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VISION_LIMITS, validateVisionFields } from "@/lib/vision2027";
import {
  CARD_SIZES,
  canvasToFile,
  preparePhoto,
  renderCard,
  type CardFormat
} from "@/lib/vision2027-card";
import { vbBody, vbDisplay } from "./fonts";

type Step = "intro" | "create" | "done";

const FONTS = { display: vbDisplay.style.fontFamily, body: vbBody.style.fontFamily };

const STARTERS = [
  "Make the Dean’s List",
  "Land my first internship",
  "Graduate on time",
  "Start my own small business",
  "Get fit and stay consistent",
  "Speak up more in class"
];

// Illustrative examples only. Stock photos from Pexels (free licence):
// 11719267 Sewupari Studio · 9159272 Mikhail Nilov · 18820771 Ameer Ridz.
const EXAMPLES = [
  { goal: "Make the Dean’s List every semester", who: "Aisyah · Student", photo: "/vision2027/hijab-student.jpg", pos: "50% 22%" },
  { goal: "Land my first internship in tech", who: "Priya · Student", photo: "/vision2027/indian-student.jpg", pos: "50% 18%" },
  { goal: "Graduate and make my parents proud", who: "Hafiz · Student", photo: "/vision2027/graduation.jpg", pos: "52% 30%" }
];

const EVENT = "Monday, 21 December 2026 · 7.30 pm (MYT) · Microsoft Teams";

/** Grey stand-in so the preview card renders before a photo is chosen. */
function placeholderPhoto() {
  const c = document.createElement("canvas");
  c.width = 864;
  c.height = 1080;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 1080);
  g.addColorStop(0, "#eaf1f8");
  g.addColorStop(1, "#d6e2ee");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 864, 1080);
  ctx.fillStyle = "#a3b5c8";
  ctx.beginPath();
  ctx.arc(432, 430, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(432, 900, 300, 260, 0, Math.PI, 0);
  ctx.fill();
  return c;
}

export default function Vision2027Page() {
  const [step, setStep] = useState<Step>("intro");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"Student" | "Staff">("Student");
  const [programme, setProgramme] = useState("");
  const [goal, setGoal] = useState("");
  const [consent, setConsent] = useState(false);
  const [photo, setPhoto] = useState<{ blob: Blob; canvas: HTMLCanvasElement; previewUrl: string } | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [format, setFormat] = useState<CardFormat>("story");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [entryId, setEntryId] = useState("");
  const [shareSupported, setShareSupported] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cardUrl, setCardUrl] = useState("");

  const previewRef = useRef<HTMLCanvasElement>(null);
  const placeholderRef = useRef<HTMLCanvasElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const heroCtaRef = useRef<HTMLButtonElement>(null);
  const [showStickyCta, setShowStickyCta] = useState(false);

  // Phones: once the hero button scrolls off the top, show a sticky one at the bottom.
  useEffect(() => {
    const el = heroCtaRef.current;
    if (step !== "intro" || !el) {
      setShowStickyCta(false);
      return;
    }
    const io = new IntersectionObserver(([e]) => setShowStickyCta(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [step]);

  useEffect(() => {
    setEntryId(crypto.randomUUID());
    try {
      const probe = new File([new Blob()], "x.png", { type: "image/png" });
      setShareSupported(!!navigator.canShare?.({ files: [probe] }));
    } catch {
      setShareSupported(false);
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (step !== "intro") headingRef.current?.focus();
  }, [step]);

  const cardData = useCallback(
    () => ({
      photo: photo?.canvas ?? (placeholderRef.current ??= placeholderPhoto()),
      name,
      role,
      programme,
      goal: goal.trim() || "Write your goal for 2027 and watch it appear here."
    }),
    [photo, name, role, programme, goal]
  );

  // Live preview while creating, and the final card on the done screen.
  useEffect(() => {
    if (step === "intro" || !previewRef.current) return;
    const canvas = previewRef.current;
    const t = setTimeout(() => {
      renderCard(canvas, format, cardData(), FONTS)
        .then(() => {
          if (step === "done") setCardUrl(canvas.toDataURL("image/png"));
        })
        .catch(() => undefined);
    }, 120);
    return () => clearTimeout(t);
  }, [step, format, cardData]);

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoBusy(true);
    setError("");
    try {
      const p = await preparePhoto(file);
      if (photo) URL.revokeObjectURL(photo.previewUrl);
      setPhoto(p);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} If it’s a HEIC photo, try a screenshot of it or another photo.`
          : "Couldn’t open that photo."
      );
    } finally {
      setPhotoBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const invalid = validateVisionFields({ name, goal, programme, role });
    if (!photo) return setError("Please take or upload a photo first.");
    if (invalid) return setError(invalid);
    if (!consent) return setError("Please tick the consent box so we can add you to the board.");
    setSaving(true);
    setError("");
    try {
      const fd = new FormData();
      fd.set("id", entryId);
      fd.set("name", name);
      fd.set("role", role);
      fd.set("programme", programme);
      fd.set("goal", goal);
      fd.set("consent", "yes");
      fd.set("photo", photo.blob, "photo.jpg");
      const res = await fetch("/api/vision2027/submit", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const caption = `My goal for 2027: ${goal.trim()} ✨\n\nAdd yours to the UNITAR Vision Board 2027 👉 ${
    typeof window !== "undefined" ? window.location.origin : ""
  }/vision2027\n\n#UNITARVision2027 #BangkitSeries #UNITAR`;

  async function share() {
    if (!previewRef.current) return;
    const file = await canvasToFile(previewRef.current, `unitar-vision-2027-${format}.png`);
    try {
      await navigator.share({ files: [file], title: "My 2027 vision", text: caption });
    } catch {
      /* user closed the share sheet */
    }
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  function startOver() {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(null);
    setGoal("");
    setName("");
    setProgramme("");
    setConsent(false);
    setCardUrl("");
    setEntryId(crypto.randomUUID());
    setStep("create");
  }

  const goalLeft = VISION_LIMITS.goal - goal.length;

  return (
    <div className="vb">
      <header className="vb-header">
        <button type="button" className="vb-brand" onClick={() => step !== "done" && setStep("intro")}>
          Vision Board <b>2027</b>
          <span>Bangkit Series · 2026 Recap, 2027 Reset</span>
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="vb-logo" src="/logo_unitar_wordmark.png" alt="UNITAR International University" />
      </header>

      {step === "intro" && (
        <main>
          <section className="vb-hero">
            <div className="vb-hero-copy">
              <span className="vb-eyebrow">
                <i /> UNITAR VISION BOARD 2027
              </span>
              <h1>
                2027 is almost here.
                <br />
                <em>What will you make of it?</em>
              </h1>
              <p className="vb-lead">
                We’re looking forward to 2027 and everything it brings. As a university, we have so much we want
                to do, and plenty we want to achieve together.
              </p>
              <p className="vb-copy">
                But next year isn’t only our story. <strong>We want to hear from you.</strong> What is your goal for
                2027? Take or upload a picture of yourself, write your goal, and pin it to the UNITAR Vision Board.
              </p>
              <button ref={heroCtaRef} type="button" className="vb-primary" onClick={() => setStep("create")}>
                Add my 2027 goal <span aria-hidden>→</span>
              </button>
              <div className="vb-meta">
                <span>About 2 minutes</span>
                <span>One photo + one goal</span>
                <span>Get a card to share</span>
              </div>
            </div>

            <div className="vb-collage" aria-hidden>
              <div className="vb-sun" />
              <div className="vb-orbit" />
              <div className="vb-year">2027</div>
              {EXAMPLES.map((ex, i) => (
                <figure key={ex.goal} className={`vb-mini vb-mini-${i}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="vb-mini-photo" src={ex.photo} alt="" style={{ objectPosition: ex.pos }} />
                  <figcaption>
                    <b>“{ex.goal}”</b>
                    <small>{ex.who}</small>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>

          <section className="vb-steps">
            <h2>How it works</h2>
            <ol>
              <li>
                <span>01</span>
                <h3>Snap or upload</h3>
                <p>Take a selfie or upload any photo that represents you or your goal.</p>
              </li>
              <li>
                <span>02</span>
                <h3>Write your 2027 goal</h3>
                <p>One goal, in your own words. Big or small, as long as it matters to you.</p>
              </li>
              <li>
                <span>03</span>
                <h3>Share your card</h3>
                <p>Download your Vision 2027 card and post it to Instagram, Facebook or TikTok.</p>
              </li>
            </ol>
          </section>

          <section className="vb-event">
            <div>
              <span className="vb-eyebrow light">LIVE UNVEILING</span>
              <h2>See your goal on the big screen.</h2>
              <p>
                We’ll unveil the UNITAR Vision Board 2027, with every student and staff goal, live at{" "}
                <strong>Bangkit Series: 2026 Recap, 2027 Reset</strong>.
              </p>
              <p className="vb-event-date">{EVENT}</p>
            </div>
            <button type="button" className="vb-primary light" onClick={() => setStep("create")}>
              Add my goal <span aria-hidden>→</span>
            </button>
          </section>

          <div className={`vb-sticky-cta ${showStickyCta ? "show" : ""}`} aria-hidden={!showStickyCta}>
            <button
              type="button"
              className="vb-primary"
              tabIndex={showStickyCta ? 0 : -1}
              onClick={() => setStep("create")}
            >
              Add my 2027 goal <span aria-hidden>→</span>
            </button>
          </div>
        </main>
      )}

      {step === "create" && (
        <main className="vb-create">
          <form className="vb-form" onSubmit={submit} noValidate>
            <span className="vb-eyebrow">
              <i /> YOUR 2027 CARD
            </span>
            <h1 ref={headingRef} tabIndex={-1}>
              Pin your goal to the board.
            </h1>

            <fieldset className="vb-field">
              <legend>1. Your photo</legend>
              <div className="vb-photo-row">
                <div className="vb-photo-thumb">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo.previewUrl} alt="Your chosen photo" />
                  ) : (
                    <span>{photoBusy ? "…" : "No photo yet"}</span>
                  )}
                </div>
                <div className="vb-photo-buttons">
                  <button type="button" className="vb-secondary" onClick={() => cameraRef.current?.click()}>
                    📷 Take a photo
                  </button>
                  <button type="button" className="vb-secondary" onClick={() => uploadRef.current?.click()}>
                    🖼️ {photo ? "Choose another" : "Upload a photo"}
                  </button>
                  <small>A selfie, or anything that represents your goal. We crop it to a portrait frame.</small>
                </div>
              </div>
              <input ref={cameraRef} type="file" accept="image/*" capture="user" hidden onChange={onPhoto} />
              <input ref={uploadRef} type="file" accept="image/*" hidden onChange={onPhoto} />
            </fieldset>

            <fieldset className="vb-field">
              <legend>2. About you</legend>
              <label>
                Name on the board
                <input
                  value={name}
                  maxLength={VISION_LIMITS.name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aina, or your nickname"
                  autoComplete="given-name"
                />
              </label>
              <div className="vb-toggle" role="radiogroup" aria-label="I am">
                {(["Student", "Staff"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={role === r}
                    className={role === r ? "on" : ""}
                    onClick={() => setRole(r)}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <label>
                {role === "Student" ? "Programme" : "Department"} <span className="vb-optional">optional</span>
                <input
                  value={programme}
                  maxLength={VISION_LIMITS.programme}
                  onChange={(e) => setProgramme(e.target.value)}
                  placeholder={role === "Student" ? "e.g. Diploma in Business" : "e.g. Student Success Team"}
                />
              </label>
            </fieldset>

            <fieldset className="vb-field">
              <legend>3. Your goal for 2027</legend>
              <textarea
                value={goal}
                maxLength={VISION_LIMITS.goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="In 2027, I will…"
                rows={3}
                aria-describedby="vb-goal-count"
              />
              <span id="vb-goal-count" className={`vb-count ${goalLeft < 15 ? "low" : ""}`}>
                {goalLeft} characters left
              </span>
              <div className="vb-chips" aria-label="Need ideas?">
                <small>Need a nudge?</small>
                {STARTERS.map((s) => (
                  <button key={s} type="button" onClick={() => setGoal(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>

            {/* Inside the form so phones see it right after typing the goal;
                on desktop CSS places it as the sticky right-hand column. */}
            <aside className="vb-preview" aria-label="Live preview of your card">
              <div className="vb-preview-head">
                <span>Live preview</span>
                <FormatToggle format={format} setFormat={setFormat} />
              </div>
              <canvas ref={previewRef} className={`vb-canvas ${format}`} />
            </aside>

            <label className="vb-consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                I agree that my photo, name and goal may be shown on the UNITAR Vision Board 2027, including live at
                the Bangkit Series event and on UNITAR’s channels. The SST team reviews every entry before it
                appears.
              </span>
            </label>

            {error && (
              <p className="vb-error" role="alert">
                {error}
              </p>
            )}

            <div className="vb-actions">
              <button type="button" className="vb-back" onClick={() => setStep("intro")}>
                ← Back
              </button>
              <button type="submit" className="vb-primary" disabled={saving || photoBusy}>
                {saving ? "Pinning your goal…" : "Add to the vision board"} <span aria-hidden>→</span>
              </button>
            </div>
          </form>
        </main>
      )}

      {step === "done" && (
        <main className="vb-done">
          <section className="vb-done-copy">
            <div className="vb-success" aria-hidden>
              ✓
            </div>
            <span className="vb-eyebrow">
              <i /> YOU’RE ON THE BOARD
            </span>
            <h1 ref={headingRef} tabIndex={-1}>
              2027, <em>here you come.</em>
            </h1>
            <p>
              Your goal has been sent to the UNITAR Vision Board. The SST team will review it, and once approved it
              joins the big board we unveil live on <strong>{EVENT}</strong>.
            </p>

            <h2>Share your card</h2>
            <FormatToggle format={format} setFormat={setFormat} />
            <div className="vb-share-buttons">
              {shareSupported && (
                <button type="button" className="vb-primary" onClick={share}>
                  Share to Instagram, TikTok or Facebook <span aria-hidden>↗</span>
                </button>
              )}
              <a
                className={shareSupported ? "vb-secondary" : "vb-primary"}
                href={cardUrl || undefined}
                download={`unitar-vision-2027-${format}.png`}
                aria-disabled={!cardUrl}
              >
                Download image <span aria-hidden>↓</span>
              </a>
            </div>
            <ul className="vb-tips">
              <li>
                <b>Instagram or Facebook Story:</b> use the Story (9:16) card. Tag your friends and challenge them to add
                theirs.
              </li>
              <li>
                <b>TikTok:</b> post it as a photo, or use it as the cover of your 2027 reset video.
              </li>
              <li>
                <b>Feed post:</b> switch to Post (4:5) for an Instagram or Facebook feed post.
              </li>
            </ul>
            <div className="vb-caption">
              <p>{caption}</p>
              <button type="button" className="vb-text-link" onClick={copyCaption}>
                {copied ? "Copied ✓" : "Copy caption"}
              </button>
            </div>
            <button type="button" className="vb-text-link" onClick={startOver}>
              Add another goal
            </button>
          </section>
          <aside className="vb-preview done">
            <canvas ref={previewRef} className={`vb-canvas ${format}`} aria-label="Your Vision 2027 card" />
          </aside>
        </main>
      )}

      <footer className="vb-footer">
        <span>© UNITAR International University · Student Success Team</span>
        <a href="mailto:sst@unitar.my">sst@unitar.my</a>
      </footer>
    </div>
  );
}

function FormatToggle({ format, setFormat }: { format: CardFormat; setFormat: (f: CardFormat) => void }) {
  return (
    <div className="vb-toggle small" role="radiogroup" aria-label="Card size">
      {(Object.keys(CARD_SIZES) as CardFormat[]).map((f) => (
        <button
          key={f}
          type="button"
          role="radio"
          aria-checked={format === f}
          className={format === f ? "on" : ""}
          onClick={() => setFormat(f)}
        >
          {CARD_SIZES[f].label}
        </button>
      ))}
    </div>
  );
}
