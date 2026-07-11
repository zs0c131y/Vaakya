import "server-only"

type SendMailInput = {
  to: string
  subject: string
  text: string
  html?: string
}

function escapeHtml(value: string) {
  const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }
  return value.replace(/[&<>"']/g, (char) => entities[char])
}

function emailShell({ preheader, heading, bodyHtml }: { preheader: string; heading: string; bodyHtml: string }) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>${escapeHtml(heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1eee7;">
    <span style="display:none;font-size:1px;color:#f1eee7;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escapeHtml(preheader)}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1eee7;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;background-color:#fffdf8;border-radius:20px;border:1px solid rgba(17,24,39,0.08);">
            <tr>
              <td style="padding:28px 32px 0 32px;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="width:36px;height:36px;background-color:#08756f;border-radius:10px;text-align:center;vertical-align:middle;font-weight:700;color:#ffffff;font-size:16px;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">V</td>
                    <td style="padding-left:10px;font-size:18px;color:#111827;font-family:Georgia,'Times New Roman',serif;">Vaakya</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 32px 4px 32px;">
                <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:24px;line-height:1.25;color:#111827;">${escapeHtml(heading)}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 30px 32px;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.65;color:#344054;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 26px 32px;border-top:1px solid rgba(17,24,39,0.08);font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#667085;">
                This is an automated message from Vaakya administration. If you weren't expecting it, contact your system administrator.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

export function passwordResetEmail({ name, password }: { name: string; password: string }) {
  const text = `Hi ${name},\n\nAn administrator reset your Vaakya password. Your new temporary password is:\n\n${password}\n\nSign in and change it as soon as possible. If you didn't request this, contact your administrator immediately.`
  const html = emailShell({
    preheader: "Your Vaakya password has been reset.",
    heading: "Your password has been reset",
    bodyHtml: `
      <p style="margin:0 0 16px 0;">Hi ${escapeHtml(name)},</p>
      <p style="margin:0 0 16px 0;">An administrator reset your Vaakya account password. Use the temporary password below to sign in, then change it as soon as possible.</p>
      <p style="margin:0 0 20px 0;">
        <span style="display:inline-block;background-color:#f1eee7;border:1px solid rgba(17,24,39,0.14);border-radius:10px;padding:10px 16px;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;letter-spacing:0;color:#111827;">${escapeHtml(password)}</span>
      </p>
      <p style="margin:0;">If you didn't request this, contact your administrator immediately.</p>
    `,
  })
  return { text, html }
}

export function passwordResetLinkEmail({ name, resetUrl }: { name: string; resetUrl: string }) {
  const text = `Hi ${name},\n\nWe received a request to reset your Vaakya password. Set a new one here:\n\n${resetUrl}\n\nThis link expires in 60 minutes. If you didn't request this, you can ignore this message.`
  const html = emailShell({
    preheader: "Set a new password for your Vaakya account.",
    heading: "Reset your password",
    bodyHtml: `
      <p style="margin:0 0 16px 0;">Hi ${escapeHtml(name)},</p>
      <p style="margin:0 0 20px 0;">We received a request to reset your Vaakya password. Click below to set a new one. This link expires in 60 minutes.</p>
      <p style="margin:0 0 20px 0;">
        <a href="${escapeHtml(resetUrl)}" style="display:inline-block;background-color:#08756f;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;">Set new password</a>
      </p>
      <p style="margin:0;">If you didn't request this, you can safely ignore this message.</p>
    `,
  })
  return { text, html }
}

export function accountInviteEmail({
  name,
  email,
  password,
  role,
  loginUrl,
}: {
  name: string
  email: string
  password: string
  role: string
  loginUrl: string
}) {
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1)
  const text = `Hi ${name},\n\nYour Vaakya account is ready.\n\nSign in: ${loginUrl}\nEmail: ${email}\nTemporary password: ${password}\nRole: ${roleLabel}\n\nFor security, change your password after signing in.`
  const html = emailShell({
    preheader: "Your Vaakya reviewer account is ready.",
    heading: "Welcome to Vaakya",
    bodyHtml: `
      <p style="margin:0 0 16px 0;">Hi ${escapeHtml(name)},</p>
      <p style="margin:0 0 20px 0;">Your Vaakya reviewer account is ready. Use the credentials below to sign in and begin reviewing screening records assigned to your team.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px 0;background-color:#f7f4ee;border:1px solid rgba(17,24,39,0.1);border-radius:14px;">
        <tr>
          <td style="padding:16px 18px 6px 18px;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#667085;">Account</td>
        </tr>
        <tr>
          <td style="padding:0 18px 14px 18px;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.7;color:#111827;">
            <strong>Email</strong><br />
            <span style="color:#344054;">${escapeHtml(email)}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:0 18px 16px 18px;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.7;color:#111827;">
            <strong>Temporary password</strong><br />
            <span style="display:inline-block;margin-top:6px;background-color:#ffffff;border:1px solid rgba(17,24,39,0.14);border-radius:10px;padding:9px 13px;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;letter-spacing:0;color:#111827;">${escapeHtml(password)}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:0 18px 18px 18px;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.7;color:#667085;">
            Access level: <strong style="color:#344054;">${escapeHtml(roleLabel)}</strong>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 20px 0;">
        <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background-color:#08756f;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;">Sign in to Vaakya</a>
      </p>
      <p style="margin:0;color:#667085;">For security, change your password after signing in.</p>
    `,
  })
  return { text, html }
}

export function accountSetupEmail({ email, role, setupUrl }: { email: string; role: string; setupUrl: string }) {
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1)
  const text = `Welcome to Vaakya.\n\nFinish setting up your ${roleLabel} account here:\n\n${setupUrl}\n\nThis secure link expires in 60 minutes. If you weren't expecting this invitation, contact your system administrator.`
  const html = emailShell({
    preheader: "Finish setting up your Vaakya account.",
    heading: "Finish setting up your account",
    bodyHtml: `
      <p style="margin:0 0 16px 0;">You've been invited to Vaakya as a <strong>${escapeHtml(roleLabel)}</strong>.</p>
      <p style="margin:0 0 20px 0;">Use the secure link below to confirm your details and choose a password. This link expires in 60 minutes.</p>
      <p style="margin:0 0 20px 0;">
        <a href="${escapeHtml(setupUrl)}" style="display:inline-block;background-color:#08756f;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;">Set up your account</a>
      </p>
      <p style="margin:0;color:#667085;">This invitation was sent to ${escapeHtml(email)}. If you weren't expecting it, contact your system administrator.</p>
    `,
  })
  return { text, html }
}

function mailgunConfig() {
  const apiKey = process.env.MAILGUN_API_KEY || ""
  const baseUrl = (process.env.MAILGUN_BASE_URL || "https://api.mailgun.net").replace(/\/+$/, "")
  const senderEmail = process.env.FROM_EMAIL || ""
  const senderName = process.env.MAILGUN_SENDER_NAME || "Vaakya"
  const domain = senderEmail.split("@")[1] || ""
  return { apiKey, baseUrl, senderEmail, senderName, domain }
}

export function isMailConfigured() {
  const { apiKey, senderEmail, domain } = mailgunConfig()
  return Boolean(apiKey && senderEmail && domain)
}

export async function sendMail({ to, subject, text, html }: SendMailInput): Promise<{ ok: boolean; skipped?: boolean }> {
  const { apiKey, baseUrl, senderEmail, senderName, domain } = mailgunConfig()

  if (!apiKey || !senderEmail || !domain) {
    console.warn(JSON.stringify({ level: "warn", event: "mail_not_configured" }))
    return { ok: false, skipped: true }
  }

  const form = new URLSearchParams()
  form.set("from", `${senderName} <${senderEmail}>`)
  form.set("to", to)
  form.set("subject", subject)
  form.set("text", text)
  if (html) form.set("html", html)

  try {
    const res = await fetch(`${baseUrl}/v3/${domain}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`api:${apiKey}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
    })

    if (!res.ok) {
      console.error(JSON.stringify({ level: "error", event: "mail_send_failed", status: res.status }))
      return { ok: false }
    }

    return { ok: true }
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "mail_request_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return { ok: false }
  }
}
