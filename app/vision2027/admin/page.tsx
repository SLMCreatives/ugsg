"use client";

import { useCallback, useEffect, useState } from "react";
import type { VisionEntry, VisionStatus } from "@/lib/vision2027";

const KEY = "vision2027-admin";
const TABS: { id: VisionStatus; label: string }[] = [
  { id: "pending", label: "Waiting" },
  { id: "approved", label: "On the board" },
  { id: "rejected", label: "Hidden" }
];

/** Staff moderation. Nothing reaches /vision2027/board until it's approved here. */
export default function VisionAdminPage() {
  const [passcode, setPasscode] = useState("");
  const [authed, setAuthed] = useState(false);
  const [entries, setEntries] = useState<VisionEntry[]>([]);
  const [tab, setTab] = useState<VisionStatus>("pending");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const call = useCallback(async (code: string, body: object = {}) => {
    const res = await fetch("/api/vision2027/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode: code, ...body })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong."), { status: res.status });
    return data;
  }, []);

  const load = useCallback(
    async (code: string) => {
      try {
        const data = await call(code);
        setEntries(data.entries);
        setAuthed(true);
        setError("");
        try {
          sessionStorage.setItem(KEY, code);
        } catch {}
      } catch (e) {
        if ((e as { status?: number }).status === 401) {
          setAuthed(false);
          try {
            sessionStorage.removeItem(KEY);
          } catch {}
        }
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    },
    [call]
  );

  useEffect(() => {
    let saved = "";
    try {
      saved = sessionStorage.getItem(KEY) || "";
    } catch {}
    if (saved) {
      setPasscode(saved);
      load(saved);
    }
  }, [load]);

  // Keep the queue fresh while someone is moderating during the event.
  useEffect(() => {
    if (!authed) return;
    const t = setInterval(() => load(passcode), 20000);
    return () => clearInterval(t);
  }, [authed, passcode, load]);

  async function setStatus(id: string, status: VisionStatus) {
    setBusy(id);
    try {
      await call(passcode, { action: "set", id, status });
      setEntries((list) => list.map((e) => (e.id === id ? { ...e, status } : e)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t update that entry.");
    } finally {
      setBusy(null);
    }
  }

  if (!authed) {
    return (
      <div className="vba">
        <form
          className="vba-login"
          onSubmit={(e) => {
            e.preventDefault();
            load(passcode);
          }}
        >
          <h1>Vision Board 2027 · Staff</h1>
          <p>Enter the SST staff passcode to review entries before they appear on the big screen.</p>
          <input
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            autoComplete="off"
            aria-label="Staff passcode"
          />
          {error && <p className="vba-error">{error}</p>}
          <button className="vba-btn" type="submit" disabled={!passcode.trim()}>
            Open moderation
          </button>
        </form>
      </div>
    );
  }

  const shown = entries.filter((e) => e.status === tab);
  const count = (s: VisionStatus) => entries.filter((e) => e.status === s).length;

  return (
    <div className="vba">
      <div className="vba-head">
        <div>
          <h1>Vision Board 2027 · Moderation</h1>
          <p>Approve entries to show them on the big screen. The list refreshes every 20 seconds.</p>
        </div>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <a href="/vision2027/board" target="_blank" rel="noreferrer">
            Open big screen ↗
          </a>
          <button type="button" className="vba-btn ghost" onClick={() => load(passcode)}>
            Refresh
          </button>
        </div>
      </div>

      <div className="vba-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? "on" : ""}
            onClick={() => setTab(t.id)}
          >
            {t.label} ({count(t.id)})
          </button>
        ))}
      </div>

      {error && <p className="vba-error">{error}</p>}

      {shown.length === 0 ? (
        <p className="vba-empty">Nothing here right now.</p>
      ) : (
        <div className="vba-grid">
          {shown.map((e) => (
            <article key={e.id} className="vba-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.photo_url} alt={`Photo from ${e.name}`} loading="lazy" />
              <div className="vba-card-body">
                <p>“{e.goal}”</p>
                <small>
                  <b>{e.name}</b> · {[e.role, e.programme].filter(Boolean).join(" · ")}
                  <br />
                  {new Date(e.created_at).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" })}
                </small>
                <div className="vba-card-actions">
                  {e.status !== "approved" && (
                    <button className="vba-btn" disabled={busy === e.id} onClick={() => setStatus(e.id, "approved")}>
                      Approve
                    </button>
                  )}
                  {e.status !== "rejected" && (
                    <button className="vba-btn danger" disabled={busy === e.id} onClick={() => setStatus(e.id, "rejected")}>
                      Hide
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
