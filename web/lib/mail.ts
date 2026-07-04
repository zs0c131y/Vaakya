import "server-only"

type SendMailInput = {
  to: string
  subject: string
  text: string
  html?: string
}

function mailgunConfig() {
  const apiKey = process.env.MAILGUN_API_KEY || ""
  const baseUrl = (process.env.MAILGUN_BASE_URL || "https://api.mailgun.net").replace(/\/+$/, "")
  const senderEmail = process.env.MAILGUN_SENDER_EMAIL || ""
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
    console.warn("Mailgun is not configured; skipping email send.", { to, subject })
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
      const body = await res.text().catch(() => "")
      console.error("Mailgun send error:", res.status, body)
      return { ok: false }
    }

    return { ok: true }
  } catch (error) {
    console.error("Mailgun request failed:", error instanceof Error ? error.message : error)
    return { ok: false }
  }
}
