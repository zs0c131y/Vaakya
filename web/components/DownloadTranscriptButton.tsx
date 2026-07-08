"use client"

import { Download } from "lucide-react"
import { formatTranscript, safeTranscriptFileName } from "@/lib/transcript"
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
}

export default function DownloadTranscriptButton({
  transcript,
  deidentified = false,
}: {
  transcript: Transcript
  deidentified?: boolean
}) {
  const download = () => {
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
  }

  return (
    <button type="button" onClick={download} className="btn-secondary">
      {deidentified ? "Download research transcript" : "Download transcript"}
      <Download size={16} />
    </button>
  )
}
