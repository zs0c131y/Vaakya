import { randomBytes } from "node:crypto"
import { formatMongoError, getVaakyaDb, isMongoConfigured } from "@/lib/mongodb"
import { appOrigin } from "@/lib/url"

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
  ownerClientId: string
  chatId: string
  title: string
  messages: unknown[]
  createdAt: Date
  updatedAt: Date
  insertedAt: Date
}

type ChatShareDocument = {
  _id?: unknown
  token: string
  ownerClientId: string
  chatId: string
  createdAt: Date
  revokedAt: Date | null
  revokedReason?: "revoked" | "deleted" | null
}

type ChatDeletionDocument = {
  ownerClientId: string
  chatId: string
  deletedAt: Date
}

const MAX_SHARED_MESSAGES = 120
const MAX_SHARED_MESSAGE_CHARS = 6000

function token() {
  return randomBytes(18).toString("base64url")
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
    .filter(Boolean)
}

async function upsertTranscript(clientId: string, chat: NonNullable<ShareRequest["chat"]>) {
  const db = await getVaakyaDb()
  const now = new Date()
  const removed = await db.collection<ChatDeletionDocument>("chat_deletions").findOne({
    ownerClientId: clientId,
    chatId: chat.id,
  })
  if (removed) {
    return false
  }

  await db.collection<ChatTranscriptDocument>("chat_transcripts").updateOne(
    { _id: `${clientId}:${chat.id}` },
    {
      $set: {
        ownerClientId: clientId,
        chatId: chat.id,
        title: cleanText(chat.title || "New screening", 160),
        messages: Array.isArray(chat.messages) ? cleanSharedMessages(chat.messages) : [],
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
    if (!clientId || !chat?.id) {
      return new Response(JSON.stringify({ error: "clientId and chat are required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const saved = await upsertTranscript(clientId, chat)
    if (!saved) {
      return new Response(JSON.stringify({ error: "This chat is no longer available." }), {
        status: 410,
        headers: { "Content-Type": "application/json" },
      })
    }

    const db = await getVaakyaDb()
    const now = new Date()
    const existing = await db.collection<ChatShareDocument>("chat_shares").findOne({
      ownerClientId: clientId,
      chatId: chat.id,
      revokedAt: null,
    })
    const shareToken = existing?.token || token()

    if (!existing) {
      await db.collection<ChatShareDocument>("chat_shares").insertOne({
        token: shareToken,
        ownerClientId: clientId,
        chatId: chat.id,
        createdAt: now,
        revokedAt: null,
      })
    }

    const shareUrl = `${appOrigin(req)}/share/${shareToken}`
    return new Response(JSON.stringify({ token: shareToken, shareUrl }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error("Share creation error:", formatMongoError(error))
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
    const { clientId, chatId, reason = "revoked" } = (await req.json()) as ShareRequest
    if (!clientId || !chatId) {
      return new Response(JSON.stringify({ error: "clientId and chatId are required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const db = await getVaakyaDb()
    await db.collection<ChatShareDocument>("chat_shares").updateMany(
      { ownerClientId: clientId, chatId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: reason } },
    )

    return new Response(JSON.stringify({ revoked: true, reason }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error("Share revocation error:", formatMongoError(error))
    return new Response(JSON.stringify({ error: "Share link could not be revoked." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}
