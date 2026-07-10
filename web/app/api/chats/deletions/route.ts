import { getVaakyaDb, isMongoConfigured } from "@/lib/mongodb"
import { getAnonymousOwner } from "@/lib/anonymous-owner"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type ChatDeletionDocument = {
  ownerSessionHash: string
  ownerClientId?: string
  legacyOwnerClientId?: string
  chatId: string
  deletedAt: Date
}

export async function GET() {
  if (!isMongoConfigured()) {
    return Response.json({ chatIds: [] })
  }

  try {
    const { ownerSessionHash } = await getAnonymousOwner()
    const db = await getVaakyaDb()
    const deletions = await db
      .collection<ChatDeletionDocument>("chat_deletions")
      .find({ ownerSessionHash })
      .project<{ chatId: string; deletedAt?: Date }>({ _id: 0, chatId: 1, deletedAt: 1 })
      .toArray()

    return Response.json({
      chatIds: deletions.map((item) => item.chatId).filter(Boolean),
      deletions,
    })
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "chat_deletion_lookup_failed", errorName: error instanceof Error ? error.name : "UnknownError" }))
    return Response.json({ error: "Saved chats could not be refreshed." }, { status: 500 })
  }
}
