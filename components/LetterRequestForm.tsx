"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitLetterRequest, type ActionResult } from "@/app/actions";
import { LETTER_LIMIT_DAYS, LETTER_ORGS, formatLetterDate, type OrgAvailability } from "@/lib/letters";

const initialState: ActionResult | { ok: null } = { ok: null };

type Props = {
  email: string;
  defaultName: string;
  defaultCity: string;
  nextAvailable: OrgAvailability;
};

export default function LetterRequestForm({ email, defaultName, defaultCity, nextAvailable }: Props) {
  const [state, formAction, pending] = useActionState(
    async (_prev: typeof initialState, formData: FormData) => submitLetterRequest(formData),
    initialState
  );

  if (state.ok) {
    return (
      <div className="form-card accent">
        <div className="success-banner" style={{ marginBottom: 0 }}>
          Done! Your advocacy email is on its way, and you&apos;re copied on it
          at {email}. You can see it any time on{" "}
          <Link href="/profile" style={{ fontWeight: 800 }}>your profile</Link>.
        </div>
      </div>
    );
  }

  const anyAvailable = LETTER_ORGS.some((o) => !nextAvailable[o.key]);

  return (
    <form className="form-card accent" action={formAction}>
      {/* Spam trap: hidden from people, filled in by bots. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="l-name">Full name</label>
          <input type="text" id="l-name" name="full_name" required maxLength={120} autoComplete="name" defaultValue={defaultName} placeholder="As you want it to appear in the letter" />
        </div>
        <div className="field">
          <label htmlFor="l-email">Email</label>
          <input type="email" id="l-email" value={email} readOnly disabled />
        </div>
        <div className="field full">
          <label htmlFor="l-city">City &amp; state</label>
          <input type="text" id="l-city" name="city" required maxLength={120} autoComplete="address-level2" defaultValue={defaultCity} placeholder="Portland, OR" />
        </div>
      </div>

      <div className="privacy-note">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3E7CB1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <span>
          Your name and city appear in the letter, and we CC the email
          address on your account. We will never use your contact
          information for marketing purposes.
        </span>
      </div>

      <label style={{ fontWeight: 800, fontSize: ".87rem", color: "var(--navy)", display: "block", marginBottom: 8 }}>
        Send my letter to:
      </label>
      <div className="recipient-row">
        {LETTER_ORGS.map((o) => {
          const next = nextAvailable[o.key];
          return (
            <label key={o.key} style={next ? { opacity: 0.6 } : undefined}>
              <input type="checkbox" name={`send_to_${o.key}`} defaultChecked={!next} disabled={!!next} />{" "}
              {o.name} ({o.short})
              {next && <span style={{ display: "block", fontSize: ".8rem" }}>Sent recently. Available again {formatLetterDate(next)}</span>}
            </label>
          );
        })}
      </div>

      <div className="field full">
        <label htmlFor="l-note">Anything you&apos;d like to add? <span className="opt">(optional)</span></label>
        <textarea id="l-note" name="note" maxLength={2000} placeholder="A personal line or detail you'd like included, if any."></textarea>
      </div>

      <label className="agree-row">
        <input type="checkbox" required />
        <span>
          I confirm I am giving you permission to send an email on my
          behalf to the organizations selected.
        </span>
      </label>

      <button className="btn btn-amber" type="submit" disabled={pending || !anyAvailable}>
        {pending ? "Sending…" : "Send this email for me"}
      </button>
      <p className="form-note">
        {anyAvailable
          ? `Your email is sent right away, and you're CC'd on it. You can email each organization once every ${LETTER_LIMIT_DAYS} days.`
          : `You've emailed all three organizations in the last ${LETTER_LIMIT_DAYS} days. Thank you! Check your profile to see when you can send again.`}{" "}
        Want to see exactly what you&apos;re sending first? Read the full
        letter template on the{" "}
        <Link href="/advocacy/take-action" style={{ color: "var(--sky)", fontWeight: 700 }}>
          Take Action
        </Link>{" "}
        page.
      </p>
      {state.ok === false && <p className="error-banner" style={{ marginTop: 16 }}>{state.error}</p>}
    </form>
  );
}
