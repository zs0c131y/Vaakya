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

export default function DownloadTranscriptButton({ transcript }: { transcript: Transcript }) {
  const download = () => {
    const text = formatTranscript(transcript)
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = safeTranscriptFileName(transcript.title)
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <button type="button" onClick={download} className="btn-secondary rounded-lg">
      Download transcript
      <Download size={16} />
    </button>
  )
}
