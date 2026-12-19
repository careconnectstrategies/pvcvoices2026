"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export const COOKIE_CHOICE_KEY = "pvc-cookie-consent";
export const OPEN_COOKIE_SETTINGS = "pvc:open-cookie-settings";

export type CookieChoice = "accepted" | "declined";

/** The visitor's saved choice, or null if they haven't chosen yet. */
export function getCookieChoice(): CookieChoice | null {
  try {
    const v = localStorage.getItem(COOKIE_CHOICE_KEY);
    return v === "accepted" || v === "declined" ? v : null;
  } catch {
    return null;
  }
}

/**
 * Cookie notice with Accept / Decline. The site only uses cookies needed
 * to work (login), so "Decline" changes nothing today; any optional
 * cookies added later (e.g. analytics) must check getCookieChoice() first.
 */
export default function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!getCookieChoice()) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS, reopen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS, reopen);
  }, []);

  function choose(choice: CookieChoice) {
    try {
      localStorage.setItem(COOKIE_CHOICE_KEY, choice);
    } catch {
      /* storage blocked: just close for this visit */
    }
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="cookie-banner" role="dialog" aria-live="polite" aria-label="Cookie notice">
      <p>
        We use cookies to keep you logged in and make the site work. With
        your OK, we may also use cookies to understand how the site is used.
        We never use advertising cookies.{" "}
        <Link href="/privacy#cookies">View our Privacy Policy</Link>
      </p>
      <div className="cookie-actions">
        <button type="button" className="btn btn-soft btn-sm" onClick={() => choose("declined")}>
          Decline
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => choose("accepted")}>
          Accept
        </button>
      </div>
    </div>
  );
}

/** Footer link that reopens the cookie notice. */
export function CookieSettingsLink() {
  return (
    <button
      type="button"
      className="link-button"
      onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS))}
    >
      Cookie settings
    </button>
  );
}
