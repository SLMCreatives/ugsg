// UNITAR Vision Board 2027 — shared types, limits and server-side Supabase calls.
// Data lives in the "sms-temp" Supabase project: table public.vision2027_entries,
// storage bucket "vision2027". Only the anon key is used; RLS lets the public insert
// pending entries and read approved ones. Staff actions go through passcode-checked
// RPCs (vision2027_admin_list / vision2027_admin_set_status).

export const VISION_LIMITS = { name: 40, programme: 60, goal: 140, photoBytes: 3 * 1024 * 1024 };
export const VISION_ROLES = ["Student", "Staff"] as const;
export type VisionRole = (typeof VISION_ROLES)[number];
export type VisionStatus = "pending" | "approved" | "rejected";

export type VisionEntry = {
  id: string;
  created_at: string;
  name: string;
  role: VisionRole;
  programme: string | null;
  goal: string;
  status?: VisionStatus;
  photo_url: string;
};

type Row = Omit<VisionEntry, "photo_url"> & { photo_path: string };

/** Returns an error message, or "" when the text fields are fine. */
export function validateVisionFields(f: { name: string; goal: string; programme: string; role: string }) {
  if (!f.name.trim()) return "Please add your name.";
  if (f.name.trim().length > VISION_LIMITS.name) return `Keep your name under ${VISION_LIMITS.name} characters.`;
  if (f.goal.trim().length < 3) return "Please write your goal for 2027.";
  if (f.goal.trim().length > VISION_LIMITS.goal) return `Keep your goal under ${VISION_LIMITS.goal} characters.`;
  if (f.programme.trim().length > VISION_LIMITS.programme) return "Programme name is too long.";
  if (!VISION_ROLES.includes(f.role as VisionRole)) return "Please choose Student or Staff.";
  return "";
}

function config() {
  const url = process.env.VISION2027_SUPABASE_URL;
  const key = process.env.VISION2027_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("Vision Board not configured. Set VISION2027_SUPABASE_URL and VISION2027_SUPABASE_ANON_KEY.");
  }
  return { url: url.replace(/\/$/, ""), key };
}

function headers(extra: Record<string, string> = {}) {
  const { key } = config();
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra };
}

const photoUrl = (path: string) => `${config().url}/storage/v1/object/public/vision2027/${path}`;
const toEntry = ({ photo_path, ...r }: Row): VisionEntry => ({ ...r, photo_url: photoUrl(photo_path) });

async function fail(res: Response, what: string): Promise<never> {
  const body = await res.text().catch(() => "");
  const err = new Error(`${what} failed (${res.status}): ${body.slice(0, 300)}`);
  (err as Error & { status?: number }).status = res.status;
  throw err;
}

export async function uploadVisionPhoto(id: string, jpeg: ArrayBuffer) {
  const path = `entries/${id}.jpg`;
  const res = await fetch(`${config().url}/storage/v1/object/vision2027/${path}`, {
    method: "POST",
    headers: headers({ "Content-Type": "image/jpeg", "x-upsert": "false", "Cache-Control": "31536000" }),
    body: jpeg
  });
  if (!res.ok) await fail(res, "Photo upload");
  return path;
}

export async function insertVisionEntry(e: {
  id: string;
  name: string;
  role: VisionRole;
  programme: string | null;
  goal: string;
  photo_path: string;
}) {
  const res = await fetch(`${config().url}/rest/v1/vision2027_entries`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/json", Prefer: "return=minimal" }),
    body: JSON.stringify(e)
  });
  if (!res.ok) await fail(res, "Save entry");
}

export async function listApprovedVisions(): Promise<VisionEntry[]> {
  const q = "select=id,created_at,name,role,programme,goal,photo_path&status=eq.approved&order=created_at.desc&limit=2000";
  const res = await fetch(`${config().url}/rest/v1/vision2027_entries?${q}`, { headers: headers(), cache: "no-store" });
  if (!res.ok) await fail(res, "Load board");
  return ((await res.json()) as Row[]).map(toEntry);
}

async function rpc(fn: string, body: object) {
  const res = await fetch(`${config().url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
    cache: "no-store"
  });
  if (!res.ok) await fail(res, fn);
  return res;
}

export async function adminListVisions(passcode: string): Promise<VisionEntry[]> {
  const res = await rpc("vision2027_admin_list", { p_passcode: passcode });
  return ((await res.json()) as Row[]).map(toEntry);
}

export async function adminSetVisionStatus(passcode: string, id: string, status: VisionStatus) {
  await rpc("vision2027_admin_set_status", { p_passcode: passcode, p_id: id, p_status: status });
}
