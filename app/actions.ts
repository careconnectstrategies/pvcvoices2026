"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatLetterDate, getLetterHistory, LETTER_LIMIT_DAYS, LETTER_ORGS } from "@/lib/letters";
import { sendContactAlert, sendLetterRequestEmails, sendNewsletterAlert, sendReplyAlert, sendReportAlert, sendStoryAlert } from "@/lib/notify";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function submitStory(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be logged in to post a story." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, city")
    .eq("id", user.id)
    .single();

  const showName = formData.get("show_name") === "on";
  const showCity = formData.get("show_city") === "on";
  const firstName = profile?.first_name || "Friend";
  const city = profile?.city || "your city";

  const display_name = showName ? firstName : "Anonymous";
  const display_city = showCity ? city : null;

  const title = String(formData.get("title") || "").trim();
  const body = String(formData.get("body") || "").trim();
  if (!title || !body) return { ok: false, error: "Please fill in a title and your story." };

  const burden = String(formData.get("burden") || "").trim() || null;
  const outcome = String(formData.get("outcome") || "").trim() || null;
  const pvc_type = String(formData.get("pvc_type") || "").trim() || null;

  // Stories publish immediately; the site owner gets an email alert and can
  // remove any story afterward in the Supabase Table Editor.
  const { data: inserted, error } = await supabase
    .from("stories")
    .insert({
      author_id: user.id,
      title,
      body,
      burden,
      outcome,
      pvc_type,
      display_name,
      display_city,
      status: "published",
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? "Could not save your story." };
  }

  after(() =>
    sendStoryAlert({
      id: inserted.id,
      title,
      body,
      burden,
      outcome,
      pvcType: pvc_type,
      displayName: display_name,
      displayCity: display_city,
    })
  );

  revalidatePath("/patient-stories");
  return { ok: true };
}

export async function submitReply(
  storyId: string,
  body: string,
  parentId: string | null
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be logged in to reply." };

  const trimmed = body.trim();
  if (!trimmed) return { ok: false, error: "Reply can't be empty." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name")
    .eq("id", user.id)
    .single();

  const authorName = profile?.first_name || "Friend";
  const { data: inserted, error } = await supabase
    .from("story_replies")
    .insert({
      story_id: storyId,
      parent_id: parentId,
      author_id: user.id,
      author_name: authorName,
      body: trimmed,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? "Could not save your reply." };
  }

  // Look up the story title for the owner's alert email (non-blocking).
  const { data: story } = await supabase
    .from("stories")
    .select("title")
    .eq("id", storyId)
    .single();

  after(() =>
    sendReplyAlert({
      id: inserted.id,
      storyId,
      storyTitle: story?.title ?? "(untitled story)",
      authorName,
      body: trimmed,
      isNested: parentId !== null,
    })
  );

  revalidatePath(`/patient-stories/${storyId}`);
  return { ok: true };
}

export async function subscribeNewsletter(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const email = String(formData.get("email") || "").trim();
  if (!email) return { ok: false, error: "Please enter an email address." };

  const { error } = await supabase.from("contact_messages").insert({
    name: "Newsletter subscriber",
    email,
    subject: "Newsletter signup",
    message: "Subscribed via the homepage newsletter form.",
  });

  if (error) return { ok: false, error: error.message };

  after(() => sendNewsletterAlert(email));
  return { ok: true };
}

export async function submitContactMessage(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const subject = String(formData.get("subject") || "").trim();
  const message = String(formData.get("message") || "").trim();

  if (!name || !email || !message) {
    return { ok: false, error: "Please fill in your name, email, and message." };
  }

  const { error } = await supabase
    .from("contact_messages")
    .insert({ name, email, subject, message });

  if (error) return { ok: false, error: error.message };

  after(() => sendContactAlert({ name, email, subject, message }));
  return { ok: true };
}

export async function submitLetterRequest(formData: FormData): Promise<ActionResult> {
  // Spam trap: a hidden field people never see. Bots that fill it get a
  // normal-looking success and nothing is sent.
  if (String(formData.get("website") || "").trim()) return { ok: true };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return { ok: false, error: "Please log in to send an advocacy email." };
  }

  const full_name = String(formData.get("full_name") || "").trim().slice(0, 120);
  const city = String(formData.get("city") || "").trim().slice(0, 120);
  // The CC goes to the member's own account email, never a typed-in address.
  const email = user.email;

  if (!full_name || !city) {
    return { ok: false, error: "Please fill in your name and city." };
  }

  const note = String(formData.get("note") || "").trim().slice(0, 2000) || null;
  const picked = {
    hrs: formData.get("send_to_hrs") === "on",
    acc: formData.get("send_to_acc") === "on",
    aha: formData.get("send_to_aha") === "on",
  };
  if (!picked.hrs && !picked.acc && !picked.aha) {
    return { ok: false, error: "Please choose at least one organization." };
  }

  const { nextAvailable } = await getLetterHistory(supabase, user.id);
  const blocked = LETTER_ORGS.filter((o) => picked[o.key] && nextAvailable[o.key]);
  if (blocked.length) {
    return {
      ok: false,
      error: `You can email each organization once every ${LETTER_LIMIT_DAYS} days. ${blocked
        .map((o) => `${o.short}: available again ${formatLetterDate(nextAvailable[o.key]!)}`)
        .join("; ")}.`,
    };
  }

  const { error } = await supabase.from("letter_requests").insert({
    user_id: user.id,
    full_name,
    email,
    city,
    note,
    send_to_hrs: picked.hrs,
    send_to_acc: picked.acc,
    send_to_aha: picked.aha,
  });

  if (error) {
    if (error.message.includes("LETTER_LIMIT_ORG")) {
      return { ok: false, error: `You can email each organization once every ${LETTER_LIMIT_DAYS} days.` };
    }
    if (error.message.includes("LETTER_LIMIT_SITE")) {
      return { ok: false, error: "We're getting a lot of requests right now. Please try again in an hour." };
    }
    return { ok: false, error: error.message };
  }

  after(() => sendLetterRequestEmails({ fullName: full_name, email, city, note, ...picked }));
  revalidatePath("/profile");
  revalidatePath("/contact");
  return { ok: true };
}

