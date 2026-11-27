"use client";

import { useEffect, useRef, useState } from "react";
import "./bangkit.css";

type View = "landing" | "rsvp" | "done";
type Form = { name: string; matric: string; email: string; phone: string };

const EVENT_DATE = "Monday, 21 December 2026";
const EVENT_TIME = "7.30–8.30 pm (MYT)";

const CALENDAR_URL =
  "https://calendar.google.com/calendar/render?action=TEMPLATE" +
  "&text=" +
  encodeURIComponent("Bangkit Series: 2026 Recap, 2027 Reset") +
  "&dates=20261221T113000Z/20261221T123000Z" +
  "&details=" +
  encodeURIComponent(
    "Online student sharing session by UNITAR's Student Success Team on Microsoft Teams. The joining link will be sent to your email."
  ) +
  "&location=" +
  encodeURIComponent("Microsoft Teams");

const PROGRAMME = [
  {
    time: "7.30",
    title: "Welcome",
    text: "Meet the storytellers and sum up your year with an emoji in the chat."
  },
  {
    time: "7.35",
    title: "Group assignments",
    text: "Two students share what their classmates brought to the table, with a reflection from the SRC."
  },
  {
    time: "7.47",
    title: "Balancing work and study",
    text: "Two students on planning around shifts and getting help when deadlines clash, with Student Experience."
  },
  {
    time: "7.59",
    title: "Student confidence",
    text: "Two students share what helped them speak up or try something new."
  },
  {
    time: "8.11",
    title: "2027 Reset open mic",
    text: "Raise your hand in Teams and share a goal and your first step towards it."
  },
  {
    time: "8.16",
    title: "2027 Vision Board launch",
    text: "See goals from students and staff, then add or update your own goal card live."
  },
  {
    time: "8.25",
    title: "Convocation and closing",
    text: "A look at UNITAR’s 2026 Convocation to connect today’s goals to graduation day."
  }
];

const TAKEAWAYS = [
  { mark: "01", title: "Real stories", text: "Six 2026-intake students, three minutes each, about the year they actually had." },
  { mark: "02", title: "One idea to try", text: "Leave with something a fellow student did that you can try yourself." },
  { mark: "03", title: "A first step for January", text: "Turn a 2027 goal into one small step you can take next month." }
];

const emptyForm: Form = { name: "", matric: "", email: "", phone: "" };

function validate(f: Form) {
  if (!f.name.trim()) return "Please enter your full name.";
  if (!/^[A-Za-z0-9-]{5,20}$/.test(f.matric.trim())) return "Please check your matric number.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return "Please enter a valid email address.";
  if (!/^(\+?6?01)[0-9]{8,9}$/.test(f.phone.replace(/[\s-]/g, "")))
    return "Please enter a Malaysian mobile number, e.g. 012-345 6789.";
  return "";
}

