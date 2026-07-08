import { mkdir, appendFile } from "node:fs/promises"
import path from "node:path"
import {
  buildClassifierRecord,
  mergeScreeningExtractions,
  normalizeExtraction,
  scoreScreening,
  type LlamaScreeningExtraction,
  type ScreeningAnalysis,
} from "@/lib/screening"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const EXTRACTION_PROMPT = `You extract structured developmental screening information for Vaakya.

Return ONLY valid JSON matching this schema:
{
  "schema_version": "vaakya.screening.v1",
  "child": {
    "age_months": number | null,
    "age_text": string | null,
    "gender": string | null
  },
  "encounter": {
    "source": "typed" | "voice" | "mixed" | "unknown",
    "language": string | null,
    "transcript_summary": string
  },
  "domains": {
    "social_communication": DomainEvidence,
    "language_communication": DomainEvidence,
    "restricted_repetitive": DomainEvidence,
    "sensory": DomainEvidence,
    "emotional_regulation": DomainEvidence,
    "adaptive_functioning": DomainEvidence
  },
  "red_flags": {
    "language_regression": boolean,
    "skill_regression": boolean,
    "self_harm_or_safety_risk": boolean,
    "major_daily_impairment": boolean
  },
  "protective_or_contextual_factors": string[],
  "missing_information": string[],
  "llama_confidence": "low" | "medium" | "high",
  "classifier_training_notes": string
}

DomainEvidence is:
{
  "present": boolean,
  "strength": "none" | "mild" | "moderate" | "strong",
  "indicators": string[],
  "caregiver_quotes": string[],
  "age_relevance": "typical" | "unclear" | "possibly_atypical" | "atypical" | "unknown",
  "notes": string
}

Rules:
- Extract only what the caregiver actually said or what can be directly inferred from the conversation.
- Do not diagnose autism.
- Detect the caregiver's language or languages used in the encounter. If the caregiver switches languages, record that naturally in encounter.language, for example "Hindi and English" or "code-switched Kannada and English".
- Do not treat caregiver multilingual speech, child multilingual exposure, or code-switching as a developmental concern by itself.
- If age is unknown, keep age_relevance as "unknown" unless the statement is age-independent, such as regression or safety risk.
- Keep caregiver_quotes short and copy only relevant phrases.
- Every caregiver_quote must directly support the specific indicators in that same domain. Do not attach a generic question, diagnosis guess, greeting, or unrelated line as evidence.
- For figurative-language or literal-interpretation concerns, only mark an indicator when the caregiver clearly describes the misunderstood phrase and the literal interpretation. Use the phrase or literal interpretation as the quote, not an unrelated question such as "am I autistic?".
- Use missing_information for data that would materially improve screening confidence.
- Only mark language_regression or skill_regression true when the caregiver clearly says the child lost a previously present word, language ability, social behavior, daily skill, or play skill. A recent change, new concern, or behavior that started a few months ago is NOT regression by itself.
- This output will later become weak labels for a classifier, so prefer precise, conservative labels over dramatic labels.`

type AnalyzeRequest = {
  history?: { role: "user" | "assistant"; content: string }[]
  latestUserMessage?: string
  latestAssistantReply?: string
  source?: "typed" | "voice" | "mixed" | "unknown"
  previousAnalysis?: ScreeningAnalysis | null
  chatId?: string
  chatTitle?: string
  messageId?: string
}

const STORAGE_DIR = path.resolve(process.env.CLASSIFIER_STORAGE_DIR || path.join(process.cwd(), "log"))
const CLASSIFIER_JSONL = "vaakya-classifier-records.jsonl"
const MAX_HISTORY_MESSAGES = 40
const MAX_MESSAGE_CHARS = 4000
const MAX_CONVERSATION_CHARS = 28000

function cleanText(value: unknown, max = MAX_MESSAGE_CHARS) {
  return String(value || "").replace(/\s+\n/g, "\n").trim().slice(0, max)
}

function cleanHistory(history: AnalyzeRequest["history"]) {
  if (!Array.isArray(history)) return []
  return history
    .filter((message) => message?.role === "user" || message?.role === "assistant")
    .slice(-MAX_HISTORY_MESSAGES)
    .map((message) => ({
      role: message.role,
      content: cleanText(message.content),
    }))
    .filter((message) => message.content)
}