async function isAdminUser(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
): Promise<boolean> {
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).single();
  return data?.role === "admin";
}

export async function deleteStory(storyId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be logged in." };

  const admin = await isAdminUser(supabase, user.id);
  let del = supabase.from("stories").delete().eq("id", storyId);
  if (!admin) del = del.eq("author_id", user.id);
  const { data, error } = await del.select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "That story couldn't be found, or it isn't yours to delete." };
  }

  revalidatePath("/patient-stories");
  return { ok: true };
}

export async function deleteReply(storyId: string, replyId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You must be logged in." };

  const admin = await isAdminUser(supabase, user.id);
  let del = supabase.from("story_replies").delete().eq("id", replyId);
  if (!admin) del = del.eq("author_id", user.id);
  const { data, error } = await del.select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "That reply couldn't be found, or it isn't yours to delete." };
  }

  revalidatePath(`/patient-stories/${storyId}`);
  return { ok: true };
}

/**
 * "Report inappropriate content" — open to everyone (no login needed).
 * Logs the report and emails the site owner. No free-text from the reporter.
 */
export async function reportContent(
  contentType: "story" | "reply",
  contentId: string
): Promise<ActionResult> {
  if (contentType !== "story" && contentType !== "reply") {
    return { ok: false, error: "Unknown content type." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let storyId = contentId;
  let contentText = "";

  if (contentType === "story") {
    const { data: story } = await supabase
      .from("stories")
      .select("body")
      .eq("id", contentId)
      .single();
    if (!story) return { ok: false, error: "That story could not be found." };
    contentText = story.body;
  } else {
    const { data: reply } = await supabase
      .from("story_replies")
      .select("story_id, body")
      .eq("id", contentId)
      .single();
    if (!reply) return { ok: false, error: "That reply could not be found." };
    storyId = reply.story_id;
    contentText = reply.body;
  }

  const { data: parent } = await supabase
    .from("stories")
    .select("title")
    .eq("id", storyId)
    .single();

  const reportId = crypto.randomUUID();
  const { error } = await supabase.from("content_reports").insert({
    id: reportId,
    content_type: contentType,
    content_id: contentId,
    story_id: storyId,
    reporter_id: user?.id ?? null,
  });
  if (error) return { ok: false, error: error.message };

  after(() =>
    sendReportAlert({
      id: reportId,
      contentType,
      contentId,
      storyId,
      storyTitle: parent?.title ?? "(untitled story)",
      contentText,
      reporterLoggedIn: !!user,
    })
  );

  return { ok: true };
}
