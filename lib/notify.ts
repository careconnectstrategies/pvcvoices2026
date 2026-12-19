import { getSiteUrl } from "@/lib/site";

type StoryAlert = {
  id: string;
  title: string;
  body: string;
  burden: string | null;
  outcome: string | null;
  pvcType: string | null;
  displayName: string;
  displayCity: string | null;
};

type ReportAlert = {
  id: string;
  contentType: "story" | "reply";
  contentId: string;
  storyId: string;
  storyTitle: string;
  contentText: string;
  reporterLoggedIn: boolean;
};

type ReplyAlert = {
  id: string;
  storyId: string;
  storyTitle: string;
  authorName: string;
  body: string;
  isNested: boolean;
};

type ContactAlert = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

/** Replies to every site email go here unless an email says otherwise. */
const SUPPORT_EMAIL = "support@pvcvoices.org";

function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Sends one alert email to the site owner(s) via Resend's REST API.
 * Never throws: a failed alert must not break story or reply submission.
 * If the env vars aren't set, it quietly does nothing.
 *
 * Env vars (set in Vercel):
 *   RESEND_API_KEY      — from resend.com
 *   ALERT_EMAIL         — where alerts go (comma-separate for several).
 *                         The older name STORY_ALERT_EMAIL still works as a fallback.
 *   RESEND_FROM         — optional, e.g. "PVC Voices <alerts@mail.pvcvoices.org>"
 *                         (needs a domain verified in Resend; defaults to
 *                         Resend's test sender, which only delivers to the
 *                         email on your Resend account)
 */
async function sendOwnerEmail(email: {
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  /** Overrides ALERT_EMAIL for this one email (comma-separate for several). */
  to?: string;
}): Promise<boolean> {
  const to = email.to || process.env.ALERT_EMAIL || process.env.STORY_ALERT_EMAIL;
  if (!to) {
    console.warn("Alert skipped: ALERT_EMAIL not set.");
    return false;
  }
  return sendEmail({
    from: process.env.RESEND_FROM || "PVC Voices <onboarding@resend.dev>",
    to: to.split(",").map((s) => s.trim()).filter(Boolean),
    subject: email.subject,
    text: email.text,
    html: email.html,
    replyTo: email.replyTo,
  });
}

/** Sends one email through Resend. Never throws; returns whether Resend accepted it. */
async function sendEmail(email: {
  from: string;
  to: string[];
  cc?: string[];
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("Email skipped: RESEND_API_KEY not set.");
    return false;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: email.from,
        to: email.to,
        ...(email.cc?.length ? { cc: email.cc } : {}),
        subject: email.subject,
        text: email.text,
        html: email.html,
        reply_to: email.replyTo || SUPPORT_EMAIL,
      }),
    });
    if (!res.ok) {
      console.error("Email failed:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("Email error:", err);
    return false;
  }
}

