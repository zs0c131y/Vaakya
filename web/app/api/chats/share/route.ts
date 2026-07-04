import { randomBytes } from "node:crypto"
import { formatMongoError, getVaakyaDb, isMongoConfigured } from "@/lib/mongodb"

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

function token() {
  return randomBytes(18).toString("base64url")
}

function originFromRequest(req: Request) {
  const forwardedProto = req.headers.get("x-forwarded-proto")
  const forwardedHost = req.headers.get("x-forwarded-host")
  if (forwardedProto && forwardedHost) return `${forwardedProto}://${forwardedHost}`
  return new URL(req.url).origin
}

async function upsertTranscript(clientId: string, chat: NonNullable<ShareRequest["chat"]>) {
  const db = await getVaakyaDb()
  const now = new Date()
  await db.collection<ChatTranscriptDocument>("chat_transcripts").updateOne(
    { _id: `${clientId}:${chat.id}` },
    {
      $set: {
        ownerClientId: clientId,
        chatId: chat.id,
        title: String(chat.title || "New screening").slice(0, 160),
        messages: Array.isArray(chat.messages) ? chat.messages : [],
        createdAt: new Date(Number(chat.createdAt || Date.now())),
        updatedAt: now,
      },
      $setOnInsert: { insertedAt: now },
    },
    { upsert: true },
  )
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

    await upsertTranscript(clientId, chat)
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

    const shareUrl = `${originFromRequest(req)}/share/${shareToken}`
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
