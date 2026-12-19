import type { createClient } from "@/lib/supabase/server";

export type OrgKey = "hrs" | "acc" | "aha";

export const LETTER_ORGS: { key: OrgKey; name: string; short: string }[] = [
  { key: "hrs", name: "Heart Rhythm Society", short: "HRS" },
  { key: "acc", name: "American College of Cardiology", short: "ACC" },
  { key: "aha", name: "American Heart Association", short: "AHA" },
];

/** A member can email each organization once in this many days. */
export const LETTER_LIMIT_DAYS = 30;

export type LetterHistoryItem = {
  id: string;
  createdAt: string;
  orgs: OrgKey[];
};

/** For each organization: when the member may next email it (ISO), or null if now. */
export type OrgAvailability = Record<OrgKey, string | null>;

/** The member's own letter requests, newest first, and when each org is next available. */
export async function getLetterHistory(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
): Promise<{ history: LetterHistoryItem[]; nextAvailable: OrgAvailability }> {
  const { data } = await supabase
    .from("letter_requests")
    .select("id, created_at, send_to_hrs, send_to_acc, send_to_aha")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  const history: LetterHistoryItem[] = (data ?? []).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    orgs: LETTER_ORGS.map((o) => o.key).filter((k) => row[`send_to_${k}`]),
  }));

  const nextAvailable: OrgAvailability = { hrs: null, acc: null, aha: null };
  const now = Date.now();
  for (const { key } of LETTER_ORGS) {
    const last = history.find((h) => h.orgs.includes(key));
    if (!last) continue;
    const next = new Date(last.createdAt).getTime() + LETTER_LIMIT_DAYS * 86_400_000;
    if (next > now) nextAvailable[key] = new Date(next).toISOString();
  }

  return { history, nextAvailable };
}

export function formatLetterDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/New_York",
  });
}
