"use client"

import Link from "next/link"
import { startTransition, useEffect, useRef, useState } from "react"
import { ArrowLeft, Mic, Play, Send, Sparkles, Square } from "lucide-react"

type Message = {
  id: string
  role: "user" | "ai"
  type: "text" | "audio"
  content: string
  audioUrl?: string
  status?: "streaming" | "done"
  latency?: {
    firstTokenMs?: number
    totalMs?: number
  }
}

const starterPrompts = [
  "My child avoids eye contact when unfamiliar people speak to them.",
  "He repeats the same line from cartoons during play and struggles to answer direct questions.",
  "She becomes very upset when the routine changes, especially before school.",
]

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

export default function ExplorePage() {
  const [inputText, setInputText] = useState("")
  const [isRecording, setIsRecording] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [recordingDuration, setRecordingDuration] = useState(0)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: createId(),
      role: "ai",
      type: "text",
      status: "done",
      content:
        "Describe the behavior, where it happens, and how often you notice it. I will map the observation to ISAA-relevant patterns and explain the reasoning clearly.",
    },
  ])

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const hasUserMessages = messages.some((message) => message.role === "user")
  const canSend = inputText.trim().length > 0 && !isRecording && !isLoading

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }

  useEffect(() => {
    inputRef.current?.focus()
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    const textarea = inputRef.current
    if (!textarea || isRecording) return

    textarea.style.height = "0px"
    textarea.style.height = `${Math.min(textarea.scrollHeight, 144)}px`
  }, [inputText, isRecording])

  const appendAiChunk = (id: string, chunk: string, firstTokenMs?: number) => {
    startTransition(() => {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === id
            ? {
                ...message,
                status: "streaming",
                content: message.content + chunk,
                latency: {
                  ...message.latency,
                  firstTokenMs: message.latency?.firstTokenMs ?? firstTokenMs,
                },
              }
            : message,
        ),
      )
    })
  }

  const finishAiMessage = (id: string, latency?: Message["latency"]) => {
    startTransition(() => {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === id
            ? {
                ...message,
                status: "done",
                latency: {
                  ...message.latency,
                  ...latency,
                },
              }
            : message,
        ),
      )
    })
  }

  const failAiMessage = (id: string, content: string, latency?: Message["latency"]) => {
    startTransition(() => {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === id
            ? {
                ...message,
                status: "done",
                content: message.content || content,
                latency: {
                  ...message.latency,
                  ...latency,
                },
              }
            : message,
        ),
      )
    })
  }

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return

    const userText = inputText.trim()
    const requestStartedAt = performance.now()
    let firstTokenMs: number | undefined

    const userMessageId = createId()
    const aiMessageId = createId()

    setMessages((prev) => [
      ...prev,
      { id: userMessageId, role: "user", type: "text", content: userText, status: "done" },
      { id: aiMessageId, role: "ai", type: "text", content: "", status: "streaming", latency: {} },
    ])

    setInputText("")
    setIsLoading(true)

    // Snapshot history before the new messages are added to state
    const history = messages
      .filter((m) => m.status === "done" && m.type === "text")
      .map((m) => ({ role: m.role === "ai" ? "assistant" : "user", content: m.content }))

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        cache: "no-store",
        body: JSON.stringify({ message: userText, history }),
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(errorData.error || "Network error")
      }

      if (!res.body) throw new Error("No response body")

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""
      const readTimeout = setTimeout(() => {
        reader.cancel().catch(() => {})
      }, 150000)

      const processPayload = (rawPayload: string) => {
        const payload = rawPayload.trim()
        if (!payload || payload === "[DONE]") return

        try {
          const parsed = JSON.parse(payload)
          const chunk = parsed.message?.content
          if (!chunk) return

          if (firstTokenMs === undefined) {
            firstTokenMs = performance.now() - requestStartedAt
            setIsLoading(false)
          }

          appendAiChunk(aiMessageId, chunk, firstTokenMs)
        } catch (error) {
          console.warn("Error parsing stream chunk", error, payload)
        }
      }

      const processEventBlock = (block: string) => {
        const trimmed = block.trim()
        if (!trimmed) return

        if (trimmed.includes("data:")) {
          const payload = trimmed
            .split("\n")
            .map((line) => line.trim())
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.slice(5).trimStart())
            .join("\n")

          processPayload(payload)
          return
        }

        trimmed
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .forEach(processPayload)
      }

      try {
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          if (!value) continue

          buffer += decoder.decode(value, { stream: true })
          const events = buffer.split("\n\n")
          buffer = events.pop() || ""
          events.forEach(processEventBlock)
        }

        const tail = decoder.decode()
        if (tail) {
          buffer += tail
        }

        if (buffer.trim()) {
          processEventBlock(buffer)
        }
      } finally {
        clearTimeout(readTimeout)
      }

      finishAiMessage(aiMessageId, {
        firstTokenMs,
        totalMs: performance.now() - requestStartedAt,
      })
    } catch (err: any) {
      failAiMessage(
        aiMessageId,
        err.message || "I cannot reach the local Vaakya engine right now. Please confirm Ollama is running.",
        {
          firstTokenMs,
          totalMs: performance.now() - requestStartedAt,
        },
      )
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s < 10 ? "0" : ""}${s}`
  }

  const formatLatency = (ms?: number) => {
    if (typeof ms !== "number") return ""
    if (ms < 1000) return `${Math.round(ms)}ms`
    return `${(ms / 1000).toFixed(1)}s`
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      mediaRecorderRef.current = recorder
      audioChunksRef.current = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" })
        const audioUrl = URL.createObjectURL(audioBlob)

        setMessages((prev) => [
          ...prev,
          { id: createId(), role: "user", type: "audio", content: "Audio recording", audioUrl, status: "done" },
          {
            id: createId(),
            role: "ai",
            type: "text",
            status: "done",
            content:
              "Audio was captured locally. Voice transcription is not connected yet, so type the observation if you want ISAA mapping.",
          },
        ])

        stream.getTracks().forEach((track) => track.stop())
      }

      recorder.start()
      setIsRecording(true)
      setRecordingDuration(0)
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = setInterval(() => setRecordingDuration((prev) => prev + 1), 1000)
    } catch (error) {
      console.error("Error accessing microphone:", error)
      alert("Could not access your microphone. Please check browser permissions.")
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop()
    }
    setIsRecording(false)
    if (timerRef.current) clearInterval(timerRef.current)
  }

  const toggleRecording = () => {
    if (isRecording) stopRecording()
    else startRecording()
  }

  const playAudio = (url?: string) => {
    if (url) new Audio(url).play()
  }

  const handlePromptSelect = (prompt: string) => {
    setInputText(prompt)
    window.requestAnimationFrame(() => inputRef.current?.focus())
  }

  return (
    <div className="relative min-h-[100dvh] bg-canvas text-ink-body">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-mesh opacity-55" />

      <header
        className="sticky top-0 z-20 border-b"
        style={{
          borderColor: "var(--line-soft)",
          background: "rgba(246, 244, 238, 0.88)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border bg-white/90 px-3.5 text-sm font-semibold text-ink-body transition hover:bg-white hover:text-ink-strong"
            style={{ borderColor: "var(--line-soft)" }}
          >
            <ArrowLeft size={15} />
            Back
          </Link>

          <div className="min-w-0 flex-1">
            <p className="font-display text-[1.5rem] leading-none text-ink-strong sm:text-[1.7rem]">Vaakya Assistant</p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-ink-muted">Streaming support, locally aligned</p>
          </div>

          <div
            className="rounded-full border bg-white/88 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-brand sm:text-[11px]"
            style={{ borderColor: "var(--line-soft)" }}
          >
            Online
          </div>
        </div>
      </header>

      <main className="px-4 pb-36 pt-5 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          <section className="rounded-[24px] border bg-white/74 p-4 sm:p-5" style={{ borderColor: "var(--line-soft)" }}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">Vaakya AI</p>
            <h1 className="mt-2 text-[1.9rem] leading-none text-ink-strong">Describe what you observed.</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-body">
              Keep it simple. Mention the behavior, the setting, and how often it happens. Responses stream live as the assistant processes the observation.
            </p>

            {!hasUserMessages && (
              <div className="mt-4 flex flex-wrap gap-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handlePromptSelect(prompt)}
                    className="rounded-full border bg-white px-3 py-2 text-left text-sm leading-5 text-ink-body transition hover:text-ink-strong"
                    style={{ borderColor: "var(--line-soft)" }}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-[24px] border bg-white/58 p-3 sm:p-4" style={{ borderColor: "var(--line-soft)" }}>
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Conversation</p>
              <p className="text-xs text-ink-muted">{isLoading ? "Streaming reply..." : "Ready"}</p>
            </div>

            <div className="space-y-3">
              {messages.map((message) => (
                <article key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className="max-w-[92%] rounded-[22px] px-4 py-3 sm:max-w-[78%]"
                  style={
                    message.role === "user"
                      ? {
                          background: "linear-gradient(135deg, #0e6b64 0%, #0a4f4a 100%)",
                          color: "#effaf8",
                        }
                      : {
                          background: "rgba(255, 255, 255, 0.92)",
                          color: "var(--ink-strong)",
                          border: "1px solid var(--line-soft)",
                        }
                  }
                >
                  {message.role === "ai" && (
                    <div className="mb-2 flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkles size={12} className="text-brand" />
                        Vaakya AI
                      </span>
                      <span>
                        {message.status === "streaming"
                          ? "Streaming"
                          : message.latency?.firstTokenMs
                            ? `First token ${formatLatency(message.latency.firstTokenMs)}`
                            : ""}
                      </span>
                    </div>
                  )}

                  {message.type === "text" ? (
                    <div className="whitespace-pre-wrap text-sm leading-6 sm:text-[15px]">
                      {message.content || (message.status === "streaming" ? "Thinking..." : "")}
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        aria-label="Play audio"
                        onClick={() => playAudio(message.audioUrl)}
                        className="grid h-9 w-9 place-items-center rounded-full border bg-white/80 text-ink-strong transition hover:bg-white"
                        style={{ borderColor: "var(--line-soft)" }}
                      >
                        <Play size={14} fill="currentColor" className="ml-0.5" />
                      </button>
                      <span className="text-sm">Play recording</span>
                    </div>
                  )}
                </div>
                </article>
              ))}
            </div>

            <div ref={bottomRef} />
          </section>
        </div>
      </main>

      <footer
        className="fixed inset-x-0 bottom-0 z-30 border-t"
        style={{
          borderColor: "var(--line-soft)",
          background: "rgba(246, 244, 238, 0.92)",
          backdropFilter: "blur(14px)",
        }}
      >
        <div className="mx-auto w-full max-w-3xl px-4 py-3 sm:px-6">
          <div className="rounded-[24px] border bg-white/96 p-2.5" style={{ borderColor: "var(--line-soft)" }}>
            <div className="flex items-end gap-2">
              <div className="flex-1 rounded-[18px] bg-canvas/60 px-3 py-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                    {isRecording ? "Listening" : "Observation"}
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    {isRecording ? formatTime(recordingDuration) : isLoading ? "Live reply in progress" : "Enter to send"}
                  </span>
                </div>

                {isRecording ? (
                  <div className="mt-2 flex h-[30px] items-center gap-2 text-sm font-medium text-red-700">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-pulse" />
                    Recording voice note...
                  </div>
                ) : (
                  <textarea
                    ref={inputRef}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Describe the behavior, context, and frequency..."
                    className="mt-1 max-h-36 min-h-[30px] w-full resize-none bg-transparent py-0.5 text-[15px] leading-6 text-ink-strong outline-none placeholder:text-ink-muted/75 focus:outline-none focus-visible:outline-none"
                    rows={1}
                  />
                )}
              </div>

              <button
                type="button"
                aria-label={isRecording ? "Stop recording" : "Start recording"}
                onClick={toggleRecording}
                disabled={isLoading && !isRecording}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border transition"
                style={{
                  borderColor: isRecording ? "rgba(185, 28, 28, 0.3)" : "var(--line-soft)",
                  background: isRecording ? "#b91c1c" : "rgba(246, 244, 238, 0.9)",
                  color: isRecording ? "#fff" : "var(--ink-strong)",
                  opacity: isLoading && !isRecording ? 0.5 : 1,
                }}
              >
                {isRecording ? <Square size={14} fill="currentColor" /> : <Mic size={17} />}
              </button>

              <button
                type="button"
                onClick={handleSend}
                disabled={!canSend}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white transition"
                style={{
                  background: "linear-gradient(135deg, #0e6b64 0%, #0a4f4a 100%)",
                  opacity: canSend ? 1 : 0.35,
                }}
              >
                <Send size={16} className="translate-x-[1px] -translate-y-[1px]" />
              </button>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-3 px-1 text-[11px] text-ink-muted">
            <span>Vaakya supports screening conversations. It does not provide a medical diagnosis.</span>
            <span className="hidden sm:inline">{isLoading ? "Response is streaming live" : "Shift + Enter adds a new line"}</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