function buildConversationText(history: AnalyzeRequest["history"], latestUserMessage: string, latestAssistantReply: string) {
  const previous = (history || [])
    .map((message) => `${message.role === "user" ? "Caregiver" : "Vaakya"}: ${message.content}`)
    .join("\n")
  return [previous, `Caregiver: ${latestUserMessage}`, `Vaakya: ${latestAssistantReply}`].filter(Boolean).join("\n").slice(-MAX_CONVERSATION_CHARS)
}

function safeJsonParse(text: string): Partial<LlamaScreeningExtraction> {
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

async function appendClassifierRecord(record: unknown) {
  await mkdir(STORAGE_DIR, { recursive: true })
  const filePath = path.join(STORAGE_DIR, CLASSIFIER_JSONL)
  await appendFile(filePath, `${JSON.stringify(record)}\n`, "utf8")
  return filePath
}

function hasRegressionEvidence(text: string) {
  return /\b(lost|regress(?:ed|ion)?|stopped|no longer|used to|previously|before)\b/i.test(text)
}

function sanitizeRegressionFlags(extraction: LlamaScreeningExtraction, conversationText: string) {
  if (hasRegressionEvidence(conversationText)) return extraction
  return {
    ...extraction,
    red_flags: {
      ...extraction.red_flags,
      language_regression: false,
      skill_regression: false,
    },
  }
}

export async function POST(req: Request) {
  try {
    const {
      history: rawHistory = [],
      latestUserMessage: rawLatestUserMessage = "",
      latestAssistantReply: rawLatestAssistantReply = "",
      source = "unknown",
      previousAnalysis = null,
      chatId,
      chatTitle,
      messageId,
    } =
      (await req.json()) as AnalyzeRequest

    const history = cleanHistory(rawHistory)
    const latestUserMessage = cleanText(rawLatestUserMessage)
    const latestAssistantReply = cleanText(rawLatestAssistantReply)

    if (!latestUserMessage || !latestAssistantReply) {
      return new Response(JSON.stringify({ error: "latestUserMessage and latestAssistantReply are required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Structured screening analysis is temporarily unavailable." }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      })
    }

    const conversationText = buildConversationText(history, latestUserMessage, latestAssistantReply)
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: EXTRACTION_PROMPT },
          {
            role: "user",
            content: JSON.stringify({
              source,
              conversation: conversationText,
              latest_user_message: latestUserMessage,
              latest_assistant_reply: latestAssistantReply,
            }),
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0,
        max_tokens: 1800,
      }),
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText)
      throw new Error(`Groq extraction error ${response.status}: ${errText}`)
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content || "{}"
    const parsed = safeJsonParse(content)
    const latestExtraction = sanitizeRegressionFlags(
      normalizeExtraction({
        ...parsed,
        encounter: {
          source,
          language: parsed.encounter?.language || null,
          transcript_summary: parsed.encounter?.transcript_summary || "",
        },
      }),
      conversationText,
    )
    const previousExtractionRaw =
      previousAnalysis?.classifier_record?.labels_from_llama || previousAnalysis?.extraction || null
    const previousExtraction = previousExtractionRaw
      ? sanitizeRegressionFlags(previousExtractionRaw, conversationText)
      : null
    const extraction = mergeScreeningExtractions(previousExtraction, latestExtraction)
    const score = scoreScreening(extraction)
    const classifierRecord = buildClassifierRecord({
      latestExtraction,
      extraction,
      score,
      conversationText,
      latestUserMessage,
      latestAssistantReply,
    })
    const storedClassifierRecord = {
      chat_id: chatId || null,
      chat_title: chatTitle || null,
      message_id: messageId || null,
      ...classifierRecord,
    }
    let storage: { saved: boolean; path: string | null; error?: string } = { saved: false, path: null }

    try {
      const storedPath = await appendClassifierRecord(storedClassifierRecord)
      storage = { saved: true, path: storedPath }
    } catch (storageError) {
      console.error("Classifier storage error:", storageError)
      storage = {
        saved: false,
        path: path.join(STORAGE_DIR, CLASSIFIER_JSONL),
        error: storageError instanceof Error ? storageError.message : "Unknown storage error",
      }
    }

    return new Response(
      JSON.stringify({
        schema_version: "vaakya.analysis.v1",
        extraction,
        latest_extraction: latestExtraction,
        score,
        classifier_record: classifierRecord,
        storage,
      }),
      { headers: { "Content-Type": "application/json" } },
    )
  } catch (error) {
    console.error("Screening analysis error:", error)
    return new Response(JSON.stringify({ error: "Structured screening analysis failed." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}
