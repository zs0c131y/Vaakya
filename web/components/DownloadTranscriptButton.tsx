"use client"

import { Download } from "lucide-react"
import { useState } from "react"
import { formatTranscript, safeTranscriptFileName } from "@/lib/transcript"
import type { IsaaOutcome } from "@/lib/isaa"
import type { ScreeningAnalysis } from "@/lib/screening"

type TranscriptMessage = {
  role: "user" | "ai"
  content: string
  screening?: ScreeningAnalysis | null
}

type Transcript = {
  title?: string
  createdAt?: Date | number
  messages?: TranscriptMessage[]
  isaa?: { outcome?: Partial<IsaaOutcome> } | null
}

export default function DownloadTranscriptButton({
  transcriptId,
  transcript,
  deidentified = false,
}: {
  transcriptId: string
  transcript: Transcript
  deidentified?: boolean
}) {
  const [error, setError] = useState("")
  const [downloading, setDownloading] = useState(false)

  const download = async () => {
    setError("")
    setDownloading(true)
    try {
      const response = await fetch(`/api/dashboard/transcripts/${encodeURIComponent(transcriptId)}/audit`, { method: "POST" })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || "The export could not be recorded.")
    const html = formatTranscript(transcript, { deidentified })
    const blob = new Blob([html], { type: "text/html;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = safeTranscriptFileName(deidentified ? "vaakya-research-transcript" : transcript.title)
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "The export could not be recorded.")
    } finally {
      setDownloading(false)
    }
  }

  return <div className="flex flex-col items-end gap-1.5"><button type="button" onClick={download} disabled={downloading} className="btn-secondary disabled:opacity-60">
    {downloading ? "Preparing report…" : deidentified ? "Download research record" : "Download report"}
    <Download size={16} />
  </button>{error && <p role="alert" className="max-w-xs text-right text-xs text-crimson">{error}</p>}</div>
}
