import { EmailMessage } from "cloudflare:email";
import { signupTemplate, recoveryTemplate, emailChangeTemplate, magiclinkTemplate } from "./templates";

export interface Env {
  SEND_EMAIL: SendEmail;
  SUPABASE_HOOK_SECRET: string;
  FROM_ADDRESS: string;
  FROM_NAME: string;
  SUPABASE_URL: string;
  SITE_URL: string;
}

/* ── MIME builder (no deps) ───────────────────────────────────────────────── */
function buildMime(from: string, fromName: string, to: string, subject: string, html: string): string {
  const boundary = `gv_${Date.now()}_boundary`;
  return [
    `From: ${fromName} <${from}>`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    ``,
    `--${boundary}`,
    `Content-Type: text/html; charset=utf-8`,
    `Content-Transfer-Encoding: quoted-printable`,
    ``,
    html,
    ``,
    `--${boundary}--`,
  ].join("\r\n");
}

/* ── HMAC-SHA256 signature verification ───────────────────────────────────── */
async function verifySignature(body: string, sigHeader: string, secret: string): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    // Supabase sends "sha256=<hex>"
    const hex = sigHeader.startsWith("sha256=") ? sigHeader.slice(7) : sigHeader;
    const sigBytes = new Uint8Array(hex.match(/.{2}/g)!.map(b => parseInt(b, 16)));
    return crypto.subtle.verify("HMAC", key, sigBytes, encoder.encode(body));
  } catch {
    return false;
  }
}

/* ── Email subject map ────────────────────────────────────────────────────── */
const SUBJECTS: Record<string, string> = {
  signup:               "// GameVault LK — Confirm Your Email",
  recovery:             "// GameVault LK — Password Reset Request",
  email_change_current: "// GameVault LK — Confirm Email Change",
  email_change_new:     "// GameVault LK — Confirm New Email Address",
  magiclink:            "// GameVault LK — Your Sign-In Link",
};

/* ── Main handler ─────────────────────────────────────────────────────────── */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {

    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const rawBody = await request.text();

    // Verify Supabase hook signature
    const sig = request.headers.get("x-supabase-signature") ?? "";
    if (env.SUPABASE_HOOK_SECRET) {
      const valid = await verifySignature(rawBody, sig, env.SUPABASE_HOOK_SECRET);
      if (!valid) {
        return new Response(JSON.stringify({ error: "Invalid signature" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const user       = payload?.user;
    const emailData  = payload?.email_data;
    const to         = user?.email;
    const actionType = emailData?.email_action_type as string;

    if (!to || !actionType) {
      return new Response(JSON.stringify({ error: "Missing email or action type" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const otp        = emailData?.token ?? "";
    const tokenHash  = emailData?.token_hash ?? "";
    const siteUrl    = env.SITE_URL;
    const supaUrl    = env.SUPABASE_URL;

    // Use Supabase's own verify endpoint so token validation is handled server-side.
    // After verification Supabase redirects to our /auth/callback which calls exchangeCodeForSession.
    const callbackUrl = `${siteUrl}/auth/callback`;
    const resetUrl    = `${siteUrl}/auth/reset-password`;

    const confirmUrl = `${supaUrl}/auth/v1/verify?token_hash=${encodeURIComponent(tokenHash)}&type=${actionType}&redirect_to=${encodeURIComponent(callbackUrl)}`;
    const passwordResetUrl = `${supaUrl}/auth/v1/verify?token_hash=${encodeURIComponent(tokenHash)}&type=recovery&redirect_to=${encodeURIComponent(resetUrl)}`;

    // Pick template
    let html: string;
    switch (actionType) {
      case "signup":
        html = signupTemplate(to, otp, confirmUrl);
        break;
      case "recovery":
        html = recoveryTemplate(to, otp, passwordResetUrl);
        break;
      case "email_change_current":
      case "email_change_new":
        html = emailChangeTemplate(to, otp);
        break;
      case "magiclink":
        html = magiclinkTemplate(to, confirmUrl);
        break;
      default:
        html = signupTemplate(to, otp, confirmUrl);
    }

    const subject  = SUBJECTS[actionType] ?? "// GameVault LK — Notification";
    const mime     = buildMime(env.FROM_ADDRESS, env.FROM_NAME, to, subject, html);
    const message  = new EmailMessage(env.FROM_ADDRESS, to, mime);

    try {
      await env.SEND_EMAIL.send(message);
      return new Response("{}", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (err: any) {
      console.error("[Email Worker] Send failed:", err?.message ?? err);
      return new Response(JSON.stringify({ error: "Failed to send email" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
