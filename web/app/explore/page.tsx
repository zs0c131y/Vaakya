"use client"

import Link from "next/link"
import { startTransition, useCallback, useEffect, useRef, useState } from "react"
import { ArrowLeft, Mic, PanelLeftClose, PanelLeftOpen, Pencil, Play, Plus, Send, Sparkles, Square, Trash2 } from "lucide-react"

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

type Chat = {
  id: string
  title: string
  messages: Message[]
  createdAt: number
}

const starterPrompts = [
  "My child avoids eye contact with strangers.",
  "He repeats lines from cartoons during play.",
  "She gets very upset when routines change.",
]

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "ai",
  type: "text",
  status: "done",
  content: "Hey there! Tell me what you've noticed about your child's behavior and I'll help you make sense of it.",
}

export default function ExplorePage() {
  const [inputText, setInputText] = useState("")
  const [isRecording, setIsRecording] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [recordingDuration, setRecordingDuration] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [renamingChatId, setRenamingChatId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")

  const [chats, setChats] = useState<Chat[]>([
    { id: createId(), title: "New screening", messages: [{ ...WELCOME_MESSAGE, id: createId() }], createdAt: Date.now() },
  ])
  const [activeChatId, setActiveChatId] = useState(chats[0].id)

  const activeChat = chats.find((c) => c.id === activeChatId) ?? chats[0]
  const messages = activeChat?.messages ?? []
  const hasUserMessages = messages.some((m) => m.role === "user")
  const canSend = inputText.trim().length > 0 && !isRecording && !isLoading

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }

  useEffect(() => {
    inputRef.current?.focus()
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  useEffect(() => { scrollToBottom() }, [messages])

  useEffect(() => {
    const textarea = inputRef.current
    if (!textarea || isRecording) return
    textarea.style.height = "0px"
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`
  }, [inputText, isRecording])

  const updateChat = useCallback((chatId: string, updater: (chat: Chat) => Chat) => {
    setChats((prev) => prev.map((c) => (c.id === chatId ? updater(c) : c)))
  }, [])

  const appendAiChunk = useCallback((chatId: string, msgId: string, chunk: string, firstTokenMs?: number) => {
    startTransition(() => {
      updateChat(chatId, (c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === msgId
            ? { ...m, status: "streaming" as const, content: m.content + chunk, latency: { ...m.latency, firstTokenMs: m.latency?.firstTokenMs ?? firstTokenMs } }
            : m,
        ),
      }))
    })
  }, [updateChat])

  const finishAiMessage = useCallback((chatId: string, msgId: string, latency?: Message["latency"]) => {
    startTransition(() => {
      updateChat(chatId, (c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === msgId ? { ...m, status: "done" as const, latency: { ...m.latency, ...latency } } : m,
        ),
      }))
    })
  }, [updateChat])

  const failAiMessage = useCallback((chatId: string, msgId: string, content: string, latency?: Message["latency"]) => {
    startTransition(() => {
      updateChat(chatId, (c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === msgId ? { ...m, status: "done" as const, content: m.content || content, latency: { ...m.latency, ...latency } } : m,
        ),
      }))
    })
  }, [updateChat])

  const createNewChat = () => {
    const newChat: Chat = {
      id: createId(),
      title: "New screening",
      messages: [{ ...WELCOME_MESSAGE, id: createId() }],
      createdAt: Date.now(),
    }
    setChats((prev) => [newChat, ...prev])
    setActiveChatId(newChat.id)
    setInputText("")
    inputRef.current?.focus()
  }

  const deleteChat = (chatId: string) => {
    setChats((prev) => {
      const next = prev.filter((c) => c.id !== chatId)
      if (next.length === 0) {
        const fresh: Chat = { id: createId(), title: "New screening", messages: [{ ...WELCOME_MESSAGE, id: createId() }], createdAt: Date.now() }
        setActiveChatId(fresh.id)
        return [fresh]
      }
      if (chatId === activeChatId) setActiveChatId(next[0].id)
      return next
    })
  }

  const startRename = (chatId: string) => {
    const chat = chats.find((c) => c.id === chatId)
    if (!chat) return
    setRenamingChatId(chatId)
    setRenameValue(chat.title)
  }

  const confirmRename = () => {
    if (!renamingChatId) return
    const trimmed = renameValue.trim()
    if (trimmed) {
      setChats((prev) => prev.map((c) => (c.id === renamingChatId ? { ...c, title: trimmed } : c)))
    }
    setRenamingChatId(null)
    setRenameValue("")
  }

  const cancelRename = () => {
    setRenamingChatId(null)
    setRenameValue("")
  }

  const switchChat = (chatId: string) => {
    setActiveChatId(chatId)
    setSidebarOpen(false)
    inputRef.current?.focus()
  }

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return

    const userText = inputText.trim()
    const requestStartedAt = performance.now()
    let firstTokenMs: number | undefined
    const chatId = activeChatId
    const userMessageId = createId()
    const aiMessageId = createId()

    const userMessage: Message = { id: userMessageId, role: "user", type: "text", content: userText, status: "done" }
    const aiMessage: Message = { id: aiMessageId, role: "ai", type: "text", content: "", status: "streaming", latency: {} }

    updateChat(chatId, (c) => {
      const title = c.messages.some((m) => m.role === "user") ? c.title : userText.slice(0, 40) + (userText.length > 40 ? "..." : "")
      return { ...c, title, messages: [...c.messages, userMessage, aiMessage] }
    })

    setInputText("")
    setIsLoading(true)

    const history = messages
      .filter((m) => m.status === "done" && m.type === "text")
      .map((m) => ({ role: m.role === "ai" ? "assistant" : "user", content: m.content }))

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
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
      const readTimeout = setTimeout(() => { reader.cancel().catch(() => {}) }, 150000)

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
          appendAiChunk(chatId, aiMessageId, chunk, firstTokenMs)
        } catch (error) {
          console.warn("Error parsing stream chunk", error, payload)
        }
      }

      const processEventBlock = (block: string) => {
        const trimmed = block.trim()
        if (!trimmed) return
        if (trimmed.includes("data:")) {
          const payload = trimmed.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trimStart()).join("\n")
          processPayload(payload)
          return
        }
        trimmed.split("\n").map((l) => l.trim()).filter(Boolean).forEach(processPayload)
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
        if (tail) buffer += tail
        if (buffer.trim()) processEventBlock(buffer)
      } finally {
        clearTimeout(readTimeout)
      }

      finishAiMessage(chatId, aiMessageId, { firstTokenMs, totalMs: performance.now() - requestStartedAt })
    } catch (err: any) {
      failAiMessage(chatId, aiMessageId, err.message || "Cannot reach the Vaakya engine. Please try again.", { firstTokenMs, totalMs: performance.now() - requestStartedAt })
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend() }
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
      recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data) }
      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" })
        const audioUrl = URL.createObjectURL(audioBlob)
        const chatId = activeChatId
        updateChat(chatId, (c) => ({
          ...c,
          messages: [
            ...c.messages,
            { id: createId(), role: "user" as const, type: "audio" as const, content: "Audio recording", audioUrl, status: "done" as const },
            { id: createId(), role: "ai" as const, type: "text" as const, status: "done" as const, content: "Audio captured. Voice transcription isn't connected yet — type your observation for ISAA mapping." },
          ],
        }))
        stream.getTracks().forEach((track) => track.stop())
      }
      recorder.start()
      setIsRecording(true)
      setRecordingDuration(0)
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = setInterval(() => setRecordingDuration((prev) => prev + 1), 1000)
    } catch (error) {
      console.error("Error accessing microphone:", error)
      alert("Could not access your microphone.")
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") mediaRecorderRef.current.stop()
    setIsRecording(false)
    if (timerRef.current) clearInterval(timerRef.current)
  }

  const toggleRecording = () => { isRecording ? stopRecording() : startRecording() }
  const playAudio = (url?: string) => { if (url) new Audio(url).play() }
  const handlePromptSelect = (prompt: string) => { setInputText(prompt); window.requestAnimationFrame(() => inputRef.current?.focus()) }

  return (
    <div className="relative flex h-[100dvh] bg-canvas text-ink-body">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-mesh opacity-30" />

      {/* Sidebar overlay (mobile) */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-ink-strong/30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r transition-transform duration-200 lg:relative lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          borderColor: "var(--line-soft)",
          background: "rgba(255, 255, 255, 0.94)",
          backdropFilter: "blur(16px)",
        }}
      >
        <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: "var(--line-soft)" }}>
          <Link href="/" className="inline-flex items-center gap-2 text-ink-strong transition hover:text-brand">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-sm font-semibold text-white">V</span>
            <span className="font-display text-lg tracking-tight">Vaakya</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-lg transition hover:bg-ink-strong/5 lg:hidden"
          >
            <PanelLeftClose size={16} className="text-ink-muted" />
          </button>
        </div>

        <button
          type="button"
          onClick={createNewChat}
          className="mx-3 mt-3 inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-[13px] font-medium text-ink-body transition hover:border-brand/30 hover:bg-brand/5 hover:text-ink-strong"
          style={{ borderColor: "var(--line-soft)" }}
        >
          <Plus size={15} />
          New screening
        </button>

        <nav className="mt-2 flex-1 overflow-y-auto px-2 py-1">
          {chats.map((chat) => (
            <div
              key={chat.id}
              className={`group flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[13px] transition ${
                chat.id === activeChatId
                  ? "bg-brand/8 text-ink-strong font-medium"
                  : "text-ink-body hover:bg-ink-strong/4"
              }`}
              onClick={() => { if (renamingChatId !== chat.id) switchChat(chat.id) }}
            >
              <Sparkles size={14} className={chat.id === activeChatId ? "text-brand shrink-0" : "shrink-0 text-ink-muted/60"} />
              {renamingChatId === chat.id ? (
                <input
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmRename() } if (e.key === "Escape") cancelRename() }}
                  onBlur={confirmRename}
                  autoFocus
                  className="flex-1 bg-transparent text-[13px] outline-none focus:ring-0 placeholder:text-ink-muted/50"
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="flex-1 truncate">{chat.title}</span>
              )}
              <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100" style={renamingChatId === chat.id ? { opacity: 1 } : undefined}>
                {renamingChatId !== chat.id && (
                  <button
                    type="button"
                    aria-label="Rename"
                    onClick={(e) => { e.stopPropagation(); startRename(chat.id) }}
                    className="grid h-6 w-6 place-items-center rounded-md transition hover:bg-ink-strong/8 hover:text-ink-strong"
                  >
                    <Pencil size={12} />
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Delete"
                  onClick={(e) => { e.stopPropagation(); deleteChat(chat.id) }}
                  className="grid h-6 w-6 place-items-center rounded-md transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t px-4 py-3" style={{ borderColor: "var(--line-soft)" }}>
          <p className="text-[10px] leading-4 text-ink-muted/70">
            Screening support only. Not a diagnosis.
          </p>
        </div>
      </aside>

      {/* Main chat area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Header */}
        <header
          className="sticky top-0 z-20 flex shrink-0 items-center gap-2 border-b px-3 py-2"
          style={{
            borderColor: "var(--line-soft)",
            background: "rgba(255, 255, 255, 0.82)",
            backdropFilter: "blur(16px)",
          }}
        >
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="grid h-8 w-8 place-items-center rounded-lg transition hover:bg-ink-strong/5 lg:hidden"
          >
            <PanelLeftOpen size={17} className="text-ink-muted" />
          </button>

          <div className="flex-1 truncate">
            <p className="truncate font-display text-base text-ink-strong">{activeChat?.title ?? "New screening"}</p>
          </div>

          <div
            className="flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-brand"
            style={{ background: "rgba(14, 107, 100, 0.07)", border: "1px solid rgba(14, 107, 100, 0.12)" }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
            Live
          </div>
        </header>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 pb-28 pt-4 sm:px-6">
          <div className="mx-auto w-full max-w-2xl">
            {!hasUserMessages && (
              <div className="mb-5">
                <p className="font-display text-2xl text-ink-strong sm:text-[1.65rem]">What have you noticed?</p>
                <p className="mt-2 text-sm leading-6 text-ink-body/80">
                  Describe the behavior, setting, and frequency. Try a prompt below or type your own.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handlePromptSelect(prompt)}
                      className="rounded-full border bg-white/80 px-3 py-1.5 text-left text-xs leading-5 text-ink-body transition hover:border-brand/30 hover:bg-white hover:text-ink-strong"
                      style={{ borderColor: "var(--line-soft)" }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              {messages.map((message) => (
                <article key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 sm:max-w-[80%] ${message.role === "user" ? "rounded-br-md" : "rounded-bl-md"}`}
                    style={
                      message.role === "user"
                        ? { background: "linear-gradient(135deg, #0e6b64 0%, #0a4f4a 100%)", color: "#effaf8" }
                        : { background: "rgba(255, 255, 255, 0.85)", border: "1px solid var(--line-soft)" }
                    }
                  >
                    {message.role === "ai" && (
                      <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                        <Sparkles size={10} className="text-brand" />
                        Vaakya
                        {message.status === "streaming" && <span className="ml-1 text-brand">Streaming</span>}
                        {message.status === "done" && message.latency?.firstTokenMs && <span className="ml-1">{formatLatency(message.latency.firstTokenMs)}</span>}
                      </div>
                    )}

                    {message.type === "text" ? (
                      <div className="whitespace-pre-wrap text-[14px] leading-[1.65]">
                        {message.content || (message.status === "streaming" ? "Thinking..." : "")}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          aria-label="Play audio"
                          onClick={() => playAudio(message.audioUrl)}
                          className="grid h-8 w-8 place-items-center rounded-full border bg-white/80 text-ink-strong transition hover:bg-white"
                          style={{ borderColor: "var(--line-soft)" }}
                        >
                          <Play size={13} fill="currentColor" className="ml-0.5" />
                        </button>
                        <span className="text-sm">Play recording</span>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>

            <div ref={bottomRef} />
          </div>
        </div>

        {/* Input area */}
        <footer
          className="fixed bottom-0 right-0 z-30 lg:relative"
          style={{
            background: "linear-gradient(to top, var(--bg-canvas) 80%, transparent)",
            width: "auto",
            left: "0",
          }}
        >
          <div className="mx-auto w-full max-w-2xl px-4 pb-4 pt-3 sm:px-6">
            <div
              className="flex items-end gap-2 rounded-2xl bg-white/90 px-3 py-2"
              style={{ boxShadow: "0 4px 24px -10px rgba(17, 28, 46, 0.14)" }}
            >
              <div className="flex-1 py-0.5">
                {isRecording ? (
                  <div className="flex h-8 items-center gap-2 text-sm font-medium text-red-700">
                    <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse" />
                    Recording... {formatTime(recordingDuration)}
                  </div>
                ) : (
                  <textarea
                    ref={inputRef}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Describe what you've noticed..."
                    className="max-h-28 min-h-[28px] w-full resize-none bg-transparent text-[14px] leading-[1.6] text-ink-strong outline-none placeholder:text-ink-muted/60 focus:outline-none focus:ring-0 focus:border-0"
                    rows={1}
                  />
                )}
              </div>

              <button
                type="button"
                aria-label={isRecording ? "Stop recording" : "Start recording"}
                onClick={toggleRecording}
                disabled={isLoading && !isRecording}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-xl transition"
                style={{
                  border: `1px solid ${isRecording ? "rgba(185, 28, 28, 0.3)" : "var(--line-soft)"}`,
                  background: isRecording ? "#b91c1c" : "transparent",
                  color: isRecording ? "#fff" : "var(--ink-muted)",
                  opacity: isLoading && !isRecording ? 0.4 : 1,
                }}
              >
                {isRecording ? <Square size={12} fill="currentColor" /> : <Mic size={15} />}
              </button>

              <button
                type="button"
                onClick={handleSend}
                disabled={!canSend}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-white transition"
                style={{
                  background: canSend ? "linear-gradient(135deg, #0e6b64 0%, #0a4f4a 100%)" : "var(--bg-muted)",
                  opacity: canSend ? 1 : 0.5,
                }}
              >
                <Send size={14} className="translate-x-[0.5px] -translate-y-[0.5px]" />
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}