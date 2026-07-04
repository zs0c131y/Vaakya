"use client"

import { FormEvent, useState } from "react"
import { ClipboardCheck } from "lucide-react"
import Select from "@/components/Select"

export type ClinicianLabels = {
  confirmed_asd?: string | null
  referral_needed?: string | null
  severity_level?: string | null
  validated_instrument?: string
  notes?: string
  labeledBy?: { name?: string; email?: string }
  labeledAt?: string
}

const TRI_STATE_OPTIONS = [
  { value: "", label: "Not set" },
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "uncertain", label: "Uncertain" },
]

const SEVERITY_OPTIONS = [
  { value: "", label: "Not set" },
  { value: "none", label: "None" },
  { value: "mild", label: "Mild" },
  { value: "moderate", label: "Moderate" },
  { value: "severe", label: "Severe" },
]

function formatDate(value?: string) {
  if (!value) return ""
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
}

export default function TranscriptLabelForm({ transcriptId, initialLabels }: { transcriptId: string; initialLabels: ClinicianLabels | null }) {
  const [confirmedAsd, setConfirmedAsd] = useState(initialLabels?.confirmed_asd || "")
  const [referralNeeded, setReferralNeeded] = useState(initialLabels?.referral_needed || "")
  const [severityLevel, setSeverityLevel] = useState(initialLabels?.severity_level || "")
  const [validatedInstrument, setValidatedInstrument] = useState(initialLabels?.validated_instrument || "")
  const [notes, setNotes] = useState(initialLabels?.notes || "")
  const [savedMeta, setSavedMeta] = useState({ name: initialLabels?.labeledBy?.name, at: initialLabels?.labeledAt })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setMessage("")
    setError("")
    try {
      const res = await fetch(`/api/dashboard/transcripts/${encodeURIComponent(transcriptId)}/labels`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmed_asd: confirmedAsd,
          referral_needed: referralNeeded,
          severity_level: severityLevel,
          validated_instrument: validatedInstrument,
          notes,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Labels could not be saved.")
      setMessage("Saved.")
      setSavedMeta({ name: "You", at: new Date().toISOString() })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Labels could not be saved.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 overflow-hidden rounded-3xl border border-black/10 bg-[#fffdf8] shadow-panel">
      <div className="flex items-center gap-3 border-b border-black/10 px-5 py-4">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-brand/10 text-brand">
          <ClipboardCheck size={16} />
        </div>
        <div>
          <h2 className="font-sans text-base font-black text-ink-strong">Clinician labels</h2>
          <p className="text-xs text-ink-muted">Ground-truth labels for this transcript, used for classifier training.</p>
        </div>
      </div>

      <div className="grid gap-4 p-5 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">Confirmed ASD</span>
          <Select value={confirmedAsd} onChange={setConfirmedAsd} options={TRI_STATE_OPTIONS} className="mt-2" />
        </label>
        <label className="block">
          <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">Referral needed</span>
          <Select value={referralNeeded} onChange={setReferralNeeded} options={TRI_STATE_OPTIONS} className="mt-2" />
        </label>
        <label className="block">
          <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">Severity level</span>
          <Select value={severityLevel} onChange={setSeverityLevel} options={SEVERITY_OPTIONS} className="mt-2" />
        </label>
        <label className="block">
          <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">Validated instrument used</span>
          <input
            value={validatedInstrument}
            onChange={(event) => setValidatedInstrument(event.target.value)}
            placeholder="e.g. M-CHAT-R/F, ADOS-2"
            className="mt-2 h-11 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm outline-none"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-black uppercase tracking-[0.12em] text-ink-muted">Clinical notes</span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            placeholder="Optional context for this assessment."
            className="mt-2 w-full resize-none rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none"
          />
        </label>
      </div>

      <div className="flex flex-col gap-3 border-t border-black/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-ink-muted">
          {error ? (
            <span className="text-red-700">{error}</span>
          ) : message ? (
            <span className="text-[var(--ok)]">{message}</span>
          ) : savedMeta.at ? (
            `Last labeled by ${savedMeta.name || "a reviewer"} on ${formatDate(savedMeta.at)}`
          ) : (
            "Not yet labeled."
          )}
        </p>
        <button type="submit" disabled={saving} className="btn-primary h-10 px-5">
          {saving ? "Saving..." : "Save labels"}
        </button>
      </div>
    </form>
  )
}
