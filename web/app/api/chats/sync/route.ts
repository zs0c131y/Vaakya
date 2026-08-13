import { getVaakyaDb, isMongoConfigured } from "@/lib/mongodb"
import { getAnonymousOwner } from "@/lib/anonymous-owner"
import { hasActiveChatConsent } from "@/lib/consent"
import { createResearchView } from "@/lib/deidentify"
import { caregiverAuditActor, recordCaseAudit } from "@/lib/case-audit"
import { createIsaaOutcome, isValidEmail, normalizePhoneNumber, parseIsaaAnswers } from "@/lib/isaa"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type TranscriptMessage = {
  id: string
  role: "user" | "ai"
  type: "text"
  content: string
  status?: "streaming" | "done" | "error"
  screening?: unknown
}

type ChatTranscript = {
  id: string
  title: string
  messages: TranscriptMessage[]
  createdAt: number
  sessionType?: "chat" | "isaa_questionnaire"
  isaa?: unknown
}

type SyncRequest = {
  clientId?: string
  chat?: ChatTranscript
}

type ChatTranscriptDocument = {
  _id: string
  ownerSessionHash: string
  ownerClientId?: string
  legacyOwnerClientId?: string
  chatId: string
  title: string
  messages: ReturnType<typeof cleanChat>["messages"]
  researchView: ReturnType<typeof createResearchView>
  sessionType?: "chat" | "isaa_questionnaire"
  isaa?: unknown
  createdAt: Date
  updatedAt: Date
  insertedAt: Date
  deletedAt?: Date
}

type ChatDeletionDocument = {
  ownerSessionHash: string
  ownerClientId?: string
  legacyOwnerClientId?: string
  chatId: string
  deletedAt: Date
}

const MAX_MESSAGES = 120
const MAX_MESSAGE_CHARS = 6000
const MAX_SCREENING_BYTES = 60000

function cleanText(value: unknown, max = MAX_MESSAGE_CHARS) {
  return String(value || "").trim().slice(0, max)
}

function boundedJson(value: unknown, maxBytes = MAX_SCREENING_BYTES) {
  if (!value) return null
  const serialized = JSON.stringify(value)
  if (serialized.length > maxBytes) return null
  return value
}

function cleanQuestionnaire(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("The questionnaire could not be saved.")
  const questionnaire = value as Record<string, unknown>
  const intake = questionnaire.intake
  if (!intake || typeof intake !== "object" || Array.isArray(intake)) throw new Error("The questionnaire could not be saved.")
  const contact = intake as Record<string, unknown>
  const name = cleanText(contact.name, 120)
  const email = cleanText(contact.email, 254).toLowerCase()
  const phone = normalizePhoneNumber(cleanText(contact.phone, 40))
  const answers = parseIsaaAnswers(questionnaire.answers)
  const outcome = createIsaaOutcome(answers)

  // The caregiver flow persists a draft after each answer. Validate contact
  // details when present, but do not reject an otherwise valid incomplete draft.
  if ((contact.email !== undefined && !isValidEmail(email)) || (contact.phone !== undefined && !phone)) {
    throw new Error("Please enter a valid email address and phone number.")
  }

  const submittedCompletedAt = typeof questionnaire.completedAt === "string" ? questionnaire.completedAt : ""
  const completedAt = outcome.completed
    ? Number.isNaN(Date.parse(submittedCompletedAt))
      ? new Date().toISOString()
      : new Date(submittedCompletedAt).toISOString()
    : null
  const cleaned = boundedJson({
    ...questionnaire,
    schemaVersion: "vaakya.isaa.v4",
    intake: { ...contact, name, email, phone },
    answers,
    outcome,
    completedAt,
  })
  if (!cleaned) throw new Error("The questionnaire contains too much information to save.")
  return cleaned
}

function cleanChat(chat: ChatTranscript) {
  return {
    id: cleanText(chat.id, 120),
    title: cleanText(chat.title || "New screening", 160),
    createdAt: Number(chat.createdAt || Date.now()),
    sessionType: (chat.sessionType === "isaa_questionnaire" ? "isaa_questionnaire" : "chat") as "chat" | "isaa_questionnaire",
    isaa: chat.sessionType === "isaa_questionnaire" ? cleanQuestionnaire(chat.isaa) : boundedJson(chat.isaa),
    messages: Array.isArray(chat.messages)
      ? chat.messages.slice(-MAX_MESSAGES).map((message) => ({
          id: cleanText(message.id, 120),
          role: message.role === "user" ? "user" : "ai",
          type: "text" as const,
          content: cleanText(message.content),
          status: message.status === "streaming" || message.status === "error" ? message.status : "done",
          screening: boundedJson(message.screening),
        }))
        .filter((message) => message.id && message.content)
      : [],
  }
}

