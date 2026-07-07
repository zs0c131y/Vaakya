"use client"

import { FormEvent, useState } from "react"
import { ChevronDown, ChevronUp, ClipboardCheck } from "lucide-react"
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
  const [expanded, setExpanded] = useState(false)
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

  const statusText = error ? (
    <span className="text-crimson">{error}</span>
  ) : message ? (
    <span className="text-[var(--sage)]">{message}</span>
  ) : savedMeta.at ? (
    `Labeled by ${savedMeta.name || "a reviewer"} · ${formatDate(savedMeta.at)}`
  ) : (
    "Not yet labeled"
  )

  return (
    <form onSubmit={submit} className="overflow-hidden rounded-card border border-line-faint bg-card shadow-lift">
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-oat"
        aria-expanded={expanded}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-el bg-peach text-terra-deep">
            <ClipboardCheck size={17} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-extrabold text-espresso">Ground-truth labeler</span>
            <span className="block truncate text-xs font-semibold text-taupe">{statusText}</span>
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-3">
          {!expanded && (
            <span className="hidden text-xs font-bold text-terra-deep sm:inline">Open to label this record</span>
          )}
          {expanded ? <ChevronDown size={18} className="text-taupe" /> : <ChevronUp size={18} className="text-taupe" />}
        </span>
      </button>

      {expanded && (
        <>
          <div className="grid gap-4 border-t border-line-faint p-5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="field-label">Confirmed ASD</span>
              <Select value={confirmedAsd} onChange={setConfirmedAsd} options={TRI_STATE_OPTIONS} className="mt-2" />
            </label>
            <label className="block">
              <span className="field-label">Referral needed</span>
              <Select value={referralNeeded} onChange={setReferralNeeded} options={TRI_STATE_OPTIONS} className="mt-2" />
            </label>
            <label className="block">
              <span className="field-label">Severity level</span>
              <Select value={severityLevel} onChange={setSeverityLevel} options={SEVERITY_OPTIONS} className="mt-2" />
            </label>
            <label className="block">
              <span className="field-label">Instrument used</span>
              <span className="field h-11">
                <input
                  value={validatedInstrument}
                  onChange={(event) => setValidatedInstrument(event.target.value)}
                  placeholder="e.g. M-CHAT-R/F, ADOS-2"
                  className="field-input"
                />
              </span>
            </label>
            <label className="block sm:col-span-2 lg:col-span-4">
              <span className="field-label">Clinical notes</span>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={2}
                placeholder="Optional context for this assessment."
                className="mt-2 w-full resize-none rounded-el border-[1.5px] border-line bg-card px-4 py-3 text-sm text-espresso outline-none transition focus:border-terra"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-line-faint bg-oat px-5 py-3.5">
            <button type="button" onClick={() => setExpanded(false)} className="btn-secondary h-10">
              Close
            </button>
            <button type="submit" disabled={saving} className="btn-primary h-10 px-6">
              {saving ? "Saving..." : "Save & label record"}
            </button>
          </div>
        </>
      )}
    </form>
  )
}
