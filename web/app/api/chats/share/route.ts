import { createHash, randomBytes } from "node:crypto"
import { getAnonymousOwner } from "@/lib/anonymous-owner"
import { getVaakyaDb, isMongoConfigured } from "@/lib/mongodb"
import { appOrigin } from "@/lib/url"
import { hasActiveChatConsent } from "@/lib/consent"
import { createResearchView } from "@/lib/deidentify"
import { caregiverAuditActor, recordCaseAudit } from "@/lib/case-audit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type ShareRequest = {
  clientId?: string
  chatId?: string
  reason?: "revoked" | "deleted"
  chat?: {
    id: string
    title: string
    messages: unknown[]
    createdAt: number
  }
}

type ChatTranscriptDocument = {
  _id: string
  ownerSessionHash: string
  ownerClientId?: string
  legacyOwnerClientId?: string
  chatId: string
  title: string
  messages: unknown[]
  researchView: ReturnType<typeof createResearchView>
  createdAt: Date
  updatedAt: Date
  insertedAt: Date
}

type ChatShareDocument = {
  _id?: unknown
  token?: string
  tokenHash?: string
  ownerSessionHash?: string
  ownerClientId?: string
  legacyOwnerClientId?: string
  chatId: string
  createdAt: Date
  expiresAt?: Date
  revokedAt: Date | null
  revokedReason?: "revoked" | "deleted" | null
}

type ChatDeletionDocument = {
  ownerSessionHash: string
  ownerClientId?: string
  legacyOwnerClientId?: string
  chatId: string
  deletedAt: Date
}

const MAX_SHARED_MESSAGES = 120
const MAX_SHARED_MESSAGE_CHARS = 6000
const SHARE_DAYS = 30

function token() {
  return randomBytes(32).toString("base64url")
}

function hashToken(value: string) {
  return createHash("sha256").update(value).digest("hex")
}

function shareExpiresAt() {
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + SHARE_DAYS)
  return expiresAt
}

function cleanText(value: unknown, max = MAX_SHARED_MESSAGE_CHARS) {
  return String(value || "").trim().slice(0, max)
}

function cleanSharedMessages(messages: unknown[]) {
  return messages
    .slice(-MAX_SHARED_MESSAGES)
    .map((message) => {
      if (!message || typeof message !== "object") return null
      const item = message as { id?: unknown; role?: unknown; type?: unknown; content?: unknown; status?: unknown }
      const content = cleanText(item.content)
      if (!content) return null
      return {
        id: cleanText(item.id, 120) || token(),
        role: item.role === "user" ? "user" : "ai",
        type: "text",
        content,
        status: item.status === "error" ? "error" : "done",
      }
    })
    .filter((message): message is NonNullable<typeof message> => Boolean(message))
}

async function upsertTranscript(ownerSessionHash: string, legacyOwnerClientId: string, chat: NonNullable<ShareRequest["chat"]>) {
  const db = await getVaakyaDb()
  const now = new Date()
  const chatId = cleanText(chat.id, 120)
  const removed = await db.collection<ChatDeletionDocument>("chat_deletions").findOne({
    ownerSessionHash,
    chatId,
  })
  if (removed) {
    return false
  }

  const messages = Array.isArray(chat.messages) ? cleanSharedMessages(chat.messages) : []
  await db.collection<ChatTranscriptDocument>("chat_transcripts").updateOne(
    { _id: `${ownerSessionHash}:${chatId}` },
    {
      $set: {
        ownerSessionHash,
        ownerClientId: ownerSessionHash,
        legacyOwnerClientId,
        chatId,
        title: cleanText(chat.title || "New screening", 160),
        messages,
        researchView: createResearchView({ messages }),
        createdAt: new Date(Number(chat.createdAt || Date.now())),
        updatedAt: now,
      },
      $setOnInsert: { insertedAt: now },
    },
    { upsert: true },
  )
  return true
}

export async function POST(req: Request) {
  if (!isMongoConfigured()) {
    return new Response(JSON.stringify({ error: "Sharing is temporarily unavailable." }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    })
  }

  try {
    const { clientId, chat } = (await req.json()) as ShareRequest
    if (!chat?.id) {
      return new Response(JSON.stringify({ error: "Chat is required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const [hasConsent, { ownerSessionHash }] = await Promise.all([hasActiveChatConsent(), getAnonymousOwner()])
    if (!hasConsent) {
      return new Response(JSON.stringify({ error: "Consent is required before a chat can be shared." }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      })
    }
    const legacyOwnerClientId = cleanText(clientId, 160)
    const saved = await upsertTranscript(ownerSessionHash, legacyOwnerClientId, chat)
    if (!saved) {
      return new Response(JSON.stringify({ error: "This chat is no longer available." }), {
        status: 410,
        headers: { "Content-Type": "application/json" },
      })
    }

    const db = await getVaakyaDb()
    const now = new Date()
    const expiresAt = shareExpiresAt()
    const chatId = cleanText(chat.id, 120)
    await db.collection<ChatShareDocument>("chat_shares").updateMany(
      { ownerSessionHash, chatId, revokedAt: null },
      { $set: { revokedAt: now, revokedReason: "revoked" } },
    )

    const shareToken = token()
    await db.collection<ChatShareDocument>("chat_shares").insertOne({
      tokenHash: hashToken(shareToken),
      ownerSessionHash,
      ownerClientId: ownerSessionHash,
      legacyOwnerClientId,
      chatId,
      createdAt: now,
      expiresAt,
      revokedAt: null,
    })
    await recordCaseAudit(db, {
      caseId: `${ownerSessionHash}:${chatId}`,
      action: "shared",
      actor: caregiverAuditActor(),
      reason: "Created a time-limited share link.",
      metadata: { expiresInDays: SHARE_DAYS },
    })

    const shareUrl = `${appOrigin(req)}/share/${shareToken}`
    return new Response(JSON.stringify({ token: shareToken, shareUrl }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "share_creation_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return new Response(JSON.stringify({ error: "Share link could not be created." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}

export async function DELETE(req: Request) {
  if (!isMongoConfigured()) {
    return new Response(JSON.stringify({ error: "Sharing is temporarily unavailable." }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    })
  }

  try {
    const { chatId, reason = "revoked" } = (await req.json()) as ShareRequest
    if (!chatId) {
      return new Response(JSON.stringify({ error: "Chat id is required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const { ownerSessionHash } = await getAnonymousOwner()
    const db = await getVaakyaDb()
    await db.collection<ChatShareDocument>("chat_shares").updateMany(
      { ownerSessionHash, chatId: cleanText(chatId, 120), revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: reason } },
    )
    await recordCaseAudit(db, {
      caseId: `${ownerSessionHash}:${cleanText(chatId, 120)}`,
      action: "share_revoked",
      actor: caregiverAuditActor(),
      reason: "Revoked an active share link.",
    })

    return new Response(JSON.stringify({ revoked: true, reason }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "share_revocation_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return new Response(JSON.stringify({ error: "Share link could not be revoked." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}
