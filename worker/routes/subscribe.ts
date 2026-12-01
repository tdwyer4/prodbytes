import { signVerifiedCookie } from "../lib/cookies";
import type { Env } from "../index";

// Attribution values come from the browser, so treat them as untrusted:
// strings only, trimmed, and capped in length. Used for analytics only.
const clean = (v: unknown): string =>
  typeof v === "string" ? v.trim().slice(0, 100) : "";

export async function handleSubscribe(request: Request, env: Env): Promise<Response> {
  let body: { email?: string; source?: string; campaign?: string; page?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid request body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const email = body.email?.trim().toLowerCase();

  if (!email || !email.includes("@") || email.length > 254) {
    return new Response(JSON.stringify({ error: "Please enter a valid email" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const insert = await env.DB.prepare("INSERT OR IGNORE INTO emails (email) VALUES (?)")
    .bind(email)
    .run();

  // Only a brand-new email gets attribution fields. Kit's create-subscriber
  // call can update an existing subscriber, so skipping repeat signups keeps
  // the original (first) source from being overwritten by "direct".
  const isNewSubscriber = (insert.meta?.changes ?? 0) > 0;

  const kitBody: Record<string, unknown> = { email_address: email, state: "active" };

  if (isNewSubscriber) {
    const fields: Record<string, string> = {
      source: clean(body.source) || "direct",
      campaign: clean(body.campaign),
      page: clean(body.page),
    };
    // Drop empty values rather than sending blanks to Kit.
    for (const key of Object.keys(fields)) {
      if (!fields[key]) delete fields[key];
    }
    kitBody.fields = fields;
  }

  try {
    const kitResponse = await fetch("https://api.kit.com/v4/subscribers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Kit-Api-Key": env.KIT_API_KEY,
      },
      body: JSON.stringify(kitBody),
    });
    if (!kitResponse.ok) {
      // Visible in `wrangler tail` / Worker logs if Kit rejects the request
      // (for example, a custom field name that doesn't exist yet).
      // console.error("Kit subscribe non-OK:", kitResponse.status, await kitResponse.text());
      console.log("Kit request:", JSON.stringify(kitBody), "isNew:", isNewSubscriber);
const kitText = await kitResponse.text();
console.log("Kit response:", kitResponse.status, kitText);
    }
  } catch (err) {
    console.error("Kit subscribe failed (non-fatal):", err);
  }

  const cookieValue = await signVerifiedCookie(env.COOKIE_SECRET);

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      // NOTE: no HttpOnly here (unlike the admin cookie) — the graphic
      // page's client-side script needs to read this via document.cookie
      // to decide whether to show the download button or the email form.
      "Set-Cookie": `verified=${cookieValue}; Path=/; Secure; SameSite=Lax; Max-Age=31536000`,
    },
  });
}