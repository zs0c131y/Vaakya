import type { ScreeningAnalysis } from "@/lib/screening"
import { GROQ_CHAT_COMPLETIONS_URL, GROQ_CHAT_OPTIONS, groqErrorFromResponse } from "@/lib/groq"
import { logServerError } from "@/lib/logging"
import { normalizeReplyBlanks } from "@/lib/reply-template"
import { enforceClinicalPilotRateLimit } from "@/lib/rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type FollowUpMessage = { role: "user" | "assistant"; content: string }
type FollowUpSuggestion = { label: string; message: string }

const MAX_MESSAGES = 16
const MAX_CONTENT_CHARS = 1200

const SYSTEM_PROMPT = `You write tap-to-reply chips for Vaakya, a caregiver-facing developmental screening chat. Vaakya asks the caregiver questions; each chip is a reply the CAREGIVER would send back.

Return ONLY valid JSON:
{
  "suggestions": [
    { "label": "1-4 word chip text", "message": "the caregiver's reply" }
  ]
}

Rules:
- Generate 2 to 4 suggestions.
- Every suggestion must ANSWER the question in Vaakya's latest message. Never write a question for the caregiver to ask, and never repeat Vaakya's question back.
- Cover the realistic range of answers so the caregiver can pick the one that fits (for example "Yes, most of the time", "Only sometimes", "Rarely or never"), written in first person about their child.
- When the answer depends on a detail only the caregiver knows (age, how long, how often, what exactly happens), write a fill-in-the-blank reply using exactly ___ (three underscores) for each missing detail, e.g. "My child is ___ years old." or "It started about ___ months ago." Use at most two blanks per reply. Offer at most one fill-in-the-blank reply when complete answers can cover the question.
- Never guess or invent specific facts about the child (age, gender, name, diagnoses, events). Use a blank instead.
- Never offer specific numbers as ready-made answers (no "2 years old", "6 months ago", "3 times a day"); put a blank where the number goes.
- Use the child's name and pronouns only if the caregiver already gave them; otherwise say "my child".
- If Vaakya's latest message asks nothing, write the caregiver's most useful next reply, such as sharing a new observation (with a blank) or asking what to do next.
- If there is an urgent safety or medical concern, include a reply that states the urgent detail (with a blank if needed).
- Write every label and message in the same language and script the caregiver uses in their own messages. If they write Hindi or Hinglish in Latin script, reply in that; if they code-switch, mirror the same mix. Do not translate their replies into English.
- The label is the chip text: a 1-4 word version of the answer itself (e.g. "Rarely or never", "Only sometimes", "Add age"), not a topic name like "Child's age". Labels never contain blanks.
- Keep each message to one sentence.
- Before answering, look at caregiver_recent_messages: the chips must be in that language and script, even if Vaakya replied in a different one.`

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
      label: cleanText(item?.label, 36).replace(/_{2,}|\[[^\]]*\]/g, "…").replace(/\s+…/g, "…"),
      message: normalizeReplyBlanks(cleanText(item?.message, 180)),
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

    const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        ...GROQ_CHAT_OPTIONS,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: JSON.stringify({
              conversation: messages,
              latest_vaakya_message: [...messages].reverse().find((message) => message.role === "assistant")?.content ?? null,
              caregiver_recent_messages: messages.filter((message) => message.role === "user").slice(-3).map((message) => message.content),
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
        max_tokens: 800,
      }),
    })

    if (!response.ok) throw await groqErrorFromResponse(response)

    const data = await response.json()
    const parsed = safeJsonParse(data.choices?.[0]?.message?.content || "{}")
    return Response.json({ suggestions: sanitizeSuggestions(parsed.suggestions) })
  } catch (error) {
    logServerError("followup_generation_failed", error)
    return Response.json({ suggestions: [] })
  }
}