/** Emails the site owner when a story is published. */
export async function sendStoryAlert(story: StoryAlert): Promise<void> {
  const url = `${getSiteUrl()}/patient-stories/${story.id}`;
  const byline = [story.displayName, story.displayCity].filter(Boolean).join(", ");

  const details = [
    ["Posted as", byline],
    ["PVC type", story.pvcType],
    ["Burden", story.burden],
    ["Outcome", story.outcome],
  ].filter(([, v]) => v) as [string, string][];

  const text = [
    `A new story was just published on PVC Voices.`,
    ``,
    `Title: ${story.title}`,
    ...details.map(([k, v]) => `${k}: ${v}`),
    ``,
    story.body,
    ``,
    `View it: ${url}`,
    `To remove it: log in as admin, open the story above, and click "Remove story (admin)".`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:620px;color:#22303F">
      <p style="color:#41546A">A new story was just <strong>published</strong> on PVC Voices.</p>
      <h2 style="margin:8px 0;color:#14355F">${esc(story.title)}</h2>
      <p style="color:#41546A;margin:0 0 12px">
        ${details.map(([k, v]) => `<strong>${esc(k)}:</strong> ${esc(v)}`).join("<br>")}
      </p>
      <div style="white-space:pre-wrap;background:#EAF2F9;border-radius:8px;padding:14px 16px">${esc(story.body)}</div>
      <p><a href="${esc(url)}" style="color:#CE4B59;font-weight:bold">View the story →</a></p>
      <p style="font-size:13px;color:#41546A">
        To remove it: log in as admin, open the story, and click
        <strong>Remove story (admin)</strong>.
      </p>
    </div>`;

  await sendOwnerEmail({
    subject: `New PVC Voices story: ${story.title}`,
    html,
    text,
  });
}

/** Emails the site owner when a reply is posted. */
export async function sendReplyAlert(reply: ReplyAlert): Promise<void> {
  const url = `${getSiteUrl()}/patient-stories/${reply.storyId}`;
  const kind = reply.isNested ? "reply to a reply" : "reply";

  const text = [
    `A new ${kind} was just posted on PVC Voices.`,
    ``,
    `Story: ${reply.storyTitle}`,
    `From: ${reply.authorName}`,
    ``,
    reply.body,
    ``,
    `View it: ${url}`,
    `To remove it: log in as admin, open the story above, and click "Remove (admin)" under the reply.`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:620px;color:#22303F">
      <p style="color:#41546A">A new <strong>${esc(kind)}</strong> was just posted on PVC Voices.</p>
      <p style="margin:0 0 4px"><strong>Story:</strong> ${esc(reply.storyTitle)}</p>
      <p style="margin:0 0 12px"><strong>From:</strong> ${esc(reply.authorName)}</p>
      <div style="white-space:pre-wrap;background:#EAF2F9;border-radius:8px;padding:14px 16px">${esc(reply.body)}</div>
      <p><a href="${esc(url)}" style="color:#CE4B59;font-weight:bold">View the story →</a></p>
      <p style="font-size:13px;color:#41546A">
        To remove it: log in as admin, open the story, and click
        <strong>Remove (admin)</strong> under the reply.
      </p>
    </div>`;

  await sendOwnerEmail({
    subject: `New PVC Voices reply on: ${reply.storyTitle}`,
    html,
    text,
  });
}

/** Emails the site owner when a visitor reports content as inappropriate. */
export async function sendReportAlert(r: ReportAlert): Promise<void> {
  const url = `${getSiteUrl()}/patient-stories/${r.storyId}`;
  const what = r.contentType === "story" ? "story" : "reply";
  const who = r.reporterLoggedIn ? "a logged-in member" : "a visitor who was not logged in";

  const text = [
    `A ${what} was reported as inappropriate by ${who}.`,
    ``,
    `Story: ${r.storyTitle}`,
    ``,
    `Reported ${what}:`,
    r.contentText,
    ``,
    `View it: ${url}`,
    `To remove it: log in as admin, open the story above, and click "${what === "story" ? "Remove story (admin)" : "Remove (admin)"}"${what === "reply" ? " under the reply" : ""}.`,
    `Report reference: ${r.id}`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:620px;color:#22303F">
      <p style="color:#41546A">A <strong>${esc(what)}</strong> was <strong>reported as inappropriate</strong> by ${esc(who)}.</p>
      <p style="margin:0 0 12px"><strong>Story:</strong> ${esc(r.storyTitle)}</p>
      <p style="margin:0 0 4px"><strong>Reported ${esc(what)}:</strong></p>
      <div style="white-space:pre-wrap;background:#FCEEDC;border-radius:8px;padding:14px 16px">${esc(r.contentText)}</div>
      <p><a href="${esc(url)}" style="color:#CE4B59;font-weight:bold">View it →</a></p>
      <p style="font-size:13px;color:#41546A">
        To remove it: log in as admin, open the story, and click
        <strong>${what === "story" ? "Remove story (admin)" : "Remove (admin)"}</strong>${what === "reply" ? " under the reply" : ""}.<br>
        Report reference: <code>${esc(r.id)}</code>.
      </p>
    </div>`;

  await sendOwnerEmail({
    subject: `Reported on PVC Voices: ${r.storyTitle}`,
    html,
    text,
  });
}

/** Emails the site owner when someone submits the contact form. */
export async function sendContactAlert(c: ContactAlert): Promise<void> {
  const subject = c.subject || "(none)";

  const text = [
    `New contact form message on PVC Voices.`,
    ``,
    `Name: ${c.name}`,
    `Email: ${c.email}`,
    `Subject: ${subject}`,
    ``,
    `Message:`,
    c.message,
    ``,
    `Reply directly to this email to respond to ${c.name}.`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:620px;color:#22303F">
      <p style="color:#41546A">New <strong>contact form</strong> message on PVC Voices.</p>
      <p style="margin:0 0 4px"><strong>Name:</strong> ${esc(c.name)}</p>
      <p style="margin:0 0 4px"><strong>Email:</strong> <a href="mailto:${esc(c.email)}" style="color:#3E7CB1">${esc(c.email)}</a></p>
      <p style="margin:0 0 12px"><strong>Subject:</strong> ${esc(subject)}</p>
      <p style="margin:0 0 4px"><strong>Message:</strong></p>
      <div style="white-space:pre-wrap;background:#EAF2F9;border-radius:8px;padding:14px 16px">${esc(c.message)}</div>
      <p style="font-size:13px;color:#41546A">Reply directly to this email to respond to ${esc(c.name)}.</p>
    </div>`;

  await sendOwnerEmail({
    subject: `PVC Voices contact: ${subject} — ${c.name}`,
    html,
    text,
    replyTo: c.email,
  });
}

export type LetterRequest = {
  fullName: string;
  email: string;
  city: string;
  note: string | null;
  hrs: boolean;
  acc: boolean;
  aha: boolean;
};

type OrgKey = "hrs" | "acc" | "aha";
type OrgResult = "sent" | "failed" | "opted-out";

const LETTER_SENDER = `"Raymond Dettinger, PVC Voices" <patient.advocacy@mail.pvcvoices.org>`;
const LETTER_SUBJECT = "Request for PVC Patient Advocacy Lead";
const ALERT_RECIPIENTS = ["raymond.dettinger@comcast.net", SUPPORT_EMAIL];

const ORGS: Record<OrgKey, { name: string; short: string; email: string }> = {
  hrs: { name: "Heart Rhythm Society", short: "HRS", email: "info@hrsonline.org" },
  acc: { name: "American College of Cardiology", short: "ACC", email: "membercare@my.acc.org" },
  aha: { name: "American Heart Association", short: "AHA", email: "inquiries@heart.org" },
};
const ORG_ORDER: OrgKey[] = ["hrs", "acc", "aha"];

/**
 * Organizations that asked not to receive these letters. Set in Vercel as
 * LETTER_OPT_OUT, comma-separated, e.g. "aha" or "aha,acc".
 */
function optedOut(key: OrgKey): boolean {
  return (process.env.LETTER_OPT_OUT || "")
    .toLowerCase()
    .split(",")
    .map((s) => s.trim())
    .includes(key);
}

function buildLetter(r: LetterRequest, key: OrgKey): string {
  const org = ORGS[key];
  return [
    `Dear Patient Advocacy Lead,`,
    ``,
    `I'm writing to the ${org.name} on behalf of ${r.fullName} of ${r.city}, who asked PVC Voices to send this email, gave us permission to do so, and is copied on it.`,
    ``,
    ...(r.note ? [`${r.fullName} added the following comments:`, r.note, ``] : []),
    `We are both asking that you consider how premature ventricular contractions (PVCs) are evaluated, discussed, and treated, and in particular that symptom burden carry as much weight as PVC count.`,
    ``,
    `Too often, a patient with a "low" PVC burden is told that nothing needs to be done. But low burden does not mean low suffering. Many people with relatively few PVCs live with palpitations, fatigue, chest discomfort, anxiety, and limits on work, exercise, and family life. How a patient feels should be part of the conversation about care, not an afterthought to a percentage on a monitor.`,
    ``,
    `We respectfully ask that you:`,
    `  1. Recognize symptom burden as a legitimate basis for evaluation and treatment, alongside PVC count.`,
    `  2. Reflect this in your clinical guidance, patient education, and professional training.`,
    `  3. Make sure patients are heard, and that effective treatment options, including ablation where appropriate, are discussed with them.`,
    ``,
    `If this message would be better handled by a colleague, such as the staff liaison to your clinical guidelines committee, we would be grateful if you would forward it to them.`,
    ``,
    `Thank you for your time and for your work on behalf of heart rhythm patients. We would welcome a response.`,
    ``,
    `Sincerely,`,
    `Raymond Dettinger`,
    `PVC Voices Advocate`,
    `${SUPPORT_EMAIL}  |  pvcvoices.org`,
  ].join("\n");
}

function buildDisclaimer(r: LetterRequest, key: OrgKey): string {
  const org = ORGS[key];
  return [
    `About this message: This is not a marketing or promotional email. It is a one-time message sent at the request of ${r.fullName}, a patient advocate who completed a form on pvcvoices.org and gave PVC Voices permission to email the ${org.name} on their behalf. They are copied on this message.`,
    ``,
    `PVC Voices is a patient advocacy community for people living with premature ventricular contractions. We do not sell products or services, and your address has not been added to any mailing list.`,
    ``,
    `Replies to this email go to ${SUPPORT_EMAIL}, which is monitored by a person. If your organization would prefer not to receive patient letters sent through PVC Voices, reply with "Please stop" and we will stop sending them to this address.`,
  ].join("\n");
}

async function sendLetterToOrg(r: LetterRequest, key: OrgKey): Promise<OrgResult> {
  if (optedOut(key)) return "opted-out";

  const letter = buildLetter(r, key);
  const disclaimer = buildDisclaimer(r, key);

  const text = [letter, ``, `----------`, disclaimer].join("\n");
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;color:#22303F;line-height:1.55">
      <div style="white-space:pre-wrap">${esc(letter)}</div>
      <hr style="border:none;border-top:1px solid #D5E3F0;margin:28px 0 14px">
      <div style="white-space:pre-wrap;font-size:12px;color:#6B7A8C">${esc(disclaimer)}</div>
    </div>`;

  const ok = await sendEmail({
    from: LETTER_SENDER,
    to: [ORGS[key].email],
    cc: [r.email],
    replyTo: SUPPORT_EMAIL,
    subject: LETTER_SUBJECT,
    text,
    html,
  });
  return ok ? "sent" : "failed";
}

const RESULT_LABEL: Record<OrgResult, string> = {
  sent: "Sent",
  failed: "FAILED — not delivered; please send it by hand",
  "opted-out": "Skipped — this organization asked not to receive these",
};

/**
 * Handles a letter request: emails each organization the person checked
 * (one email per organization, CC'ing the person), then tells Ray and
 * support@pvcvoices.org what was sent.
 */
export async function sendLetterRequestEmails(r: LetterRequest): Promise<void> {
  const chosen = ORG_ORDER.filter((k) => r[k]);
  const results = await Promise.all(chosen.map((k) => sendLetterToOrg(r, k)));

  const outcome = chosen.map(
    (k, i) => [`${ORGS[k].name} (${ORGS[k].email})`, RESULT_LABEL[results[i]]] as const
  );

  const details: [string, string][] = [
    ["Name", r.fullName],
    ["Email (CC'd)", r.email],
    ["City", r.city],
    ...(r.note ? ([["Their comments", r.note]] as [string, string][]) : []),
  ];

  const anyFailed = results.includes("failed");
  const intro = `PVC Voices just sent an advocacy email on behalf of someone who filled out the form on the website.`;
  const sample = chosen.length ? buildLetter(r, chosen[0]) : "";

  const text = [
    `Hi Ray and Paige,`,
    ``,
    intro,
    ``,
    `SENT TO:`,
    ...(outcome.length ? outcome.map(([o, s]) => `  ${o}: ${s}`) : [`  (no organization was selected, so nothing was sent)`]),
    ``,
    `WHO SENT IT:`,
    ...details.map(([k, v]) => `  ${k}: ${v}`),
    ``,
    `Replies from the organizations will come to ${SUPPORT_EMAIL}. To reach ${r.fullName}, email ${r.email}.`,
    ...(sample ? [``, `----- the letter as sent to ${ORGS[chosen[0]].short} -----`, sample] : []),
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;color:#22303F">
      <p>Hi Ray and Paige,</p>
      <p>${esc(intro)}</p>
      <p style="margin:16px 0 6px"><strong>Sent to:</strong></p>
      <div style="background:#EAF2F9;border-radius:8px;padding:12px 16px">
        ${
          outcome.length
            ? outcome
                .map(([o, s]) => `<p style="margin:0 0 6px">${esc(o)}: <strong style="color:${s === "Sent" ? "#2E7D4F" : "#CE4B59"}">${esc(s)}</strong></p>`)
                .join("")
            : `<p style="margin:0">(No organization was selected, so nothing was sent.)</p>`
        }
      </div>
      <p style="margin:16px 0 6px"><strong>Who sent it:</strong></p>
      <div style="background:#EAF2F9;border-radius:8px;padding:12px 16px">
        ${details.map(([k, v]) => `<p style="margin:0 0 6px;white-space:pre-wrap"><strong>${esc(k)}:</strong> ${esc(v)}</p>`).join("")}
      </div>
      <p style="font-size:13px;color:#41546A">Replies from the organizations will come to ${esc(SUPPORT_EMAIL)}. To reach ${esc(r.fullName)}, email <a href="mailto:${esc(r.email)}" style="color:#3E7CB1">${esc(r.email)}</a>.</p>
      ${
        sample
          ? `<p style="margin:20px 0 6px"><strong>The letter as sent to ${esc(ORGS[chosen[0]].short)}:</strong></p>
             <div style="white-space:pre-wrap;border:1px solid #D5E3F0;border-radius:8px;padding:14px 16px;font-size:14px;line-height:1.5">${esc(sample)}</div>`
          : ""
      }
    </div>`;

  await sendOwnerEmail({
    to: ALERT_RECIPIENTS.join(","),
    subject: `${anyFailed ? "ACTION NEEDED — " : ""}PVC Voices sent an advocacy email for ${r.fullName}`,
    html,
    text,
  });
}

/** Emails the site owner when someone signs up for the newsletter. */
export async function sendNewsletterAlert(email: string): Promise<void> {
  const text = [
    `New newsletter signup on PVC Voices.`,
    ``,
    `Email: ${email}`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:620px;color:#22303F">
      <p style="color:#41546A">New <strong>newsletter signup</strong> on PVC Voices.</p>
      <p style="margin:0"><strong>Email:</strong> <a href="mailto:${esc(email)}" style="color:#3E7CB1">${esc(email)}</a></p>
    </div>`;

  await sendOwnerEmail({ subject: `PVC Voices newsletter signup: ${email}`, html, text });
}
