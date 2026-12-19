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
  /** Overrides ALERT_EMAIL for this one email. */
  to?: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = email.to || process.env.ALERT_EMAIL || process.env.STORY_ALERT_EMAIL;
  if (!apiKey || !to) {
    console.warn("Alert skipped: RESEND_API_KEY or ALERT_EMAIL not set.");
    return;
  }
  const from = process.env.RESEND_FROM || "PVC Voices <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: to.split(",").map((s) => s.trim()).filter(Boolean),
        subject: email.subject,
        text: email.text,
        html: email.html,
        ...(email.replyTo ? { reply_to: email.replyTo } : {}),
      }),
    });
    if (!res.ok) {
      console.error("Alert failed:", res.status, await res.text());
    }
  } catch (err) {
    console.error("Alert error:", err);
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

type LetterRequestAlert = {
  fullName: string;
  email: string;
  city: string;
  note: string | null;
  hrs: boolean;
  acc: boolean;
  aha: boolean;
};

const LETTER_FROM = "support@pvcvoices.org";

const LETTER_RECIPIENTS = {
  aha: { label: "American Heart Association (AHA)", email: "inquiries@heart.org" },
  hrs: { label: "Heart Rhythm Society (HRS)", email: "info@hrsonline.org" },
  acc: { label: "American College of Cardiology (ACC)", email: "membercare@my.acc.org" },
} as const;

/**
 * Emails the site owner a ready-to-send letter for a letter request:
 * recipient addresses and the requester's email (for CC) at the top,
 * then the subject and letter body filled in from the form.
 */
export async function sendLetterRequestAlert(r: LetterRequestAlert): Promise<void> {
  const chosen = (["hrs", "acc", "aha"] as const)
    .filter((k) => r[k])
    .map((k) => LETTER_RECIPIENTS[k]);

  const toLine = chosen.map((c) => c.email).join(", ") || "(no organization selected)";
  const orgList = chosen.map((c) => c.label).join("; ") || "(none selected)";
  const subject = "PVC-related Consumer Request";

  const letter = [
    `Dear Colleagues,`,
    ``,
    `I'm sending this email on behalf of:`,
    r.fullName,
    `who has given PVC Voices permission to send it, and who is copied on this email at ${r.email}.`,
    ``,
    ...(r.note ? [`They have added the following comments:`, r.note, ``] : []),
    `We are both asking that you consider how premature ventricular contractions (PVCs) are evaluated, discussed, and treated, and in particular that symptom burden carry as much weight as PVC count.`,
    ``,
    `Too often, a patient with a "low" PVC burden is told that nothing needs to be done. But low burden does not mean low suffering. Many people with relatively few PVCs live with palpitations, fatigue, chest discomfort, anxiety, and limits on work, exercise, and family life. How a patient feels should be part of the conversation about care, not an afterthought to a percentage on a monitor.`,
    ``,
    `We respectfully ask that you:`,
    `  1. Recognize symptom burden as a legitimate basis for evaluation and treatment, alongside PVC count.`,
    `  2. Reflect this in your clinical guidance, patient education, and professional training.`,
    `  3. Make sure patients are heard, and that effective treatment options, including ablation where appropriate, are discussed with them.`,
    ``,
    `Thank you for your time and for your work on behalf of heart rhythm patients. We would welcome a response.`,
    ``,
    `Signed,`,
    `Raymond Dettinger`,
    `PVC Voices Advocate`,
    `Email: ${LETTER_FROM}`,
  ].join("\n");

  const text = [
    `NEW LETTER REQUEST — ready to send`,
    ``,
    `FROM: ${LETTER_FROM}`,
    `TO: ${toLine}`,
    `CC: ${r.email}`,
    `Organizations selected: ${orgList}`,
    ``,
    `SUBJECT: ${subject}`,
    ``,
    `----- copy from here -----`,
    letter,
    `----- end of letter -----`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;color:#22303F">
      <p style="color:#41546A;margin:0 0 12px">New <strong>letter request</strong> — ready to send.</p>
      <div style="background:#EAF2F9;border-radius:8px;padding:14px 16px;margin-bottom:16px">
        <p style="margin:0 0 6px"><strong>FROM:</strong> ${esc(LETTER_FROM)}</p>
        <p style="margin:0 0 6px"><strong>TO:</strong> ${esc(toLine)}</p>
        <p style="margin:0 0 6px"><strong>CC:</strong> ${esc(r.email)}</p>
        <p style="margin:0"><strong>Organizations selected:</strong> ${esc(orgList)}</p>
      </div>
      <p style="margin:0 0 4px"><strong>SUBJECT:</strong> ${esc(subject)}</p>
      <div style="white-space:pre-wrap;border:1px solid #D5E3F0;border-radius:8px;padding:16px 18px;line-height:1.55">${esc(letter)}</div>
      <p style="font-size:13px;color:#41546A">Copy the letter into a new email, add the CC address above, and send.</p>
    </div>`;

  await sendOwnerEmail({
    subject: `Letter request: ${r.fullName} (${r.city})`,
    html,
    text,
  });
}

const RAY_EMAIL = "raymond.dettinger@comcast.net";

/**
 * Lets Ray know a letter request came in, so he can check that Paige
 * forwards it from support@pvcvoices.org. Sent alongside, not instead of,
 * the ready-to-send letter that goes to ALERT_EMAIL.
 */
export async function sendLetterRequestRayAlert(r: LetterRequestAlert): Promise<void> {
  const orgList =
    (["hrs", "acc", "aha"] as const)
      .filter((k) => r[k])
      .map((k) => LETTER_RECIPIENTS[k].label)
      .join("; ") || "(none selected)";

  const details: [string, string][] = [
    ["Name", r.fullName],
    ["Email", r.email],
    ["City", r.city],
    ["Send to", orgList],
    ...(r.note ? ([["Their comments", r.note]] as [string, string][]) : []),
  ];

  const intro =
    "someone just submitted the form on the PVC Voices website requesting to send an advocacy email. " +
    `Check with her to make sure she forwards it using the email address ${LETTER_FROM}.`;

  const text = [
    `Hi Ray, ${intro} Here's who sent it:`,
    ``,
    ...details.map(([k, v]) => `${k}: ${v}`),
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:620px;color:#22303F">
      <p>Hi Ray, ${esc(intro)} Here's who sent it:</p>
      <div style="background:#EAF2F9;border-radius:8px;padding:14px 16px">
        ${details
          .map(([k, v]) => `<p style="margin:0 0 6px;white-space:pre-wrap"><strong>${esc(k)}:</strong> ${esc(v)}</p>`)
          .join("")}
      </div>
    </div>`;

  await sendOwnerEmail({
    to: RAY_EMAIL,
    subject: "Paige just received a PVC email request",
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
