import "server-only"

import type { Db } from "mongodb"

export type CaseAuditAction = "viewed" | "labeled" | "edited" | "exported" | "shared" | "share_revoked" | "deleted"

export type CaseAuditEvent = {
  caseId: string
  action: CaseAuditAction
  actor: {
    type: "caregiver" | "reviewer"
    id?: string
    name: string
    role: "clinician" | "researcher" | "admin" | "caregiver"
  }
  reason: string
  metadata?: Record<string, string | number | boolean>
  createdAt: Date
}

export function reviewerAuditActor(user: { _id: { toString(): string }; name: string; role: "clinician" | "researcher" | "admin" }) {
  return { type: "reviewer" as const, id: user._id.toString(), name: user.name, role: user.role }
}

export function caregiverAuditActor() {
  return { type: "caregiver" as const, name: "Caregiver", role: "caregiver" as const }
}

export async function recordCaseAudit(
  db: Db,
  event: Omit<CaseAuditEvent, "createdAt">,
) {
  const reason = event.reason.trim()
  if (!reason) throw new Error("An audit reason is required.")
  await db.collection<CaseAuditEvent>("case_audit_events").insertOne({
    ...event,
    reason: reason.slice(0, 240),
    createdAt: new Date(),
  })
}

export async function getCaseAuditEvents(db: Db, caseId: string, limit = 25) {
  return db
    .collection<CaseAuditEvent>("case_audit_events")
    .find({ caseId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray()
}