export default function BangkitLandingPage() {
  const [view, setView] = useState<View>("landing");
  const [form, setForm] = useState<Form>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [already, setAlready] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    headingRef.current?.focus();
  }, [view]);

  function update(key: keyof Form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const invalid = validate(form);
    if (invalid) {
      setError(invalid);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/bangkit-rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setAlready(Boolean(data.already));
      setView("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const firstName = form.name.trim().split(/\s+/)[0] || "";

  return (
    <div className="bk">
      <header className="bk-header">
        <button
          type="button"
          className="bk-brand"
          aria-label="Bangkit Series home"
          onClick={() => {
            if (view === "rsvp") setView("landing");
          }}
        >
          <span>
            Bangkit Series
            <span className="bk-brand-sub">2026 Recap, 2027 Reset</span>
          </span>
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bk-logo" src="/logo_unitar_wordmark.png" alt="UNITAR International University" />
      </header>

      {view === "done" ? (
        <main className="bk-thanks">
          <div className="bk-success">✓</div>
          <span className="bk-eyebrow">{already ? "YOU’RE ALREADY ON THE LIST" : "YOUR SEAT IS SAVED"}</span>
          <h1 ref={headingRef} tabIndex={-1}>
            See you there{firstName ? `, ${firstName}` : ""}.
            <br />
            <em>Now set your 2027 goal.</em>
          </h1>
          <p>
            {EVENT_DATE} · {EVENT_TIME} · Microsoft Teams. SST will email the Teams joining link to{" "}
            <strong>{form.email.trim().toLowerCase()}</strong> before the session.
          </p>

          <div className="bk-vision-cta">
            <span className="bk-eyebrow">BEFORE THE SESSION</span>
            <h2>Put your 2027 goal on the Vision Board.</h2>
            <p>
              Make your goal card now and it could be one of the first we show when the board
              launches live at 8.16 pm. It takes about two minutes.
            </p>
            <a className="bk-primary" href="/vision2027">
              Create my 2027 goal card <span>→</span>
            </a>
          </div>

          <div className="bk-thanks-links">
            <a className="bk-text-link" href={CALENDAR_URL} target="_blank" rel="noopener noreferrer">
              Add to Google Calendar
            </a>
            <a className="bk-text-link" href="mailto:sst@unitar.my">
              Questions? Contact SST
            </a>
          </div>
        </main>
      ) : view === "rsvp" ? (
        <main className="bk-survey">
          <aside className="bk-aside">
            <span className="bk-eyebrow">YOU’RE INVITED</span>
            <h2>
              Little reflections.
              <br />
              <em>Big beginnings.</em>
            </h2>
            <p>2026 Recap, 2027 Reset</p>
            <div className="bk-sections">
              <div className="active">
                <span>◷</span>
                {EVENT_DATE}
              </div>
              <div className="active">
                <span>◔</span>
                {EVENT_TIME}
              </div>
              <div className="active">
                <span>▢</span>
                Online · Microsoft Teams
              </div>
            </div>
            <div className="bk-aside-note">
              ✳<p>Speak, chat or simply listen. You belong here.</p>
            </div>
          </aside>

          <section className="bk-panel">
            <div className="bk-progress-label">
              <span>RSVP</span>
              <span>4 quick details</span>
            </div>
            <div className="bk-progress">
              <div style={{ width: "50%" }} />
            </div>

            <form className="bk-question" onSubmit={submit} noValidate>
              <span className="bk-eyebrow">SAVE YOUR SEAT</span>
              <h1 ref={headingRef} tabIndex={-1}>
                Tell us who’s
                <br />
                joining.
              </h1>
              <p className="bk-hint">
                We’ll send the Microsoft Teams link to your email before {EVENT_DATE}.
              </p>

              <div className="bk-box bk-rsvp-box">
                <label>
                  Full name
                  <input
                    required
                    maxLength={120}
                    autoComplete="name"
                    placeholder="As in your student records"
                    value={form.name}
                    onChange={(e) => update("name", e.target.value)}
                  />
                </label>
                <label>
                  Matric number
                  <input
                    required
                    maxLength={20}
                    autoComplete="off"
                    autoCapitalize="characters"
                    placeholder="e.g. MC261012345"
                    value={form.matric}
                    onChange={(e) => update("matric", e.target.value)}
                  />
                </label>
                <label>
                  Email address
                  <input
                    required
                    type="email"
                    maxLength={254}
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                  />
                </label>
                <label>
                  Phone number
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    maxLength={16}
                    autoComplete="tel"
                    placeholder="e.g. 012-345 6789"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                  />
                </label>
                <p>
                  SST uses these details only to send you the session link and reminders. Questions?
                  Email <a href="mailto:sst@unitar.my">sst@unitar.my</a>.
                </p>
              </div>

              {error && (
                <p role="alert" className="bk-error">
                  {error}
                </p>
              )}
              <div className="bk-nav">
                <button
                  type="button"
                  className="bk-back"
                  onClick={() => {
                    setView("landing");
                    setError("");
                  }}
                >
                  ← Back
                </button>
                <button type="submit" disabled={saving} className="bk-primary">
                  {saving ? "Saving…" : "Confirm my RSVP"} <span>→</span>
                </button>
              </div>
            </form>
          </section>
        </main>
      ) : (
        <main className="bk-welcome">
          <div className="bk-intro">
            <span className="bk-eyebrow">
              <i /> ONLINE SHARING SESSION · FREE
            </span>
            <h1>
              Bangkit Series:
              <br />
              <span>2026 Recap,</span>
              <br />
              <em>2027 Reset.</em>
            </h1>
            <p className="bk-lead">
              Six students. Six real stories.
              <br />
              One fresh start for 2027.
            </p>
            <p className="bk-intro-copy">
              Join fellow UNITAR students as they look back on their first year: the group work,
              the late shifts, the moments they found their voice. Then set a goal for 2027 and
              add it to the Vision Board, live.
            </p>
            <div className="bk-event-facts">
              <div>
                <span>DATE</span>
                {EVENT_DATE}
              </div>
              <div>
                <span>TIME</span>
                {EVENT_TIME}
              </div>
              <div>
                <span>WHERE</span>
                Microsoft Teams
              </div>
            </div>
            <button className="bk-primary" onClick={() => setView("rsvp")}>
              RSVP now <span>→</span>
            </button>
            <div className="bk-meta">
              <span>◷ Takes under a minute</span>
              <span>✧ Open to all UNITAR students</span>
            </div>
          </div>

          <div className="bk-visual" aria-hidden="true">
            <div className="bk-sun" />
            <div className="bk-orbit" />
            <div className="bk-orbit bk-orbit-two" />
            <div className="bk-year bk-old">
              2026<span>LOOK BACK</span>
            </div>
            <div className="bk-rise">
              <svg viewBox="0 0 120 120">
                <path d="M15 105L105 15M20 15h85v85" fill="none" stroke="currentColor" strokeWidth="12" />
              </svg>
            </div>
            <div className="bk-year bk-new">
              2027<span>MOVE FORWARD</span>
            </div>
            <div className="bk-note-card">
              <span className="bk-little-star">✳</span>
              <p>
                Mon, 21 Dec · 7.30 pm
                <br />
                <strong>See you on Teams.</strong>
              </p>
            </div>
            <span className="bk-visual-caption">REFLECT · CONNECT · BEGIN AGAIN</span>
          </div>

          <section className="bk-about">
            <div>
              <span className="bk-eyebrow">WHAT YOU’LL TAKE AWAY</span>
              <h2>
                Their stories.
                <br />
                Your next step.
              </h2>
            </div>
            <div className="bk-takeaways">
              {TAKEAWAYS.map((t) => (
                <div key={t.mark}>
                  <span>{t.mark}</span>
                  <h3>{t.title}</h3>
                  <p>{t.text}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="bk-about">
            <div>
              <span className="bk-eyebrow">PROGRAMME</span>
              <h2>
                One hour,
                <br />
                seven moments.
              </h2>
              <p>
                Students share in pairs, three minutes each. A Student Experience Officer and an SRC
                representative join the SST moderator to reflect on the stories.
              </p>
            </div>
            <ol className="bk-timeline">
              {PROGRAMME.map((p) => (
                <li key={p.time}>
                  <span className="bk-time">{p.time} pm</span>
                  <div>
                    <h3>{p.title}</h3>
                    <p>{p.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="bk-about bk-closing">
            <div>
              <span className="bk-eyebrow">YOUR SEAT IS WAITING</span>
              <h2>
                Speak, chat
                <br />
                or simply listen.
              </h2>
            </div>
            <div>
              <p>
                RSVP with your name, matric number, email and phone number. We’ll send the Teams link
                to your email before the session, and you can add your 2027 goal to the Vision Board
                straight away.
              </p>
              <button className="bk-primary" onClick={() => setView("rsvp")}>
                RSVP now <span>→</span>
              </button>
            </div>
          </section>
        </main>
      )}

      <footer className="bk-footer">
        <span>Made for your next chapter.</span>
        <a href="/vision2027">2027 Vision Board</a>
        <a href="mailto:sst@unitar.my">sst@unitar.my</a>
      </footer>
    </div>
  );
}
