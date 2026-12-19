import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PageHero from "@/components/PageHero";
import { createClient } from "@/lib/supabase/server";
import { formatLetterDate, getLetterHistory, LETTER_LIMIT_DAYS, LETTER_ORGS } from "@/lib/letters";

export const metadata: Metadata = {
  title: "My profile",
  robots: { index: false, follow: false },
};

const card: React.CSSProperties = {
  background: "white",
  border: "1px solid #D5E3F0",
  borderRadius: 12,
  padding: "20px 22px",
};

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=%2Fprofile");

  const [{ data: profile }, { history, nextAvailable }] = await Promise.all([
    supabase.from("profiles").select("first_name, city").eq("id", user.id).single(),
    getLetterHistory(supabase, user.id),
  ]);

  const firstName =
    profile?.first_name || (user.user_metadata?.first_name as string | undefined) || "there";
  const nameOf = (k: string) => LETTER_ORGS.find((o) => o.key === k)!;

  return (
    <>
      <PageHero current="My profile" kicker="Your account" title={`Hi, ${firstName}`}>
        <p>Your account details and the advocacy emails PVC Voices has sent for you.</p>
      </PageHero>

      <main>
        <div className="wrap" style={{ paddingTop: 52, paddingBottom: 76, display: "grid", gap: 40 }}>
          <section>
            <h2 className="section-h2">Your details</h2>
            <div className="rule" aria-hidden="true"></div>
            <div style={card}>
              <p style={{ margin: "0 0 6px" }}><strong>First name:</strong> {profile?.first_name || "—"}</p>
              <p style={{ margin: "0 0 6px" }}><strong>City:</strong> {profile?.city || "—"}</p>
              <p style={{ margin: 0 }}><strong>Email:</strong> {user.email}</p>
            </div>
          </section>

          <section>
            <h2 className="section-h2">Advocacy emails</h2>
            <div className="rule" aria-hidden="true"></div>
            <p className="lead">
              You can email each organization once every {LETTER_LIMIT_DAYS} days.
            </p>

            <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", marginBottom: 24 }}>
              {LETTER_ORGS.map((o) => (
                <div key={o.key} style={card}>
                  <div style={{ fontWeight: 800, color: "var(--navy)" }}>{o.name} ({o.short})</div>
                  <div style={{ marginTop: 6, color: nextAvailable[o.key] ? "#41546A" : "#2E7D4F", fontWeight: 700 }}>
                    {nextAvailable[o.key]
                      ? `Available again ${formatLetterDate(nextAvailable[o.key]!)}`
                      : "Available now"}
                  </div>
                </div>
              ))}
            </div>

            <h3 style={{ color: "var(--navy)", margin: "0 0 10px" }}>Emails sent for you</h3>
            {history.length === 0 ? (
              <div style={card}>
                <p style={{ margin: 0 }}>
                  You haven&apos;t sent an advocacy email yet.{" "}
                  <Link href="/contact#send-for-me" style={{ color: "var(--rose-deep)", fontWeight: 800 }}>
                    Send one now →
                  </Link>
                </p>
              </div>
            ) : (
              <div style={{ ...card, padding: 0 }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ textAlign: "left", background: "#EAF2F9" }}>
                      <th style={{ padding: "10px 16px" }}>Date</th>
                      <th style={{ padding: "10px 16px" }}>Sent to</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h) => (
                      <tr key={h.id} style={{ borderTop: "1px solid #D5E3F0" }}>
                        <td style={{ padding: "10px 16px", whiteSpace: "nowrap" }}>{formatLetterDate(h.createdAt)}</td>
                        <td style={{ padding: "10px 16px" }}>
                          {h.orgs.map((k) => `${nameOf(k).name} (${nameOf(k).short})`).join(", ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {history.length > 0 && LETTER_ORGS.some((o) => !nextAvailable[o.key]) && (
              <p style={{ marginTop: 16 }}>
                <Link href="/contact#send-for-me" style={{ color: "var(--rose-deep)", fontWeight: 800 }}>
                  Send another advocacy email →
                </Link>
              </p>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
