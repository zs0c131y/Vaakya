"use client"

import Link from "next/link"
import { startTransition, useCallback, useEffect, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import {
  AlertCircle,
  ArrowLeft,
  AudioLines,
  Brain,
  Download,
  MessageCircleHeart,
  Mic,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react"
import type { ScreeningAnalysis } from "@/lib/screening"

// ─── Types ────────────────────────────────────────────────────────────────────

type Message = {
  id: string
  role: "user" | "ai"
  type: "text"
  content: string
  status?: "streaming" | "done" | "error"
  screening?: ScreeningAnalysis
}

type Chat = {
  id: string
  title: string
  messages: Message[]
  createdAt: number
}

type ApiChatMessage = { role: "user" | "assistant"; content: string }

// ─── Constants ────────────────────────────────────────────────────────────────

const STORAGE_KEY = "vaakya-chats"
const ACTIVE_KEY = "vaakya-active"
const isServer = typeof window === "undefined"

const starterPrompts = [
  { icon: MessageCircleHeart, text: "My child avoids eye contact with people." },
  { icon: AudioLines, text: "He repeats lines from cartoons during play." },
  { icon: Brain, text: "She gets very upset when any routine changes." },
  { icon: Sparkles, text: "He lines up toys instead of playing with them." },
]

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "ai",
  type: "text",
  status: "done",
  content: "Hey there! Tell me what you've noticed about your child's behavior and I'll help you make sense of it.",
}

const recommendationLabel: Record<ScreeningAnalysis["score"]["recommendation"], string> = {
  continue_observing: "Continue observing",
  monitor_and_discuss: "Monitor and discuss",
  developmental_check: "Developmental check",
  prompt_referral: "Prompt referral",
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s < 10 ? "0" : ""}${s}`
}

function freshChat(): Chat {
  return {
    id: createId(),
    title: "New screening",
    messages: [{ ...WELCOME_MESSAGE, id: createId() }],
    createdAt: Date.now(),
  }
}

function loadChats(): Chat[] {
  if (isServer) return [freshChat()]
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : []
  } catch {
    return []
  }
}

// ─── Streaming dots indicator ──────────────────────────────────────────────

function ThinkingDots() {
  return (
    <span className="inline-flex items-center gap-1 py-0.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-40"
          style={{
            animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
          }}
        />
      ))}
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40% { transform: translateY(-4px); opacity: 1; }
        }
      `}</style>
    </span>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ExplorePage() {
  const [mounted, setMounted] = useState(false)
  const [inputText, setInputText] = useState("")
  const [isRecording, setIsRecording] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [recordingDuration, setRecordingDuration] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [renamingChatId, setRenamingChatId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [chats, setChats] = useState<Chat[]>([])
  const [activeChatId, setActiveChatId] = useState<string>("")

  const activeChat = chats.find((c) => c.id === activeChatId) ?? chats[0]
  const messages = activeChat?.messages ?? []
  const hasUserMessages = messages.some((m) => m.role === "user")
  const canSend = inputText.trim().length > 0 && !isRecording && !isLoading
  const classifierRecordCount = chats.reduce(
    (count, chat) => count + chat.messages.filter((message) => message.screening?.classifier_record).length,
    0,
  )

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const titleGeneratedRef = useRef<Set<string>>(new Set())

  // ── Persistence ──────────────────────────────────────────────────────────

  useEffect(() => {
    const stored = loadChats()
    const chat = freshChat()
    setChats([chat, ...stored])
    setActiveChatId(chat.id)
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(chats)) } catch { /* quota */ }
  }, [chats, mounted])

  useEffect(() => {
    if (!mounted || !activeChatId) return
    try { localStorage.setItem(ACTIVE_KEY, activeChatId) } catch { /* quota */ }
  }, [activeChatId, mounted])

  useEffect(() => { if (mounted) inputRef.current?.focus() }, [mounted])
  useEffect(() => { return () => { if (timerRef.current) clearInterval(timerRef.current) } }, [])
  useEffect(() => { bottomRef.current?.scrollIntoView({ block: "end" }) }, [messages])

  useEffect(() => {
    const textarea = inputRef.current
    if (!textarea || isRecording) return
    textarea.style.height = "0px"
    textarea.style.height = `${Math.min(textarea.scrollHeight, 144)}px`
  }, [inputText, isRecording])

  // ── Chat mutations ────────────────────────────────────────────────────────

  const updateChat = useCallback((chatId: string, updater: (c: Chat) => Chat) => {
    setChats((prev) => prev.map((c) => (c.id === chatId ? updater(c) : c)))
  }, [])

  const appendAiChunk = useCallback((chatId: string, msgId: string, chunk: string) => {
    startTransition(() => {
      updateChat(chatId, (c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === msgId ? { ...m, status: "streaming" as const, content: m.content + chunk } : m,
        ),
      }))
    })
  }, [updateChat])

  const finishAiMessage = useCallback((chatId: string, msgId: string) => {
    startTransition(() => {
      updateChat(chatId, (c) => ({
        ...c,
        messages: c.messages.map((m) => (m.id === msgId ? { ...m, status: "done" as const } : m)),
      }))
    })
  }, [updateChat])

  const failAiMessage = useCallback((chatId: string, msgId: string, content: string) => {
    startTransition(() => {
      updateChat(chatId, (c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === msgId ? { ...m, status: "error" as const, content: m.content || content } : m,
        ),
      }))
    })
  }, [updateChat])

  const attachScreening = useCallback((chatId: string, msgId: string, screening: ScreeningAnalysis) => {
    startTransition(() => {
      updateChat(chatId, (c) => ({
        ...c,
        messages: c.messages.map((m) => (m.id === msgId ? { ...m, screening } : m)),
      }))
    })
  }, [updateChat])

  const latestScreeningForChat = useCallback((chatId: string, excludeMessageId?: string) => {
    const chat = chats.find((c) => c.id === chatId)
    if (!chat) return null
    return [...chat.messages]
      .reverse()
      .find((message) => message.id !== excludeMessageId && message.screening)
      ?.screening ?? null
  }, [chats])

  const analyzeAndAttachScreening = useCallback(async (args: {
    chatId: string
    aiMsgId: string
    latestUserMessage: string
    latestAssistantReply: string
    history: ApiChatMessage[]
    source: "typed" | "voice"
  }) => {
    const chat = chats.find((c) => c.id === args.chatId)
    const previousAnalysis = latestScreeningForChat(args.chatId, args.aiMsgId)
    try {
      const res = await fetch("/api/screening/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          chatId: args.chatId,
          chatTitle: chat?.title || "New screening",
          messageId: args.aiMsgId,
          history: args.history,
          latestUserMessage: args.latestUserMessage,
          latestAssistantReply: args.latestAssistantReply,
          source: args.source,
          previousAnalysis,
        }),
      })
      if (!res.ok) return
      const screening = (await res.json()) as ScreeningAnalysis
      attachScreening(args.chatId, args.aiMsgId, screening)
    } catch {
      // Structured scoring is useful for research capture, but chat should not fail if it is unavailable.
    }
  }, [attachScreening, chats, latestScreeningForChat])

  // ── Title generation ──────────────────────────────────────────────────────
  // Skip pure greetings — wait for a message with actual behavioral content.
  // Keep trying on each exchange until a real title is generated.

  const GREETING_RE = /^(hi|hello|hey|hiya|yo|sup|good\s+\w+|howdy|greetings|what'?s?\s+up|namaste)[\s!?.]*$/i

  const generateTitle = useCallback(async (chatId: string, userText: string, aiText: string) => {
    if (titleGeneratedRef.current.has(chatId)) return
    const trimmed = userText.trim()
    if (trimmed.length < 18 || GREETING_RE.test(trimmed)) return  // not enough content yet
    titleGeneratedRef.current.add(chatId)
    try {
      const res = await fetch("/api/chat/title", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstMessage: userText, firstReply: aiText }),
      })
      if (!res.ok) return
      const data = await res.json()
      if (data.title && data.title !== "New screening") {
        setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, title: data.title } : c)))
      }
    } catch { /* non-critical */ }
  }, [])

  // ── SSE stream reader ─────────────────────────────────────────────────────

  async function readStream(
    res: Response,
    onChunk: (chunk: string) => void,
  ): Promise<string> {
    if (!res.body) throw new Error("No response body")
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ""
    let full = ""
    const timeout = setTimeout(() => reader.cancel().catch(() => {}), 150_000)

    const processPayload = (raw: string) => {
      const p = raw.trim()
      if (!p || p === "[DONE]") return
      try {
        const parsed = JSON.parse(p)
        const chunk = parsed.message?.content
        if (!chunk) return
        full += chunk
        onChunk(chunk)
      } catch { /* skip */ }
    }

    const processBlock = (block: string) => {
      const trimmed = block.trim()
      if (!trimmed) return
      if (trimmed.includes("data:")) {
        trimmed.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).trimStart()).forEach(processPayload)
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
        events.forEach(processBlock)
      }
      const tail = decoder.decode()
      if (tail) buffer += tail
      if (buffer.trim()) processBlock(buffer)
    } finally {
      clearTimeout(timeout)
    }
    return full
  }

  // ── Send message ──────────────────────────────────────────────────────────

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim()
    if (!text || isLoading) return

    const chatId = activeChatId
    const userMsgId = createId()
    const aiMsgId = createId()

    const userMsg: Message = { id: userMsgId, role: "user", type: "text", content: text, status: "done" }
    const aiMsg: Message = { id: aiMsgId, role: "ai", type: "text", content: "", status: "streaming" }

    updateChat(chatId, (c) => {
      const isFirst = !c.messages.some((m) => m.role === "user")
      return {
        ...c,
        title: isFirst ? text.slice(0, 42) + (text.length > 42 ? "…" : "") : c.title,
        messages: [...c.messages, userMsg, aiMsg],
      }
    })

    setInputText("")
    setIsLoading(true)

    const history: ApiChatMessage[] = messages
      .filter((m) => m.status === "done" && m.type === "text")
      .map((m) => ({ role: m.role === "ai" ? "assistant" : "user", content: m.content }))

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        cache: "no-store",
        body: JSON.stringify({ message: text, history }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || "Network error")
      }

      setIsLoading(false)
      const full = await readStream(res, (chunk) => {
        setIsLoading(false)
        appendAiChunk(chatId, aiMsgId, chunk)
      })

      finishAiMessage(chatId, aiMsgId)
      if (full) {
        analyzeAndAttachScreening({
          chatId,
          aiMsgId,
          latestUserMessage: text,
          latestAssistantReply: full,
          history,
          source: "typed",
        })
      }
      // Try to generate a title on every exchange until we have one with real content
      if (full) generateTitle(chatId, text, full)
    } catch (err: any) {
      failAiMessage(chatId, aiMsgId, err.message || "Cannot reach the Vaakya engine. Please try again.")
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  // ── Retry ─────────────────────────────────────────────────────────────────

  const handleRetry = async (messageId: string) => {
    const chat = chats.find((c) => c.id === activeChatId)
    if (!chat) return
    const msgIndex = chat.messages.findIndex((m) => m.id === messageId)
    if (msgIndex < 1) return
    const userMsg = chat.messages[msgIndex - 1]
    if (!userMsg || userMsg.role !== "user") return

    updateChat(activeChatId, (c) => ({
      ...c,
      messages: c.messages.map((m) =>
        m.id === messageId ? { ...m, status: "streaming" as const, content: "" } : m,
      ),
    }))
    setIsLoading(true)

    const history: ApiChatMessage[] = messages
      .filter((m) => m.status === "done" && m.type === "text" && m.id !== messageId)
      .map((m) => ({ role: m.role === "ai" ? "assistant" : "user", content: m.content }))

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        cache: "no-store",
        body: JSON.stringify({ message: userMsg.content, history }),
      })
      if (!res.ok) throw new Error("Network error")
      const full = await readStream(res, (chunk) => appendAiChunk(activeChatId, messageId, chunk))
      finishAiMessage(activeChatId, messageId)
      if (full) {
        analyzeAndAttachScreening({
          chatId: activeChatId,
          aiMsgId: messageId,
          latestUserMessage: userMsg.content,
          latestAssistantReply: full,
          history,
          source: "typed",
        })
      }
    } catch (err: any) {
      failAiMessage(activeChatId, messageId, err.message || "Failed to get a response.")
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  // ── Keyboard ──────────────────────────────────────────────────────────────

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  // ── Voice recording ───────────────────────────────────────────────────────

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      mediaRecorderRef.current = recorder
      audioChunksRef.current = []

      recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data) }

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" })
        const chatId = activeChatId
        const userMsgId = createId()
        const aiMsgId = createId()

        updateChat(chatId, (c) => ({
          ...c,
          messages: [
            ...c.messages,
            { id: userMsgId, role: "user" as const, type: "text" as const, content: "Transcribing…", status: "streaming" as const },
            { id: aiMsgId, role: "ai" as const, type: "text" as const, content: "", status: "streaming" as const },
          ],
        }))

        stream.getTracks().forEach((t) => t.stop())

        try {
          const form = new FormData()
          form.append("file", audioBlob, "recording.webm")
          const txRes = await fetch("/api/chat/transcribe", { method: "POST", body: form })
          const txData = await txRes.json()

          if (!txRes.ok || !txData.text) {
            const errMsg = txData.error || "Could not transcribe audio. Please type your message."
            updateChat(chatId, (c) => ({
              ...c,
              messages: c.messages
                .map((m) => m.id === userMsgId ? { ...m, content: errMsg, status: "error" as const } : m)
                .filter((m) => m.id !== aiMsgId),
            }))
            return
          }

          const transcribed = txData.text
          updateChat(chatId, (c) => ({
            ...c,
            messages: c.messages.map((m) =>
              m.id === userMsgId ? { ...m, content: transcribed, status: "done" as const } : m,
            ),
          }))

          const history: ApiChatMessage[] = messages
            .filter((m) => m.status === "done" && m.type === "text")
            .map((m) => ({ role: m.role === "ai" ? "assistant" : "user", content: m.content }))

          const chatRes = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
            cache: "no-store",
            body: JSON.stringify({ message: transcribed, history }),
          })
          if (!chatRes.ok) throw new Error("Network error")

          const full = await readStream(chatRes, (chunk) => appendAiChunk(chatId, aiMsgId, chunk))
          finishAiMessage(chatId, aiMsgId)
          if (full) {
            analyzeAndAttachScreening({
              chatId,
              aiMsgId,
              latestUserMessage: transcribed,
              latestAssistantReply: full,
              history,
              source: "voice",
            })
          }
          if (full) generateTitle(chatId, transcribed, full)
        } catch (err: any) {
          failAiMessage(chatId, aiMsgId, err.message || "Failed to get a response.")
          updateChat(chatId, (c) => ({
            ...c,
            messages: c.messages.map((m) =>
              m.id === userMsgId && m.status === "streaming" ? { ...m, status: "done" as const } : m,
            ),
          }))
        }
      }

      recorder.start()
      setIsRecording(true)
      setRecordingDuration(0)
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = setInterval(() => setRecordingDuration((p) => p + 1), 1000)
    } catch {
      alert("Could not access your microphone.")
    }
  }

  const stopRecording = () => {
    mediaRecorderRef.current?.stop()
    setIsRecording(false)
    if (timerRef.current) clearInterval(timerRef.current)
  }

  // ── Chat list actions ─────────────────────────────────────────────────────

  const createNewChat = () => {
    const chat = freshChat()
    setChats((prev) => [chat, ...prev])
    setActiveChatId(chat.id)
    setInputText("")
    setSidebarOpen(false)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  const exportClassifierRecords = () => {
    const records = chats.flatMap((chat) =>
      chat.messages
        .filter((message) => message.screening?.classifier_record)
        .map((message) => ({
          chat_id: chat.id,
          chat_title: chat.title,
          message_id: message.id,
          ...message.screening!.classifier_record,
        })),
    )
    if (records.length === 0) return

    const jsonl = records.map((record) => JSON.stringify(record)).join("\n")
    const blob = new Blob([jsonl], { type: "application/x-ndjson" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `vaakya-classifier-records-${new Date().toISOString().slice(0, 10)}.jsonl`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const deleteChat = (chatId: string) => {
    setChats((prev) => {
      const next = prev.filter((c) => c.id !== chatId)
      if (next.length === 0) {
        const chat = freshChat()
        setActiveChatId(chat.id)
        return [chat]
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
    if (trimmed) setChats((prev) => prev.map((c) => (c.id === renamingChatId ? { ...c, title: trimmed } : c)))
    setRenamingChatId(null)
    setRenameValue("")
  }

  const switchChat = (chatId: string) => {
    setActiveChatId(chatId)
    setSidebarOpen(false)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  // ── Loading skeleton ──────────────────────────────────────────────────────

  if (!mounted) {
    return (
      <div className="flex h-[100dvh] items-center justify-center" style={{ background: "#0b1120" }}>
        <div className="flex flex-col items-center gap-4">
          <div
            className="grid h-12 w-12 place-items-center rounded-2xl"
            style={{ background: "linear-gradient(135deg, #0e6b64 0%, #22c9b5 100%)" }}
          >
            <Sparkles size={22} className="animate-pulse text-white" />
          </div>
          <p className="text-sm font-medium" style={{ color: "rgba(100,116,139,0.8)" }}>
            Loading Vaakya…
          </p>
        </div>
      </div>
    )
  }

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <div className="flex h-[100dvh] overflow-hidden" style={{ background: "#0b1120" }}>
      {/* ── Sidebar overlay (mobile) ──────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ background: "rgba(0,0,0,0.6)" }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ───────────────────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col transition-transform duration-200 lg:relative lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ background: "#0d1526", borderRight: "1px solid rgba(255,255,255,0.07)" }}
      >
        {/* Sidebar header */}
        <div
          className="flex items-center justify-between px-4 py-4"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
        >
          <Link href="/" className="flex items-center gap-2.5 transition hover:opacity-80">
            <div
              className="grid h-8 w-8 place-items-center rounded-xl text-sm font-bold text-white"
              style={{ background: "linear-gradient(135deg, #0e6b64 0%, #22c9b5 100%)" }}
            >
              V
            </div>
            <span className="font-display text-lg leading-none tracking-tight text-white">Vaakya</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-lg transition hover:bg-white/8 lg:hidden"
            style={{ color: "rgba(100,116,139,0.8)" }}
          >
            <X size={16} />
          </button>
        </div>

        {/* New chat button */}
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={createNewChat}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition"
            style={{
              background: "rgba(14,107,100,0.12)",
              border: "1px solid rgba(14,107,100,0.2)",
              color: "#6ee7b7",
            }}
          >
            <Plus size={15} />
            New screening
          </button>
        </div>

        {/* Chat list */}
        <nav className="mt-3 flex-1 overflow-y-auto px-2 pb-2">
          <p
            className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.16em]"
            style={{ color: "rgba(71,85,105,0.8)" }}
          >
            Recent
          </p>
          {chats.map((chat) => {
            const isActive = chat.id === activeChatId
            return (
              <div
                key={chat.id}
                className="group relative flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-left transition"
                style={{
                  background: isActive ? "rgba(14,107,100,0.15)" : "transparent",
                  border: isActive ? "1px solid rgba(14,107,100,0.2)" : "1px solid transparent",
                }}
                onClick={() => { if (renamingChatId !== chat.id) switchChat(chat.id) }}
              >
                <Sparkles
                  size={13}
                  className="shrink-0"
                  style={{ color: isActive ? "#6ee7b7" : "rgba(71,85,105,0.7)" }}
                />
                {renamingChatId === chat.id ? (
                  <input
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { e.preventDefault(); confirmRename() }
                      if (e.key === "Escape") { setRenamingChatId(null); setRenameValue("") }
                    }}
                    onBlur={confirmRename}
                    autoFocus
                    className="flex-1 bg-transparent text-[13px] outline-none"
                    style={{ color: "#fff" }}
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span
                    className="flex-1 truncate text-[13px]"
                    style={{ color: isActive ? "#e2e8f0" : "rgba(148,163,184,0.75)" }}
                  >
                    {chat.title}
                  </span>
                )}

                {renamingChatId !== chat.id && (
                  <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); startRename(chat.id) }}
                      className="grid h-6 w-6 place-items-center rounded-md transition hover:bg-white/10"
                      style={{ color: "rgba(100,116,139,0.8)" }}
                    >
                      <Pencil size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); deleteChat(chat.id) }}
                      className="grid h-6 w-6 place-items-center rounded-md transition hover:bg-red-500/20 hover:text-red-400"
                      style={{ color: "rgba(100,116,139,0.8)" }}
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Sidebar footer */}
        <div
          className="px-4 py-4"
          style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
        >
          <button
            type="button"
            onClick={exportClassifierRecords}
            disabled={classifierRecordCount === 0}
            className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-[12px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "#cbd5e1",
            }}
          >
            <Download size={13} />
            Export JSONL {classifierRecordCount > 0 ? `(${classifierRecordCount})` : ""}
          </button>
          <p className="text-[10px] leading-4" style={{ color: "rgba(71,85,105,0.75)" }}>
            Screening support only · Not a diagnosis
          </p>
        </div>
      </aside>

      {/* ── Main chat area ────────────────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col" style={{ background: "var(--bg-canvas)" }}>
        {/* Chat header */}
        <header
          className="flex shrink-0 items-center gap-3 px-4 py-3"
          style={{
            borderBottom: "1px solid rgba(23,32,48,0.1)",
            background: "rgba(246,244,238,0.92)",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
          }}
        >
          {/* Mobile: back + menu */}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg transition hover:bg-ink-strong/6 lg:hidden"
          >
            <ArrowLeft size={16} className="text-ink-muted" />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2">
            <p className="truncate font-display text-[15px] text-ink-strong">
              {activeChat?.title ?? "New screening"}
            </p>
          </div>

          <div
            className="flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ background: "rgba(14,107,100,0.08)", border: "1px solid rgba(14,107,100,0.14)", color: "var(--brand)" }}
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
            Live
          </div>

          <Link
            href="/"
            className="hidden shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold text-ink-muted transition hover:bg-ink-strong/6 hover:text-ink-strong sm:flex"
          >
            <ArrowLeft size={13} />
            Home
          </Link>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 pb-40 pt-6 sm:px-6">
          <div className="mx-auto w-full max-w-2xl">
            {/* Empty state */}
            {!hasUserMessages && (
              <div className="mb-8">
                <div className="mb-5 flex items-center gap-3">
                  <div
                    className="grid h-10 w-10 place-items-center rounded-xl"
                    style={{ background: "linear-gradient(135deg, #0e6b64 0%, #22c9b5 100%)" }}
                  >
                    <Sparkles size={18} className="text-white" />
                  </div>
                  <div>
                    <p className="font-display text-xl text-ink-strong">What have you noticed?</p>
                    <p className="text-sm text-ink-muted">Describe the behavior in your own words.</p>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {starterPrompts.map(({ icon: Icon, text }) => (
                    <button
                      key={text}
                      type="button"
                      onClick={() => { setInputText(text); setTimeout(() => inputRef.current?.focus(), 50) }}
                      className="flex items-start gap-3 rounded-2xl p-4 text-left transition"
                      style={{
                        background: "rgba(255,255,255,0.8)",
                        border: "1px solid rgba(23,32,48,0.1)",
                        boxShadow: "0 2px 8px -4px rgba(17,28,46,0.1)",
                      }}
                      onMouseEnter={(e) => {
                        const el = e.currentTarget as HTMLElement
                        el.style.borderColor = "rgba(14,107,100,0.25)"
                        el.style.background = "rgba(255,255,255,0.95)"
                      }}
                      onMouseLeave={(e) => {
                        const el = e.currentTarget as HTMLElement
                        el.style.borderColor = "rgba(23,32,48,0.1)"
                        el.style.background = "rgba(255,255,255,0.8)"
                      }}
                    >
                      <div
                        className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg"
                        style={{ background: "rgba(14,107,100,0.09)" }}
                      >
                        <Icon size={14} style={{ color: "var(--brand)" }} />
                      </div>
                      <span className="text-sm leading-5 text-ink-body">{text}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Message thread */}
            <div className="space-y-5">
              {messages.map((msg) => (
                <article key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  {/* AI avatar */}
                  {msg.role === "ai" && (
                    <div
                      className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl"
                      style={
                        msg.status === "error"
                          ? { background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.2)" }
                          : { background: "linear-gradient(135deg, #0e6b64 0%, #22c9b5 100%)" }
                      }
                    >
                      {msg.status === "error"
                        ? <AlertCircle size={14} className="text-red-500" />
                        : <Sparkles size={13} className="text-white" />
                      }
                    </div>
                  )}

                  {/* Bubble */}
                  <div
                    className={`max-w-[84%] rounded-2xl sm:max-w-[76%] ${
                      msg.role === "user" ? "rounded-tr-sm" : "rounded-tl-sm"
                    }`}
                    style={
                      msg.status === "error"
                        ? {
                            background: "rgba(254,242,242,0.95)",
                            border: "1px solid rgba(185,28,28,0.2)",
                            padding: "12px 16px",
                          }
                        : msg.role === "user"
                        ? {
                            background: "linear-gradient(135deg, #0e6b64 0%, #0a5550 100%)",
                            color: "#effaf8",
                            padding: "10px 16px",
                          }
                        : {
                            background: "#fff",
                            border: "1px solid rgba(23,32,48,0.1)",
                            boxShadow: "0 2px 8px -4px rgba(17,28,46,0.1)",
                            padding: "12px 16px",
                          }
                    }
                  >
                    {msg.status === "error" ? (
                      <div>
                        <div className="mb-3 flex items-start gap-2 text-sm leading-6 text-red-800">
                          <span>{msg.content || "Something went wrong."}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRetry(msg.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                        >
                          <RefreshCw size={11} />
                          Try again
                        </button>
                      </div>
                    ) : msg.role === "ai" ? (
                      <div>
                        <p
                          className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]"
                          style={{ color: "var(--brand)" }}
                        >
                          <Sparkles size={9} />
                          Vaakya
                        </p>
                        {msg.status === "streaming" && !msg.content ? (
                          <ThinkingDots />
                        ) : (
                          <div
                            className="prose-sm text-[14px] leading-[1.7] [&_p]:my-1.5 [&_ul]:my-2 [&_ol]:my-2 [&_li]:my-0.5 [&_strong]:font-semibold [&_strong]:text-ink-strong"
                            style={{ color: "var(--ink-body)" }}
                          >
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          </div>
                        )}
                        {msg.screening && (
                          <div
                            className="mt-3 rounded-xl px-3 py-2 text-[11px] leading-5"
                            style={{
                              background: "rgba(14,107,100,0.06)",
                              border: "1px solid rgba(14,107,100,0.14)",
                              color: "var(--ink-muted)",
                            }}
                          >
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              <span className="font-semibold" style={{ color: "var(--brand)" }}>
                                Structured score saved
                              </span>
                              <span>
                                {recommendationLabel[msg.screening.score.recommendation]} · {msg.screening.score.total_score}/{msg.screening.score.max_score}
                              </span>
                              <span>{msg.screening.score.affected_domain_count} domains</span>
                              <span>{msg.screening.score.behavior_indicator_count} indicators</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap text-[14px] leading-[1.65]">{msg.content}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>

            <div ref={bottomRef} className="h-1" />
          </div>
        </div>

        {/* Input bar */}
        <div
          className="absolute bottom-0 left-0 right-0 px-4 pb-5 pt-4 lg:relative lg:left-auto lg:right-auto lg:bottom-auto"
          style={{ background: "linear-gradient(to top, var(--bg-canvas) 75%, transparent)" }}
        >
          <div className="mx-auto w-full max-w-2xl">
            <div
              className="flex items-end gap-2 rounded-2xl p-3"
              style={{
                background: "#fff",
                border: "1px solid rgba(23,32,48,0.12)",
                boxShadow: "0 4px 32px -12px rgba(17,28,46,0.18)",
              }}
            >
              {/* Textarea / recording indicator */}
              <div className="flex-1 py-0.5 pl-1">
                {isRecording ? (
                  <div className="flex h-8 items-center gap-2.5">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                    <span className="text-sm font-medium text-red-600">
                      Recording… {formatTime(recordingDuration)}
                    </span>
                  </div>
                ) : (
                  <textarea
                    ref={inputRef}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Describe what you've noticed…"
                    rows={1}
                    className="max-h-36 min-h-[28px] w-full resize-none bg-transparent text-[14px] leading-[1.6] outline-none focus:outline-none focus:ring-0"
                    style={{ color: "var(--ink-strong)" }}
                  />
                )}
              </div>

              {/* Mic button */}
              <button
                type="button"
                aria-label={isRecording ? "Stop recording" : "Start voice input"}
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isLoading && !isRecording}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl transition"
                style={{
                  background: isRecording ? "#dc2626" : "rgba(23,32,48,0.05)",
                  border: isRecording ? "none" : "1px solid rgba(23,32,48,0.1)",
                  color: isRecording ? "#fff" : "var(--ink-muted)",
                  opacity: isLoading && !isRecording ? 0.4 : 1,
                }}
              >
                {isRecording ? <Square size={12} fill="currentColor" /> : <Mic size={15} />}
              </button>

              {/* Send button */}
              <button
                type="button"
                onClick={() => handleSend()}
                disabled={!canSend}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl transition"
                style={{
                  background: canSend
                    ? "linear-gradient(135deg, #0e6b64 0%, #0a5550 100%)"
                    : "rgba(23,32,48,0.08)",
                  color: canSend ? "#fff" : "var(--ink-muted)",
                  opacity: canSend ? 1 : 0.55,
                }}
              >
                <Send size={14} className="translate-x-px -translate-y-px" />
              </button>
            </div>

            <p className="mt-2 text-center text-[11px]" style={{ color: "rgba(109,119,136,0.65)" }}>
              Enter to send · Shift+Enter for new line · Preliminary guidance only
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
