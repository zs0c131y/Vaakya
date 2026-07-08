import { formatMongoError, getVaakyaDb, isMongoConfigured } from "@/lib/mongodb"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type ChatDeletionDocument = {
  ownerClientId: string
  chatId: string
  deletedAt: Date
}

function cleanText(value: unknown, max = 160) {
  return String(value || "").trim().slice(0, max)
}

export async function GET(req: Request) {
  if (!isMongoConfigured()) {
    return Response.json({ chatIds: [] })
  }

  try {
    const { searchParams } = new URL(req.url)
    const clientId = cleanText(searchParams.get("clientId"), 160)
    if (!clientId) {
      return Response.json({ error: "Client identifier is required." }, { status: 400 })
    }

    const db = await getVaakyaDb()
    const deletions = await db
      .collection<ChatDeletionDocument>("chat_deletions")
      .find({ ownerClientId: clientId })
      .project<{ chatId: string; deletedAt?: Date }>({ _id: 0, chatId: 1, deletedAt: 1 })
      .toArray()

    return Response.json({
      chatIds: deletions.map((item) => item.chatId).filter(Boolean),
      deletions,
    })
  } catch (error) {
    console.error("Chat deletion lookup error:", formatMongoError(error))
    return Response.json({ error: "Saved chats could not be refreshed." }, { status: 500 })
  }
}