export async function POST(req: Request) {
  if (!isMongoConfigured()) {
    return new Response(JSON.stringify({ error: "Transcript saving is temporarily unavailable." }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    })
  }

  try {
    const { clientId, chat } = (await req.json()) as SyncRequest
    if (!chat?.id) {
      return new Response(JSON.stringify({ error: "Chat is required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const [hasConsent, { ownerSessionHash }] = await Promise.all([hasActiveChatConsent(), getAnonymousOwner()])
    if (!hasConsent) {
      return new Response(JSON.stringify({ error: "Consent is required before records can be saved." }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      })
    }
    const db = await getVaakyaDb()
    const now = new Date()
    const transcript = cleanChat(chat)
    const removed = await db.collection<ChatDeletionDocument>("chat_deletions").findOne({
      ownerSessionHash,
      chatId: transcript.id,
    })
    if (removed) {
      return new Response(JSON.stringify({ deleted: true, chatId: transcript.id }), {
        status: 410,
        headers: { "Content-Type": "application/json" },
      })
    }
    const existing = await db.collection<ChatTranscriptDocument>("chat_transcripts").findOne(
      { _id: `${ownerSessionHash}:${transcript.id}` },
      { projection: { title: 1 } },
    )

    await db.collection<ChatTranscriptDocument>("chat_transcripts").updateOne(
      { _id: `${ownerSessionHash}:${transcript.id}` },
      {
        $set: {
          ownerSessionHash,
          ownerClientId: ownerSessionHash,
          legacyOwnerClientId: cleanText(clientId, 160),
          chatId: transcript.id,
          title: transcript.title,
          messages: transcript.messages,
          researchView: createResearchView(transcript),
          sessionType: transcript.sessionType,
          isaa: transcript.isaa,
          createdAt: new Date(transcript.createdAt),
          updatedAt: now,
        },
        $setOnInsert: { insertedAt: now },
      },
      { upsert: true },
    )
    if (existing && existing.title !== transcript.title) {
      await recordCaseAudit(db, {
        caseId: `${ownerSessionHash}:${transcript.id}`,
        action: "edited",
        actor: caregiverAuditActor(),
        reason: "Updated the screening session title.",
      })
    }

    return new Response(JSON.stringify({ saved: true }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "chat_sync_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    const message = error instanceof Error && (error.message.startsWith("Please ") || error.message.startsWith("The questionnaire")) ? error.message : "Your information could not be saved. Please try again."
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}

export async function DELETE(req: Request) {
  if (!isMongoConfigured()) {
    return new Response(JSON.stringify({ error: "Transcript deletion is temporarily unavailable." }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    })
  }

  try {
    const { chatId } = (await req.json()) as { chatId?: string }
    if (!chatId) {
      return new Response(JSON.stringify({ error: "Chat id is required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const { ownerSessionHash } = await getAnonymousOwner()
    const db = await getVaakyaDb()
    const cleanChatId = cleanText(chatId, 120)
    const deletedAt = new Date()
    await Promise.all([
      db
        .collection<ChatTranscriptDocument>("chat_transcripts")
        .updateOne({ _id: `${ownerSessionHash}:${cleanChatId}` }, { $set: { deletedAt } }),
      db.collection<ChatDeletionDocument>("chat_deletions").updateOne(
        { ownerSessionHash, chatId: cleanChatId },
        {
          $set: {
            ownerSessionHash,
            ownerClientId: ownerSessionHash,
            chatId: cleanChatId,
            deletedAt,
          },
        },
        { upsert: true },
      ),
    ])
    await recordCaseAudit(db, {
      caseId: `${ownerSessionHash}:${cleanChatId}`,
      action: "deleted",
      actor: caregiverAuditActor(),
      reason: "Deleted the screening session.",
    })

    return new Response(JSON.stringify({ deleted: true }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "chat_delete_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return new Response(JSON.stringify({ error: "Chat transcript could not be deleted." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}
