import type { ScreeningAnalysis } from "@/lib/screening"
import { enforceClinicalPilotRateLimit } from "@/lib/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type FollowUpMessage = { role: "user" | "assistant"; content: string }
type FollowUpSuggestion = { label: string; message: string }

const MAX_MESSAGES = 16
const MAX_CONTENT_CHARS = 1200

const SYSTEM_PROMPT = `You generate helpful next-question chips for Vaakya, a caregiver-facing developmental screening chat.

Return ONLY valid JSON:
{
  "suggestions": [
    { "label": "2-5 word button label", "message": "first-person caregiver message to send" }
  ]
}

Rules:
- Generate 2 to 4 suggestions based on the actual conversation and screening context.
- Do not use static generic suggestions.
- Each suggestion must move the current conversation forward with the most useful missing detail.
- Use the caregiver's current language. If they code-switch, mirror that naturally.
- The message should be written as something the caregiver can send, not as advice from Vaakya.
- Prioritize urgent safety or medical context when present.
- If age is already known, do not ask for age again.
- If a detail was already answered, do not suggest asking it again.
- Keep labels short and specific.
- Keep messages one sentence.
- Write suggestions as questions or observations the caregiver would send, not as statements about the child's condition.`

function cleanText(value: unknown, max = MAX_CONTENT_CHARS) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max)
}

function cleanMessages(value: unknown): FollowUpMessage[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((message) => message?.role === "user" || message?.role === "assistant")
    .map((message) => ({ role: message.role, content: cleanText(message.content) }))
    .filter((message) => message.content)
    .slice(-MAX_MESSAGES)
}

function safeJsonParse(text: string): { suggestions?: FollowUpSuggestion[] } {
  try {
    return JSON.parse(text)
  } catch {
    const start = text.indexOf("{")
    const end = text.lastIndexOf("}")
    if (start === -1 || end === -1 || end <= start) return {}
    try {
      return JSON.parse(text.slice(start, end + 1))
    } catch {
      return {}
    }
  }
}

function sanitizeSuggestions(value: unknown): FollowUpSuggestion[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  return value
    .map((item) => ({
      label: cleanText(item?.label, 36),
      message: cleanText(item?.message, 180),
    }))
    .filter((item) => item.label && item.message)
    .filter((item) => {
      const key = `${item.label}:${item.message}`.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, 4)
}

export async function POST(req: Request) {
  const limited = enforceClinicalPilotRateLimit(req, "followups", 12)
  if (limited) return limited
  try {
    const { messages: rawMessages = [], screening = null } = (await req.json()) as {
      messages?: unknown
      screening?: ScreeningAnalysis | null
    }
    const messages = cleanMessages(rawMessages)
    if (!messages.some((message) => message.role === "user")) {
      return Response.json({ suggestions: [] })
    }

    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) return Response.json({ suggestions: [] })

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: JSON.stringify({
              conversation: messages,
              screening_context: screening
                ? {
                    child: screening.extraction?.child,
                    red_flags: screening.extraction?.red_flags,
                    missing_information: screening.extraction?.missing_information,
                    domains: screening.extraction?.domains,
                    recommendation: screening.score?.recommendation,
                    recommendation_reason: screening.score?.recommendation_reason,
                  }
                : null,
            }),
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.4,
        max_tokens: 420,
      }),
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText)
      throw new Error(`Groq follow-up error ${response.status}: ${errText}`)
    }

    const data = await response.json()
    const parsed = safeJsonParse(data.choices?.[0]?.message?.content || "{}")
    return Response.json({ suggestions: sanitizeSuggestions(parsed.suggestions) })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "followup_generation_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ suggestions: [] })
  }
}
