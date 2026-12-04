import "server-only"

export type ClassifierExportLabel = {
  confirmed_asd: string | null
  referral_needed: string | null
  severity_level: string | null
  validated_instrument: string
  notes: string
}

export type ClassifierExportFeatures =
  | { kind: "isaa_questionnaire"; answers: Record<number, number>; outcome: unknown; intake?: { ageYears: number } }
  | { kind: "conversational"; messages: { role: string; content: string }[]; latest_screening: unknown }

export type ClassifierExportRecord = {
  schema_version: "vaakya.training_record.v1"
  case_id: string
  session_type: "chat" | "isaa_questionnaire"
  created_at: string | null
  labeled_at: string | null
  label: ClassifierExportLabel
  features: ClassifierExportFeatures
}

type ResearchViewMessage = { role?: string; content?: string; screening?: unknown }

export type ClassifierExportSourceDoc = {
  _id: string
  sessionType?: "chat" | "isaa_questionnaire"
  createdAt?: Date | string
  clinicianLabels?: {
    confirmed_asd?: string | null
    referral_needed?: string | null
    severity_level?: string | null
    validated_instrument?: string | null
    notes?: string | null
    labeledAt?: Date | string
  } | null
  researchView?: {
    messages?: ResearchViewMessage[]
    isaa?: { answers?: Record<number, number>; outcome?: unknown; intake?: { ageYears?: number | null } | null } | null
  } | null
}

function toIso(value?: Date | string | null) {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

// Only clinician-labeled sessions with usable features become a training record — an
// unlabeled case has no target, and a labeled case without any question/answer or
// conversation content carries no features to learn from.
export function buildClassifierExportRecord(doc: ClassifierExportSourceDoc): ClassifierExportRecord | null {
  const labels = doc.clinicianLabels
  if (!labels || !labels.labeledAt) return null

  const sessionType = doc.sessionType === "isaa_questionnaire" ? "isaa_questionnaire" : "chat"
  const label: ClassifierExportLabel = {
    confirmed_asd: labels.confirmed_asd ?? null,
    referral_needed: labels.referral_needed ?? null,
    severity_level: labels.severity_level ?? null,
    validated_instrument: labels.validated_instrument || "",
    notes: labels.notes || "",
  }

  let features: ClassifierExportFeatures
  if (sessionType === "isaa_questionnaire") {
    const answers = doc.researchView?.isaa?.answers
    const outcome = doc.researchView?.isaa?.outcome
    if (!answers || !outcome) return null
    features = { kind: "isaa_questionnaire", answers, outcome }
    // Child age is kept in the de-identified research view and is a model input; nothing else
    // from the intake is exported.
    const ageYears = doc.researchView?.isaa?.intake?.ageYears
    if (typeof ageYears === "number" && Number.isFinite(ageYears) && ageYears > 0) features.intake = { ageYears }
  } else {
    const messages = (doc.researchView?.messages || [])
      .filter((message): message is Required<Pick<ResearchViewMessage, "role" | "content">> & ResearchViewMessage => Boolean(message.content))
      .map((message) => ({ role: message.role || "unknown", content: message.content as string }))
    if (!messages.length) return null
    const latestScreening = [...(doc.researchView?.messages || [])].reverse().find((message) => message.screening)?.screening ?? null
    features = { kind: "conversational", messages, latest_screening: latestScreening }
  }

  return {
    schema_version: "vaakya.training_record.v1",
    case_id: doc._id,
    session_type: sessionType,
    created_at: toIso(doc.createdAt),
    labeled_at: toIso(labels.labeledAt),
    label,
    features,
  }
}

export function toJsonl(records: ClassifierExportRecord[]) {
  return records.map((record) => JSON.stringify(record)).join("\n")
}
