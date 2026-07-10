import "server-only"

import { getAnonymousOwner } from "@/lib/anonymous-owner"
import { getVaakyaDb } from "@/lib/mongodb"

const CONSENT_DAYS = 365

function consentExpiresAt() {
  return new Date(Date.now() + CONSENT_DAYS * 24 * 60 * 60 * 1000)
}

export async function recordChatConsent() {
  const { ownerSessionHash } = await getAnonymousOwner()
  const now = new Date()
  await (await getVaakyaDb()).collection("chat_consents").updateOne(
    { ownerSessionHash },
    { $set: { ownerSessionHash, acceptedAt: now, expiresAt: consentExpiresAt() } },
    { upsert: true },
  )
}

export async function hasActiveChatConsent() {
  const { ownerSessionHash } = await getAnonymousOwner()
  const consent = await (await getVaakyaDb()).collection("chat_consents").findOne({
    ownerSessionHash,
    expiresAt: { $gt: new Date() },
  })
  return Boolean(consent)
}
