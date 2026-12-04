import { describe, expect, it } from "vitest"
import { buildClassifierExportRecord, toJsonl, type ClassifierExportSourceDoc } from "./classifier-export"

const labeledIsaaDoc: ClassifierExportSourceDoc = {
  _id: "owner-hash:chat-1",
  sessionType: "isaa_questionnaire",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  clinicianLabels: {
    confirmed_asd: "uncertain",
    referral_needed: "yes",
    severity_level: "moderate",
    validated_instrument: "ISAA",
    notes: "Reviewed with caregiver.",
    labeledAt: new Date("2026-01-02T00:00:00.000Z"),
  },
  researchView: {
    isaa: {
      answers: { 1: 4, 2: 3 },
      outcome: { severityLevel: "high", completed: true },
    },
  },
}

describe("buildClassifierExportRecord", () => {
  it("returns null when the case has no clinician labels", () => {
    expect(buildClassifierExportRecord({ _id: "x", sessionType: "isaa_questionnaire" })).toBeNull()
  })

  it("returns null when clinicianLabels exists but was never actually labeled", () => {
    expect(
      buildClassifierExportRecord({
        _id: "x",
        sessionType: "isaa_questionnaire",
        clinicianLabels: { confirmed_asd: "yes" },
      }),
    ).toBeNull()
  })

  it("builds a complete record for a labeled ISAA questionnaire session", () => {
    const record = buildClassifierExportRecord(labeledIsaaDoc)
    expect(record).toEqual({
      schema_version: "vaakya.training_record.v1",
      case_id: "owner-hash:chat-1",
      session_type: "isaa_questionnaire",
      created_at: "2026-01-01T00:00:00.000Z",
      labeled_at: "2026-01-02T00:00:00.000Z",
      label: {
        confirmed_asd: "uncertain",
        referral_needed: "yes",
        severity_level: "moderate",
        validated_instrument: "ISAA",
        notes: "Reviewed with caregiver.",
      },
      features: {
        kind: "isaa_questionnaire",
        answers: { 1: 4, 2: 3 },
        outcome: { severityLevel: "high", completed: true },
      },
    })
  })

  it("exports only the child's age from the de-identified intake", () => {
    const record = buildClassifierExportRecord({
      ...labeledIsaaDoc,
      researchView: { isaa: { ...labeledIsaaDoc.researchView!.isaa!, intake: { ageYears: 4 } } },
    })
    expect(record?.features).toEqual({
      kind: "isaa_questionnaire",
      answers: { 1: 4, 2: 3 },
      outcome: { severityLevel: "high", completed: true },
      intake: { ageYears: 4 },
    })
  })

  it("omits the intake when the age was not given", () => {
    const record = buildClassifierExportRecord({
      ...labeledIsaaDoc,
      researchView: { isaa: { ...labeledIsaaDoc.researchView!.isaa!, intake: { ageYears: null } } },
    })
    expect(record?.features).not.toHaveProperty("intake")
  })

  it("returns null for a labeled ISAA session missing its answers", () => {
    expect(
      buildClassifierExportRecord({
        ...labeledIsaaDoc,
        researchView: { isaa: { outcome: { completed: true } } },
      }),
    ).toBeNull()
  })

  it("returns null for a labeled ISAA session missing its outcome", () => {
    expect(
      buildClassifierExportRecord({
        ...labeledIsaaDoc,
        researchView: { isaa: { answers: { 1: 4 } } },
      }),
    ).toBeNull()
  })

  it("returns null for a labeled ISAA session with no researchView at all", () => {
    expect(buildClassifierExportRecord({ ...labeledIsaaDoc, researchView: undefined })).toBeNull()
  })

  it("defaults an unset sessionType to a conversational session", () => {
    const record = buildClassifierExportRecord({
      _id: "owner-hash:chat-2",
      clinicianLabels: { confirmed_asd: "no", labeledAt: new Date("2026-01-02T00:00:00.000Z") },
      researchView: { messages: [{ role: "user", content: "He avoids eye contact." }] },
    })
    expect(record?.session_type).toBe("chat")
    expect(record?.features.kind).toBe("conversational")
  })

  it("returns null for a labeled conversational session with no messages", () => {
    expect(
      buildClassifierExportRecord({
        _id: "owner-hash:chat-3",
        sessionType: "chat",
        clinicianLabels: { confirmed_asd: "no", labeledAt: new Date() },
        researchView: { messages: [] },
      }),
    ).toBeNull()
  })

  it("returns null for a conversational session whose only messages are empty content", () => {
    expect(
      buildClassifierExportRecord({
        _id: "owner-hash:chat-3",
        sessionType: "chat",
        clinicianLabels: { confirmed_asd: "no", labeledAt: new Date() },
        researchView: { messages: [{ role: "user", content: "" }, { role: "ai", content: undefined }] },
      }),
    ).toBeNull()
  })

  it("drops empty-content messages but keeps the rest", () => {
    const record = buildClassifierExportRecord({
      _id: "owner-hash:chat-3",
      sessionType: "chat",
      clinicianLabels: { confirmed_asd: "no", labeledAt: new Date() },
      researchView: {
        messages: [
          { role: "ai", content: "How can I help today?" },
          { role: "user", content: "" },
          { role: "user", content: "He does not respond to his name." },
        ],
      },
    })
    expect(record?.features.kind).toBe("conversational")
    if (record?.features.kind === "conversational") {
      expect(record.features.messages).toEqual([
        { role: "ai", content: "How can I help today?" },
        { role: "user", content: "He does not respond to his name." },
      ])
    }
  })

  it("picks the most recent message that carries a screening result, not just the last message", () => {
    const record = buildClassifierExportRecord({
      _id: "owner-hash:chat-4",
      sessionType: "chat",
      clinicianLabels: { confirmed_asd: "yes", labeledAt: new Date() },
      researchView: {
        messages: [
          { role: "user", content: "first observation", screening: { total_score: 1 } },
          { role: "ai", content: "follow-up question" },
          { role: "user", content: "second observation", screening: { total_score: 4 } },
          { role: "ai", content: "thanks, noted" },
        ],
      },
    })
    expect(record?.features.kind).toBe("conversational")
    if (record?.features.kind === "conversational") {
      expect(record.features.latest_screening).toEqual({ total_score: 4 })
    }
  })

  it("sets latest_screening to null when no message has a screening result", () => {
    const record = buildClassifierExportRecord({
      _id: "owner-hash:chat-5",
      sessionType: "chat",
      clinicianLabels: { confirmed_asd: "no", labeledAt: new Date() },
      researchView: { messages: [{ role: "user", content: "no evaluable content yet" }] },
    })
    expect(record?.features.kind).toBe("conversational")
    if (record?.features.kind === "conversational") {
      expect(record.features.latest_screening).toBeNull()
    }
  })

  it("fills unset label fields with null or empty string rather than omitting them", () => {
    const record = buildClassifierExportRecord({
      ...labeledIsaaDoc,
      clinicianLabels: { severity_level: "mild", labeledAt: new Date("2026-01-02T00:00:00.000Z") },
    })
    expect(record?.label).toEqual({
      confirmed_asd: null,
      referral_needed: null,
      severity_level: "mild",
      validated_instrument: "",
      notes: "",
    })
  })

  it("returns null created_at for a missing or unparseable created-at value", () => {
    expect(buildClassifierExportRecord({ ...labeledIsaaDoc, createdAt: undefined })?.created_at).toBeNull()
    expect(buildClassifierExportRecord({ ...labeledIsaaDoc, createdAt: "not-a-date" })?.created_at).toBeNull()
  })

  it("accepts an ISO string for created_at and labeled_at, not only Date objects", () => {
    const record = buildClassifierExportRecord({
      ...labeledIsaaDoc,
      createdAt: "2026-03-04T00:00:00.000Z",
      clinicianLabels: { ...labeledIsaaDoc.clinicianLabels, labeledAt: "2026-03-05T00:00:00.000Z" },
    })
    expect(record?.created_at).toBe("2026-03-04T00:00:00.000Z")
    expect(record?.labeled_at).toBe("2026-03-05T00:00:00.000Z")
  })
})

describe("toJsonl", () => {
  it("returns an empty string for no records", () => {
    expect(toJsonl([])).toBe("")
  })

  it("joins each record as its own JSON line", () => {
    const record = buildClassifierExportRecord(labeledIsaaDoc)!
    const jsonl = toJsonl([record, record])
    const lines = jsonl.split("\n")
    expect(lines).toHaveLength(2)
    expect(JSON.parse(lines[0])).toEqual(record)
    expect(JSON.parse(lines[1])).toEqual(record)
  })
})
