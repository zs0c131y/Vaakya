"use client"

import Link from "next/link"
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import { AnimatePresence, motion } from "framer-motion"
import {
  AlertCircle,
  ArrowLeft,
  AudioLines,
  CheckCircle2,
  Download,
  FileText,
  Home,
  LockKeyhole,
  Menu,
  Mic,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react"
import type { ScreeningAnalysis } from "@/lib/screening"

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

const STORAGE_KEY = "vaakya-chats"
const ACTIVE_KEY = "vaakya-active"
const CONSENT_KEY = "vaakya-research-consent-v1"
const isServer = typeof window === "undefined"

const starterPrompts = [
  "My child avoids eye contact and does not respond to his name.",
  "She repeats the same phrases and gets upset when routines change.",
  "He lines up toys instead of playing with other children.",
  "My child covers her ears when normal household sounds happen.",
]

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "ai",
  type: "text",
  status: "done",
  content: "Tell me what you have noticed. I will help organize it into clear observations, not a diagnosis.",
}

const recommendationLabel: Record<ScreeningAnalysis["score"]["recommendation"], string> = {
  continue_observing: "Continue observing",
  monitor_and_discuss: "Monitor and discuss",
  developmental_check: "Developmental check",
  prompt_referral: "Prompt referral",
}

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `${minutes}:${rest < 10 ? "0" : ""}${rest}`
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
  if (isServer) return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function ThinkingDots() {
  return (
    <span className="inline-flex items-center gap-1 py-1">
      {[0, 1, 2].map((item) => (
        <span
          key={item}
          className="h-1.5 w-1.5 rounded-full bg-current opacity-40"
          style={{ animation: `chat-bounce 1.2s ease-in-out ${item * 0.16}s infinite` }}
        />
      ))}
      <style>{`
        @keyframes chat-bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: .35; }
          40% { transform: translateY(-4px); opacity: 1; }
        }
      `}</style>
    </span>
  )
}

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
  const [activeChatId, setActiveChatId] = useState("")
  const [consentAccepted, setConsentAccepted] = useState(false)
  const [showConsent, setShowConsent] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(true)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const titleGeneratedRef = useRef<Set<string>>(new Set())

  const activeChat = chats.find((chat) => chat.id === activeChatId) ?? chats[0]
  const messages = activeChat?.messages ?? []
  const hasUserMessages = messages.some((message) => message.role === "user")
  const canSend = inputText.trim().length > 0 && !isRecording && !isLoading && consentAccepted

  const classifierRecordCount = useMemo(
    () => chats.reduce((count, chat) => count + chat.messages.filter((message) => message.screening?.classifier_record).length, 0),
    [chats],
  )

  const latestScreening = useMemo(
    () => [...messages].reverse().find((message) => message.screening)?.screening ?? null,
    [messages],
  )

  useEffect(() => {
    const stored = loadChats()
    const active = !isServer ? localStorage.getItem(ACTIVE_KEY) : null
    const firstChat = stored.length > 0 ? stored : [freshChat()]
    setChats(firstChat)
    setActiveChatId(active && firstChat.some((chat) => chat.id === active) ? active : firstChat[0].id)
    const accepted = !isServer && localStorage.getItem(CONSENT_KEY) === "accepted"
    setConsentAccepted(accepted)
    setShowConsent(!accepted)
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chats))
    } catch {
      // localStorage can be full or disabled.
    }
  }, [chats, mounted])

  useEffect(() => {
    if (!mounted || !activeChatId) return
    try {
      localStorage.setItem(ACTIVE_KEY, activeChatId)
    } catch {
      // localStorage can be disabled.
    }
  }, [activeChatId, mounted])

  useEffect(() => {
    if (mounted && consentAccepted) inputRef.current?.focus()
  }, [mounted, consentAccepted])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }, [messages])

  useEffect(() => {
    const textarea = inputRef.current
    if (!textarea || isRecording) return
    textarea.style.height = "0px"
    textarea.style.height = `${Math.min(textarea.scrollHeight, 150)}px`
  }, [inputText, isRecording])

  const updateChat = useCallback((chatId: string, updater: (chat: Chat) => Chat) => {
    setChats((prev) => prev.map((chat) => (chat.id === chatId ? updater(chat) : chat)))
  }, [])

  const appendAiChunk = useCallback((chatId: string, messageId: string, chunk: string) => {
    startTransition(() => {
      updateChat(chatId, (chat) => ({
        ...chat,
        messages: chat.messages.map((message) =>
          message.id === messageId
            ? { ...message, status: "streaming" as const, content: message.content + chunk }
            : message,
        ),
      }))
    })
  }, [updateChat])

  const finishAiMessage = useCallback((chatId: string, messageId: string) => {
    startTransition(() => {
      updateChat(chatId, (chat) => ({
        ...chat,
        messages: chat.messages.map((message) =>
          message.id === messageId ? { ...message, status: "done" as const } : message,
        ),
      }))
    })
  }, [updateChat])

  const failAiMessage = useCallback((chatId: string, messageId: string, content: string) => {
    startTransition(() => {
      updateChat(chatId, (chat) => ({
        ...chat,
        messages: chat.messages.map((message) =>
          message.id === messageId
            ? { ...message, status: "error" as const, content: message.content || content }
            : message,
        ),
      }))
    })
  }, [updateChat])

  const attachScreening = useCallback((chatId: string, messageId: string, screening: ScreeningAnalysis) => {
    startTransition(() => {
      updateChat(chatId, (chat) => ({
        ...chat,
        messages: chat.messages.map((message) => (message.id === messageId ? { ...message, screening } : message)),
      }))
    })
  }, [updateChat])

  const latestScreeningForChat = useCallback((chatId: string, excludeMessageId?: string) => {
    const chat = chats.find((item) => item.id === chatId)
    if (!chat) return null
    return [...chat.messages].reverse().find((message) => message.id !== excludeMessageId && message.screening)?.screening ?? null
  }, [chats])

  const analyzeAndAttachScreening = useCallback(async (args: {
    chatId: string
    aiMsgId: string
    latestUserMessage: string
    latestAssistantReply: string
    history: ApiChatMessage[]
    source: "typed" | "voice"
  }) => {
    if (!consentAccepted) return
    const chat = chats.find((item) => item.id === args.chatId)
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
      // Chat should remain usable even if research capture fails.
    }
  }, [attachScreening, chats, consentAccepted, latestScreeningForChat])

  const generateTitle = useCallback(async (chatId: string, userText: string, aiText: string) => {
    if (titleGeneratedRef.current.has(chatId)) return
    const trimmed = userText.trim()
    if (trimmed.length < 18 || /^(hi|hello|hey|namaste)[\s!?.]*$/i.test(trimmed)) return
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
        setChats((prev) => prev.map((chat) => (chat.id === chatId ? { ...chat, title: data.title } : chat)))
      }
    } catch {
      // Non-critical.
    }
  }, [])

  async function readStream(res: Response, onChunk: (chunk: string) => void): Promise<string> {
    if (!res.body) throw new Error("No response body")
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ""
    let full = ""
    const timeout = setTimeout(() => reader.cancel().catch(() => {}), 150_000)

    const processPayload = (raw: string) => {
      const payload = raw.trim()
      if (!payload || payload === "[DONE]") return
      try {
        const parsed = JSON.parse(payload)
        const chunk = parsed.message?.content
        if (!chunk) return
        full += chunk
        onChunk(chunk)
      } catch {
        // Skip malformed chunks.
      }
    }

    const processBlock = (block: string) => {
      const trimmed = block.trim()
      if (!trimmed) return
      if (trimmed.includes("data:")) {
        trimmed
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart())
          .forEach(processPayload)
        return
      }
      trimmed.split("\n").map((line) => line.trim()).filter(Boolean).forEach(processPayload)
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

  const buildHistory = useCallback((): ApiChatMessage[] =>
    messages
      .filter((message) => message.status === "done" && message.type === "text")
      .map((message) => ({ role: message.role === "ai" ? "assistant" : "user", content: message.content })),
  [messages])

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim()
    if (!text || isLoading || !activeChat || !consentAccepted) {
      if (!consentAccepted) setShowConsent(true)
      return
    }

    const chatId = activeChat.id
    const userMsgId = createId()
    const aiMsgId = createId()
    const history = buildHistory()
    const userMsg: Message = { id: userMsgId, role: "user", type: "text", content: text, status: "done" }
    const aiMsg: Message = { id: aiMsgId, role: "ai", type: "text", content: "", status: "streaming" }

    updateChat(chatId, (chat) => {
      const isFirst = !chat.messages.some((message) => message.role === "user")
      return {
        ...chat,
        title: isFirst ? text.slice(0, 46) + (text.length > 46 ? "..." : "") : chat.title,
        messages: [...chat.messages, userMsg, aiMsg],
      }
    })

    setInputText("")
    setIsLoading(true)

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

      const full = await readStream(res, (chunk) => appendAiChunk(chatId, aiMsgId, chunk))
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
        generateTitle(chatId, text, full)
      }
    } catch (err: any) {
      failAiMessage(chatId, aiMsgId, err.message || "Cannot reach the Vaakya engine. Please try again.")
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleRetry = async (messageId: string) => {
    if (!activeChat || !consentAccepted) {
      setShowConsent(true)
      return
    }
    const messageIndex = activeChat.messages.findIndex((message) => message.id === messageId)
    if (messageIndex < 1) return
    const userMsg = activeChat.messages[messageIndex - 1]
    if (!userMsg || userMsg.role !== "user") return

    const history = activeChat.messages
      .filter((message) => message.status === "done" && message.type === "text" && message.id !== messageId)
      .map((message) => ({ role: message.role === "ai" ? "assistant" : "user", content: message.content })) as ApiChatMessage[]

    updateChat(activeChat.id, (chat) => ({
      ...chat,
      messages: chat.messages.map((message) =>
        message.id === messageId ? { ...message, status: "streaming" as const, content: "" } : message,
      ),
    }))
    setIsLoading(true)

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        cache: "no-store",
        body: JSON.stringify({ message: userMsg.content, history }),
      })
      if (!res.ok) throw new Error("Network error")
      const full = await readStream(res, (chunk) => appendAiChunk(activeChat.id, messageId, chunk))
      finishAiMessage(activeChat.id, messageId)
      if (full) {
        analyzeAndAttachScreening({
          chatId: activeChat.id,
          aiMsgId: messageId,
          latestUserMessage: userMsg.content,
          latestAssistantReply: full,
          history,
          source: "typed",
        })
      }
    } catch (err: any) {
      failAiMessage(activeChat.id, messageId, err.message || "Failed to get a response.")
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  const startRecording = async () => {
    if (!consentAccepted) {
      setShowConsent(true)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      mediaRecorderRef.current = recorder
      audioChunksRef.current = []
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data)
      }
      recorder.onstop = async () => {
        const chat = chats.find((item) => item.id === activeChatId)
        if (!chat) return
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" })
        const chatId = chat.id
        const userMsgId = createId()
        const aiMsgId = createId()
        const history = buildHistory()

        updateChat(chatId, (current) => ({
          ...current,
          messages: [
            ...current.messages,
            { id: userMsgId, role: "user" as const, type: "text" as const, content: "Transcribing audio...", status: "streaming" as const },
            { id: aiMsgId, role: "ai" as const, type: "text" as const, content: "", status: "streaming" as const },
          ],
        }))
        stream.getTracks().forEach((track) => track.stop())

        try {
          const form = new FormData()
          form.append("file", audioBlob, "recording.webm")
          const txRes = await fetch("/api/chat/transcribe", { method: "POST", body: form })
          const txData = await txRes.json()

          if (!txRes.ok || !txData.text) {
            const errMsg = txData.error || "Could not transcribe audio. Please type your message."
            updateChat(chatId, (current) => ({
              ...current,
              messages: current.messages
                .map((message) => message.id === userMsgId ? { ...message, content: errMsg, status: "error" as const } : message)
                .filter((message) => message.id !== aiMsgId),
            }))
            return
          }

          const transcribed = txData.text
          updateChat(chatId, (current) => ({
            ...current,
            messages: current.messages.map((message) =>
              message.id === userMsgId ? { ...message, content: transcribed, status: "done" as const } : message,
            ),
          }))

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
            generateTitle(chatId, transcribed, full)
          }
        } catch (err: any) {
          failAiMessage(chatId, aiMsgId, err.message || "Failed to get a response.")
        }
      }

      recorder.start()
      setIsRecording(true)
      setRecordingDuration(0)
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = setInterval(() => setRecordingDuration((value) => value + 1), 1000)
    } catch {
      alert("Could not access your microphone.")
    }
  }

  const stopRecording = () => {
    mediaRecorderRef.current?.stop()
    setIsRecording(false)
    if (timerRef.current) clearInterval(timerRef.current)
  }

  const acceptConsent = () => {
    localStorage.setItem(CONSENT_KEY, "accepted")
    setConsentAccepted(true)
    setShowConsent(false)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  const createNewChat = () => {
    const chat = freshChat()
    setChats((prev) => [chat, ...prev])
    setActiveChatId(chat.id)
    setInputText("")
    setSidebarOpen(false)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  const deleteChat = (chatId: string) => {
    setChats((prev) => {
      const next = prev.filter((chat) => chat.id !== chatId)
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
    const chat = chats.find((item) => item.id === chatId)
    if (!chat) return
    setRenamingChatId(chatId)
    setRenameValue(chat.title)
  }

  const confirmRename = () => {
    if (!renamingChatId) return
    const trimmed = renameValue.trim()
    if (trimmed) setChats((prev) => prev.map((chat) => (chat.id === renamingChatId ? { ...chat, title: trimmed } : chat)))
    setRenamingChatId(null)
    setRenameValue("")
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

  if (!mounted) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-[#101828]">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand text-white">
          <Sparkles size={18} />
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex h-[100dvh] overflow-hidden bg-[#f7f4ee] text-ink-body">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.button
            type="button"
            aria-label="Close sidebar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-slate-950/35 lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[312px] shrink-0 flex-col border-r border-white/10 bg-[#101828] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } ${sidebarCollapsed ? "lg:hidden" : "lg:flex"}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-sm font-black">V</span>
            <span className="font-display text-xl">Vaakya</span>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 lg:hidden">
            <X size={17} />
          </button>
        </div>

        <div className="border-b border-white/10 p-3">
          <button type="button" onClick={createNewChat} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-black text-slate-950">
            <Plus size={16} />
            New screening
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto p-2">
          <p className="px-2 py-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-500">Recent sessions</p>
          <div className="space-y-1">
            {chats.map((chat) => {
              const isActive = chat.id === activeChatId
              return (
                <div
                  key={chat.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (renamingChatId !== chat.id) {
                      setActiveChatId(chat.id)
                      setSidebarOpen(false)
                    }
                  }}
                  className={`group flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 transition ${
                    isActive ? "border-emerald-300/20 bg-emerald-300/10" : "border-transparent hover:bg-white/5"
                  }`}
                >
                  <FileText size={14} className={isActive ? "text-emerald-300" : "text-slate-500"} />
                  {renamingChatId === chat.id ? (
                    <input
                      value={renameValue}
                      onChange={(event) => setRenameValue(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") confirmRename()
                        if (event.key === "Escape") {
                          setRenamingChatId(null)
                          setRenameValue("")
                        }
                      }}
                      onBlur={confirmRename}
                      autoFocus
                      onClick={(event) => event.stopPropagation()}
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    />
                  ) : (
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-300">{chat.title}</span>
                  )}
                  {renamingChatId !== chat.id && (
                    <div className="flex opacity-0 transition group-hover:opacity-100">
                      <button type="button" onClick={(event) => { event.stopPropagation(); startRename(chat.id) }} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-white/10">
                        <Pencil size={12} />
                      </button>
                      <button type="button" onClick={(event) => { event.stopPropagation(); deleteChat(chat.id) }} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-red-500/20">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </nav>

        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={exportClassifierRecords}
            disabled={classifierRecordCount === 0}
            className="mb-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 text-xs font-black text-slate-200 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download size={14} />
            Export records {classifierRecordCount > 0 ? `(${classifierRecordCount})` : ""}
          </button>
          <div className="rounded-xl bg-white/5 p-3">
            <div className="flex items-center gap-2 text-xs font-black text-emerald-200">
              <ShieldCheck size={14} />
              Research consent {consentAccepted ? "active" : "required"}
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Consent-based records help improve Vaakya while remaining governed by privacy and secure-access controls.
            </p>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-black/10 bg-[#fffdf8]/86 px-4 backdrop-blur-xl">
          <button type="button" onClick={() => setSidebarOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white lg:hidden">
            <Menu size={18} />
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((value) => !value)}
            className="hidden h-10 items-center gap-2 rounded-xl border border-black/10 bg-white px-3 text-xs font-black text-ink-body transition hover:border-brand/30 hover:text-brand lg:inline-flex"
          >
            <Menu size={16} />
            {sidebarCollapsed ? "Show sessions" : "Hide sessions"}
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-black text-ink-strong">{activeChat?.title || "New screening"}</p>
            <p className="truncate text-xs text-ink-muted">Preliminary screening support. Not a diagnosis.</p>
          </div>
          <button
            type="button"
            onClick={() => setDetailsOpen((value) => !value)}
            className="hidden h-10 items-center gap-2 rounded-xl border border-black/10 bg-white px-3 text-xs font-black text-ink-body transition hover:border-brand/30 hover:text-brand lg:inline-flex"
          >
            <FileText size={15} />
            {detailsOpen ? "Hide details" : "Show details"}
          </button>
          <button type="button" onClick={() => setShowConsent(true)} className="hidden h-10 items-center gap-2 rounded-full border border-black/10 bg-white px-3 text-xs font-black text-ink-body sm:flex">
            <LockKeyhole size={14} className="text-brand" />
            Data notice
          </button>
          <Link href="/" className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-white text-ink-body">
            <Home size={17} />
          </Link>
        </header>

        <div className={`grid min-h-0 flex-1 ${detailsOpen ? "lg:grid-cols-[minmax(0,1fr)_330px]" : "lg:grid-cols-1"}`}>
          <section className="relative flex min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-36 pt-6 sm:px-6 lg:pb-8">
              <div className={`mx-auto w-full ${detailsOpen ? "max-w-3xl" : "max-w-5xl"}`}>
                {!hasUserMessages && (
                  <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mb-7">
                    <div className="surface p-5 sm:p-6">
                      <p className="text-2xl font-normal text-ink-strong sm:text-3xl">Start with one real observation.</p>
                      <p className="mt-2 max-w-xl text-sm leading-6 text-ink-body">
                        Mention age if you know it, what happens, how often it happens, and where you notice it.
                      </p>
                      <div className="mt-5 grid gap-2 sm:grid-cols-2">
                        {starterPrompts.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => {
                              if (!consentAccepted) {
                                setShowConsent(true)
                                return
                              }
                              setInputText(prompt)
                              setTimeout(() => inputRef.current?.focus(), 50)
                            }}
                            className="rounded-2xl border border-black/10 bg-white/70 p-4 text-left text-sm leading-6 text-ink-body transition hover:border-brand/30 hover:bg-white"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                <div className="space-y-5">
                  {messages.map((message) => (
                    <motion.article
                      key={message.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      {message.role === "ai" && (
                        <div className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-white">
                          {message.status === "error" ? <AlertCircle size={16} /> : <Sparkles size={15} />}
                        </div>
                      )}

                      <div
                        className={`max-w-[86%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[76%] ${
                          message.role === "user"
                            ? "rounded-tr-md bg-[#101828] text-white"
                            : message.status === "error"
                              ? "rounded-tl-md border border-red-200 bg-red-50 text-red-900"
                              : "rounded-tl-md border border-black/10 bg-[#fffdf8] text-ink-body"
                        }`}
                      >
                        {message.status === "error" ? (
                          <div>
                            <p className="text-sm leading-6">{message.content || "Something went wrong."}</p>
                            <button type="button" onClick={() => handleRetry(message.id)} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-black text-red-700">
                              <RefreshCw size={12} />
                              Try again
                            </button>
                          </div>
                        ) : message.role === "ai" ? (
                          <div>
                            <p className="mb-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-brand">Vaakya</p>
                            {message.status === "streaming" && !message.content ? (
                              <ThinkingDots />
                            ) : (
                              <div className="prose-sm">
                                <ReactMarkdown>{message.content}</ReactMarkdown>
                              </div>
                            )}
                            {message.screening && (
                              <div className="mt-3 rounded-xl border border-emerald-700/15 bg-emerald-50 px-3 py-2 text-xs leading-5 text-ink-body">
                                <span className="font-black text-[var(--ok)]">Structured record saved</span>
                                <span className="mx-2 text-ink-muted">/</span>
                                {recommendationLabel[message.screening.score.recommendation]} · {message.screening.score.total_score}/{message.screening.score.max_score}
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
                        )}
                      </div>
                    </motion.article>
                  ))}
                </div>
                <div ref={bottomRef} className="h-2" />
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 px-4 pb-4 pt-8 sm:px-6 lg:relative lg:p-6" style={{ background: "linear-gradient(to top, #f7f4ee 72%, rgba(247,244,238,0))" }}>
              <div className={`mx-auto ${detailsOpen ? "max-w-3xl" : "max-w-5xl"}`}>
                {!consentAccepted && (
                  <button type="button" onClick={() => setShowConsent(true)} className="mb-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] px-4 py-3 text-sm font-black text-[var(--accent)]">
                    <ShieldCheck size={16} />
                    Review consent before starting
                  </button>
                )}
                <div className="flex items-end gap-2 rounded-2xl border border-black/10 bg-[#fffdf8] p-3 shadow-panel">
                  <div className="min-w-0 flex-1 py-1">
                    {isRecording ? (
                      <div className="flex h-9 items-center gap-2.5 px-1 text-red-700">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
                        <span className="text-sm font-black">Recording {formatTime(recordingDuration)}</span>
                      </div>
                    ) : (
                      <textarea
                        ref={inputRef}
                        value={inputText}
                        onChange={(event) => setInputText(event.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={!consentAccepted}
                        placeholder={consentAccepted ? "Describe what you have noticed..." : "Consent is required before chat starts"}
                        rows={1}
                        className="max-h-36 min-h-[32px] w-full resize-none bg-transparent text-sm leading-6 text-ink-strong outline-none placeholder:text-ink-muted focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed"
                      />
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={isRecording ? "Stop recording" : "Start voice input"}
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={isLoading && !isRecording}
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition ${
                      isRecording ? "bg-red-600 text-white" : "border border-black/10 bg-white text-ink-body hover:text-brand"
                    } disabled:opacity-45`}
                  >
                    {isRecording ? <Square size={13} fill="currentColor" /> : <Mic size={16} />}
                  </button>
                  <button
                    type="button"
                    aria-label="Send message"
                    onClick={() => handleSend()}
                    disabled={!canSend}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-white transition hover:bg-[var(--brand-deep)] disabled:bg-slate-300"
                  >
                    <Send size={16} />
                  </button>
                </div>
                <p className="mt-2 text-center text-[11px] text-ink-muted">
                  Enter to send. With consent, your conversation helps improve Vaakya's screening model.
                </p>
              </div>
            </div>
          </section>

          {detailsOpen && (
          <aside className="hidden border-l border-black/10 bg-[#fffaf0] p-5 lg:block">
            <div className="sticky top-5 space-y-4">
              {!consentAccepted && (
                <div className="surface-quiet bg-white/70 p-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={17} className="text-brand" />
                    <p className="text-sm font-black text-ink-strong">Data notice</p>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-ink-body">
                    Conversations and structured scores may be used to improve Vaakya's screening model. Records are
                    handled under privacy, retention, and secure-access controls.
                  </p>
                </div>
              )}

              <div className="surface-quiet bg-white/70 p-4">
                <p className="text-sm font-black text-ink-strong">Latest structured status</p>
                {latestScreening ? (
                  <div className="mt-4 space-y-3">
                    <div className="rounded-xl bg-brand/8 p-3">
                      <p className="text-[11px] font-black uppercase text-ink-muted">Recommendation</p>
                      <p className="mt-1 text-sm font-black text-brand">
                        {recommendationLabel[latestScreening.score.recommendation]}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-black/10 bg-white p-3">
                        <p className="text-[11px] font-black text-ink-muted">Score</p>
                        <p className="text-lg font-black text-ink-strong">{latestScreening.score.total_score}</p>
                      </div>
                      <div className="rounded-xl border border-black/10 bg-white p-3">
                        <p className="text-[11px] font-black text-ink-muted">Domains</p>
                        <p className="text-lg font-black text-ink-strong">{latestScreening.score.affected_domain_count}</p>
                      </div>
                    </div>
                    <p className="text-xs leading-5 text-ink-muted">{latestScreening.score.recommendation_reason}</p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm leading-6 text-ink-muted">
                    A structured record appears here after the assistant replies to a real caregiver concern.
                  </p>
                )}
              </div>

              <div className="surface-quiet bg-white/70 p-4">
                <p className="text-sm font-black text-ink-strong">Safety boundary</p>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-ink-body">
                  <li className="flex gap-2"><CheckCircle2 size={15} className="mt-1 shrink-0 text-brand" /> Not a diagnosis.</li>
                  <li className="flex gap-2"><CheckCircle2 size={15} className="mt-1 shrink-0 text-brand" /> Regression or safety risks need prompt clinical attention.</li>
                  <li className="flex gap-2"><CheckCircle2 size={15} className="mt-1 shrink-0 text-brand" /> Formal evaluation requires a qualified professional.</li>
                </ul>
              </div>
            </div>
          </aside>
          )}
        </div>
      </main>

      <AnimatePresence>
        {showConsent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 px-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              className="w-full max-w-2xl overflow-hidden rounded-3xl bg-[#fffdf8] shadow-2xl"
            >
              <div className="bg-[#101828] p-6 text-white sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="mb-4 grid h-11 w-11 place-items-center rounded-2xl bg-white/10">
                      <LockKeyhole size={20} />
                    </div>
                    <h2 className="text-3xl leading-tight text-white">Before you start</h2>
                    <p className="mt-3 text-sm leading-6 text-slate-300">
                      Vaakya organizes caregiver observations for screening support,
                      but it does not diagnose autism or replace clinical evaluation.
                    </p>
                  </div>
                  {consentAccepted && (
                    <button type="button" onClick={() => setShowConsent(false)} className="grid h-9 w-9 place-items-center rounded-xl bg-white/10">
                      <X size={17} />
                    </button>
                  )}
                </div>
              </div>

              <div className="p-6 sm:p-7">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-black/10 bg-white p-4">
                    <FileText size={18} className="text-brand" />
                    <p className="mt-3 text-sm font-black text-ink-strong">What is collected</p>
                    <p className="mt-1 text-xs leading-5 text-ink-muted">Chat text, voice transcripts, structured indicators, scores, and timestamps.</p>
                  </div>
                  <div className="rounded-2xl border border-black/10 bg-white p-4">
                    <AudioLines size={18} className="text-brand" />
                    <p className="mt-3 text-sm font-black text-ink-strong">Why it is collected</p>
                    <p className="mt-1 text-xs leading-5 text-ink-muted">To improve screening quality and support clinical validation.</p>
                  </div>
                  <div className="rounded-2xl border border-black/10 bg-white p-4">
                    <ShieldCheck size={18} className="text-brand" />
                    <p className="mt-3 text-sm font-black text-ink-strong">How it is protected</p>
                    <p className="mt-1 text-xs leading-5 text-ink-muted">Handled privately with consent, retention, and secure role-based access controls.</p>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] p-4">
                  <p className="text-sm leading-6 text-ink-body">
                    Continue only if you are comfortable with this research data capture. Do not share emergency
                    concerns here; contact local medical services or a clinician for urgent safety issues.
                  </p>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <Link href="/" className="btn-secondary">
                    Back to home
                    <ArrowLeft size={15} />
                  </Link>
                  <button type="button" onClick={acceptConsent} className="btn-primary">
                    I understand and agree
                    <CheckCircle2 size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
