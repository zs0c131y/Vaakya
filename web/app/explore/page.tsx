"use client"

import Link from "next/link"
import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import { AnimatePresence, motion } from "framer-motion"
import {
  AlertCircle,
  ArrowLeft,
  AudioLines,
  CheckCircle2,
  Copy,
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
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react"
import type { ScreeningAnalysis } from "@/lib/screening"
import { formatTranscript, recommendationLabel, safeTranscriptFileName, scoreBreakdown } from "@/lib/transcript"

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
type ShareInfo = { token: string; shareUrl: string }

const STORAGE_KEY = "vaakya-chats"
const ACTIVE_KEY = "vaakya-active"
const CONSENT_KEY = "vaakya-research-consent-v1"
const CLIENT_KEY = "vaakya-client-id"
const SHARES_KEY = "vaakya-chat-shares"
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

const recommendationText: Record<ScreeningAnalysis["score"]["recommendation"], string> = {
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

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback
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

function loadShares(): Record<string, ShareInfo> {
  if (isServer) return {}
  try {
    const raw = localStorage.getItem(SHARES_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function syncChatSnapshot(args: { clientId: string; consentAccepted: boolean; chat: Chat; immediate?: boolean }) {
  if (isServer || !args.clientId || !args.chat.messages.some((message) => message.role === "user")) {
    return Promise.resolve()
  }

  const body = JSON.stringify({
    clientId: args.clientId,
    consentAccepted: args.consentAccepted,
    chat: args.chat,
  })

  if (args.immediate && navigator.sendBeacon) {
    const sent = navigator.sendBeacon("/api/chats/sync", new Blob([body], { type: "application/json" }))
    if (sent) return Promise.resolve()
  }

  return fetch("/api/chats/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    keepalive: args.immediate,
    body,
  }).then(() => undefined)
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
  const [clientId, setClientId] = useState("")
  const [shareByChat, setShareByChat] = useState<Record<string, ShareInfo>>({})
  const [shareBusy, setShareBusy] = useState(false)
  const [shareMessage, setShareMessage] = useState("")

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const scrollAreaRef = useRef<HTMLDivElement | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const titleGeneratedRef = useRef<Set<string>>(new Set())
  const latestChatRef = useRef<Chat | null>(null)
  const clientIdRef = useRef("")
  const consentAcceptedRef = useRef(false)

  const activeChat = chats.find((chat) => chat.id === activeChatId) ?? chats[0]
  const messages = useMemo(() => activeChat?.messages ?? [], [activeChat])
  const hasUserMessages = messages.some((message) => message.role === "user")
  const visibleMessages = hasUserMessages
    ? messages.filter((message, index) => !(index === 0 && message.role === "ai" && message.content === WELCOME_MESSAGE.content))
    : messages
  const canSend = inputText.trim().length > 0 && !isRecording && !isLoading && consentAccepted
  const activeShare = activeChat ? shareByChat[activeChat.id] : null
  const latestScreening = [...messages].reverse().find((message) => message.screening)?.screening ?? null
  const scrollSignature = visibleMessages
    .map((message) => `${message.id}:${message.status ?? "done"}:${message.content.length}:${message.screening ? "screening" : ""}`)
    .join("|")

  useEffect(() => {
    latestChatRef.current = activeChat || null
  }, [activeChat])

  useEffect(() => {
    clientIdRef.current = clientId
  }, [clientId])

  useEffect(() => {
    consentAcceptedRef.current = consentAccepted
  }, [consentAccepted])

  useEffect(() => {
    const stored = loadChats()
    const active = !isServer ? localStorage.getItem(ACTIVE_KEY) : null
    const firstChat = stored.length > 0 ? stored : [freshChat()]
    setChats(firstChat)
    setActiveChatId(active && firstChat.some((chat) => chat.id === active) ? active : firstChat[0].id)
    const accepted = !isServer && localStorage.getItem(CONSENT_KEY) === "accepted"
    setConsentAccepted(accepted)
    setShowConsent(!accepted)
    let browserClientId = !isServer ? localStorage.getItem(CLIENT_KEY) : null
    if (!browserClientId && !isServer) {
      browserClientId = createId()
      localStorage.setItem(CLIENT_KEY, browserClientId)
    }
    setClientId(browserClientId || "")
    setShareByChat(loadShares())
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
    if (!mounted) return
    try {
      localStorage.setItem(SHARES_KEY, JSON.stringify(shareByChat))
    } catch {
      // localStorage can be full or disabled.
    }
  }, [mounted, shareByChat])

  useEffect(() => {
    if (!mounted || !clientId || !activeChat || !hasUserMessages) return
    const timeout = setTimeout(() => {
      syncChatSnapshot({ clientId, consentAccepted, chat: activeChat }).catch(() => {
        // Mongo persistence is best-effort from the chat UI.
      })
    }, 900)

    return () => clearTimeout(timeout)
  }, [activeChat, clientId, consentAccepted, hasUserMessages, mounted])

  useEffect(() => {
    if (!mounted) return
    const flushLatest = () => {
      const chat = latestChatRef.current
      const currentClientId = clientIdRef.current
      if (!chat || !currentClientId) return
      syncChatSnapshot({
        clientId: currentClientId,
        consentAccepted: consentAcceptedRef.current,
        chat,
        immediate: true,
      }).catch(() => {
        // The browser may terminate unload requests.
      })
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushLatest()
    }

    window.addEventListener("pagehide", flushLatest)
    window.addEventListener("beforeunload", flushLatest)
    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      window.removeEventListener("pagehide", flushLatest)
      window.removeEventListener("beforeunload", flushLatest)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [mounted])

  useEffect(() => {
    if (!shareMessage) return
    const timeout = setTimeout(() => setShareMessage(""), 3200)
    return () => clearTimeout(timeout)
  }, [shareMessage])

  useEffect(() => {
    if (mounted && consentAccepted) inputRef.current?.focus()
  }, [mounted, consentAccepted])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  const scrollChatToBottom = useCallback(() => {
    const scrollArea = scrollAreaRef.current
    if (!scrollArea) return

    requestAnimationFrame(() => {
      scrollArea.scrollTop = scrollArea.scrollHeight
      requestAnimationFrame(() => {
        scrollArea.scrollTop = scrollArea.scrollHeight
      })
    })
  }, [])

  useLayoutEffect(() => {
    if (!mounted) return
    scrollChatToBottom()
  }, [activeChatId, mounted, scrollChatToBottom, scrollSignature])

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

  const generateTitle = useCallback(async (chat: Chat) => {
    const userTurns = chat.messages.filter((message) => message.role === "user").length
    const lastUserMessage = [...chat.messages].reverse().find((message) => message.role === "user")?.content || ""
    const shouldRefresh =
      userTurns === 1 ||
      userTurns === 3 ||
      userTurns === 6 ||
      userTurns % 10 === 0 ||
      /\b(poison|diesel|petrol|fuel|ethanol|alcohol|overdose|emergency|hospital|doctor|flight)\b/i.test(lastUserMessage)
    const generationKey = `${chat.id}:${userTurns}`
    if (!shouldRefresh || titleGeneratedRef.current.has(generationKey)) return
    const trimmed = lastUserMessage.trim()
    if (trimmed.length < 18 || /^(hi|hello|hey|namaste)[\s!?.]*$/i.test(trimmed)) return
    titleGeneratedRef.current.add(generationKey)
    try {
      const res = await fetch("/api/chat/title", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: chat.messages
            .filter((message) => message.status === "done" && message.type === "text")
            .map((message) => ({ role: message.role === "ai" ? "assistant" : "user", content: message.content })),
        }),
      })
      if (!res.ok) return
      const data = await res.json()
      if (data.title && data.title !== "New screening") {
        setChats((prev) => prev.map((item) => (item.id === chat.id ? { ...item, title: data.title } : item)))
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
    const isFirstMessage = !activeChat.messages.some((message) => message.role === "user")
    const queuedChat: Chat = {
      ...activeChat,
      title: isFirstMessage ? text.slice(0, 46) + (text.length > 46 ? "..." : "") : activeChat.title,
      messages: [...activeChat.messages, userMsg, aiMsg],
    }

    updateChat(chatId, (chat) => {
      return {
        ...chat,
        title: queuedChat.title,
        messages: [...chat.messages, userMsg, aiMsg],
      }
    })

    setInputText("")
    setIsLoading(true)
    latestChatRef.current = queuedChat
    syncChatSnapshot({ clientId, consentAccepted, chat: queuedChat, immediate: true }).catch(() => {
      // Chat remains usable if remote persistence is temporarily unavailable.
    })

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
        const completedChat: Chat = {
          ...queuedChat,
          messages: queuedChat.messages.map((message) =>
            message.id === aiMsgId ? { ...message, content: full, status: "done" as const } : message,
          ),
        }
        latestChatRef.current = completedChat
        syncChatSnapshot({ clientId, consentAccepted, chat: completedChat, immediate: true }).catch(() => {
          // Chat remains usable if remote persistence is temporarily unavailable.
        })
        analyzeAndAttachScreening({
          chatId,
          aiMsgId,
          latestUserMessage: text,
          latestAssistantReply: full,
          history,
          source: "typed",
        })
        generateTitle(completedChat)
      }
    } catch (err) {
      failAiMessage(chatId, aiMsgId, errorMessage(err, "The assistant is temporarily unavailable. Please try again."))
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
        const completedRetryChat: Chat = {
          ...activeChat,
          messages: activeChat.messages.map((message) =>
            message.id === messageId ? { ...message, content: full, status: "done" as const } : message,
          ),
        }
        latestChatRef.current = completedRetryChat
        syncChatSnapshot({ clientId, consentAccepted, chat: completedRetryChat, immediate: true }).catch(() => {
          // Chat remains usable if remote persistence is temporarily unavailable.
        })
        analyzeAndAttachScreening({
          chatId: activeChat.id,
          aiMsgId: messageId,
          latestUserMessage: userMsg.content,
          latestAssistantReply: full,
          history,
          source: "typed",
        })
      }
    } catch (err) {
      failAiMessage(activeChat.id, messageId, errorMessage(err, "The assistant could not complete the response. Please try again."))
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
        const voiceUserMsg: Message = { id: userMsgId, role: "user", type: "text", content: "Transcribing audio...", status: "streaming" }
        const voiceAiMsg: Message = { id: aiMsgId, role: "ai", type: "text", content: "", status: "streaming" }
        const queuedVoiceChat: Chat = {
          ...chat,
          messages: [...chat.messages, voiceUserMsg, voiceAiMsg],
        }

        updateChat(chatId, (current) => ({
          ...current,
          messages: [...current.messages, voiceUserMsg, voiceAiMsg],
        }))
        latestChatRef.current = queuedVoiceChat
        syncChatSnapshot({ clientId, consentAccepted, chat: queuedVoiceChat, immediate: true }).catch(() => {
          // Chat remains usable if remote persistence is temporarily unavailable.
        })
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
          const transcribedChat: Chat = {
            ...queuedVoiceChat,
            messages: queuedVoiceChat.messages.map((message) =>
              message.id === userMsgId ? { ...message, content: transcribed, status: "done" as const } : message,
            ),
          }
          updateChat(chatId, (current) => ({
            ...current,
            messages: current.messages.map((message) =>
              message.id === userMsgId ? { ...message, content: transcribed, status: "done" as const } : message,
            ),
          }))
          latestChatRef.current = transcribedChat
          syncChatSnapshot({ clientId, consentAccepted, chat: transcribedChat, immediate: true }).catch(() => {
            // Chat remains usable if remote persistence is temporarily unavailable.
          })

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
            const completedVoiceChat: Chat = {
              ...transcribedChat,
              messages: transcribedChat.messages.map((message) =>
                message.id === aiMsgId ? { ...message, content: full, status: "done" as const } : message,
              ),
            }
            latestChatRef.current = completedVoiceChat
            syncChatSnapshot({ clientId, consentAccepted, chat: completedVoiceChat, immediate: true }).catch(() => {
              // Chat remains usable if remote persistence is temporarily unavailable.
            })
            analyzeAndAttachScreening({
              chatId,
              aiMsgId,
              latestUserMessage: transcribed,
              latestAssistantReply: full,
              history,
              source: "voice",
            })
            generateTitle(completedVoiceChat)
          }
        } catch (err) {
          failAiMessage(chatId, aiMsgId, errorMessage(err, "The assistant could not complete the response. Please try again."))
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
    if (activeChat && !activeChat.messages.some((message) => message.role === "user")) {
      setActiveChatId(activeChat.id)
      setInputText("")
      setSidebarOpen(false)
      setTimeout(() => inputRef.current?.focus(), 50)
      return
    }

    const chat = freshChat()
    setChats((prev) => [chat, ...prev])
    setActiveChatId(chat.id)
    setInputText("")
    setSidebarOpen(false)
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  const revokeChatShare = (chatId: string, reason: "revoked" | "deleted" = "revoked") => {
    if (!clientId) return
    fetch("/api/chats/share", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      keepalive: true,
      body: JSON.stringify({ clientId, chatId, reason }),
    }).catch(() => {
      // The local delete should not be blocked by temporary network failures.
    })
  }

  const deleteChatTranscript = (chatId: string) => {
    if (!clientId) return
    fetch("/api/chats/sync", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      keepalive: true,
      body: JSON.stringify({ clientId, chatId }),
    }).catch(() => {
      // The local delete should not be blocked by temporary network failures.
    })
  }

  const deleteChat = (chatId: string) => {
    revokeChatShare(chatId, "deleted")
    deleteChatTranscript(chatId)
    setShareByChat((prev) => {
      if (!prev[chatId]) return prev
      const next = { ...prev }
      delete next[chatId]
      return next
    })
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

  const copyShareUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setShareMessage("Share link copied.")
    } catch {
      setShareMessage(url)
    }
  }

  const shareChat = async () => {
    if (!activeChat || !hasUserMessages || !clientId || shareBusy) return
    if (activeShare) {
      await copyShareUrl(activeShare.shareUrl)
      return
    }

    setShareBusy(true)
    setShareMessage("")
    try {
      const res = await fetch("/api/chats/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ clientId, chat: activeChat }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.shareUrl || !data.token) throw new Error(data.error || "Share link could not be created.")
      const share = { token: data.token as string, shareUrl: data.shareUrl as string }
      setShareByChat((prev) => ({ ...prev, [activeChat.id]: share }))
      await copyShareUrl(share.shareUrl)
    } catch (error) {
      setShareMessage(error instanceof Error ? error.message : "Share link could not be created.")
    } finally {
      setShareBusy(false)
    }
  }

  const revokeShare = async () => {
    if (!activeChat || !clientId || !activeShare || shareBusy) return
    setShareBusy(true)
    try {
      revokeChatShare(activeChat.id, "revoked")
      setShareByChat((prev) => {
        const next = { ...prev }
        delete next[activeChat.id]
        return next
      })
      setShareMessage("Share link revoked.")
    } catch (error) {
      setShareMessage(error instanceof Error ? error.message : "Share link could not be revoked.")
    } finally {
      setShareBusy(false)
    }
  }

  const downloadTranscript = () => {
    if (!activeChat || !hasUserMessages) return
    const text = formatTranscript(activeChat)
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = safeTranscriptFileName(activeChat.title)
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const composer = (
    <div>
      {!consentAccepted && (
        <button type="button" onClick={() => setShowConsent(true)} className="mb-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] px-4 py-3 text-sm font-black text-[var(--accent)]">
          <ShieldCheck size={16} />
          Review consent before starting
        </button>
      )}
      <div className="flex min-h-[76px] items-center gap-4 rounded-[2rem] border border-black/10 bg-[#fffdf8] px-6 py-3 shadow-panel">
        <button
          type="button"
          aria-label={isRecording ? "Stop recording" : "Start voice input"}
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isLoading && !isRecording}
          className={`grid h-10 w-6 shrink-0 place-items-center transition ${
            isRecording ? "text-red-600" : "text-brand hover:text-[var(--brand-deep)]"
          } disabled:opacity-45`}
        >
          {isRecording ? <Square size={14} fill="currentColor" /> : <Mic size={21} />}
        </button>
        <div className="min-w-0 flex-1">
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
              className="block max-h-36 min-h-[28px] w-full resize-none bg-transparent py-0 text-[15px] leading-7 text-ink-strong outline-none placeholder:text-ink-muted focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed sm:text-base"
            />
          )}
        </div>
        <button
          type="button"
          aria-label="Send message"
          onClick={() => handleSend()}
          disabled={!canSend}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-white transition hover:bg-[var(--brand-deep)] disabled:bg-slate-300"
        >
          <Send size={17} />
        </button>
      </div>
      <p className="mt-3 text-center text-[11px] leading-5 text-ink-muted">
        {latestScreening
          ? `Latest saved status: ${recommendationText[latestScreening.score.recommendation]} (${latestScreening.score.total_score}/${latestScreening.score.max_score})`
          : "Not a diagnosis. With consent, records are saved privately for screening improvement."}
      </p>
    </div>
  )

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
        className={`fixed inset-y-0 left-0 z-40 flex w-[304px] shrink-0 flex-col border-r border-white/10 bg-[#101828] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } ${sidebarCollapsed ? "lg:hidden" : "lg:flex"}`}
      >
        <div className="flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-sm font-black">V</span>
            <span className="font-display text-xl">Vaakya</span>
          </Link>
          <button type="button" onClick={() => setSidebarCollapsed(true)} className="hidden h-9 w-9 place-items-center rounded-xl bg-white/5 transition hover:bg-white/10 lg:grid" aria-label="Collapse sidebar">
            <Menu size={17} />
          </button>
          <button type="button" onClick={() => setSidebarOpen(false)} className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 lg:hidden">
            <X size={17} />
          </button>
        </div>

        <div className="px-3 pb-3">
          <button type="button" onClick={createNewChat} className="flex h-12 w-full items-center gap-3 rounded-2xl bg-white/10 px-4 text-sm font-black text-white transition hover:bg-white/15">
            <Plus size={18} />
            New screening
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          <p className="px-3 py-2 text-xs font-black text-slate-400">Recent sessions</p>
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
                  className={`group flex cursor-pointer items-center gap-2 rounded-2xl px-3 py-2.5 transition ${
                    isActive ? "bg-white/[0.12] text-white" : "text-slate-300 hover:bg-white/[0.07]"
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
                    <span className="min-w-0 flex-1 truncate text-sm">{chat.title}</span>
                  )}
                  {renamingChatId !== chat.id && (
                    <div className="flex opacity-0 transition group-hover:opacity-100">
                      <button type="button" aria-label="Rename session" onClick={(event) => { event.stopPropagation(); startRename(chat.id) }} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-white/10">
                        <Pencil size={12} />
                      </button>
                      <button type="button" aria-label="Delete session" onClick={(event) => { event.stopPropagation(); deleteChat(chat.id) }} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-red-500/20">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </nav>

        <div className="h-4 shrink-0" />
      </aside>

      <main className="relative flex min-w-0 flex-1 flex-col">
        <header className="absolute left-0 right-0 top-0 z-10 flex h-16 items-center justify-between px-4 sm:px-6">
          <button type="button" onClick={() => setSidebarOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-[#fffdf8]/90 text-ink-body backdrop-blur lg:hidden">
            <Menu size={18} />
          </button>
          <button type="button" onClick={() => setSidebarCollapsed(false)} className={`${sidebarCollapsed ? "hidden lg:grid" : "hidden"} h-10 w-10 place-items-center rounded-xl border border-black/10 bg-[#fffdf8]/90 text-ink-body backdrop-blur transition hover:text-brand`} aria-label="Show sidebar">
            <Menu size={18} />
          </button>
          <div className={`${sidebarCollapsed ? "ml-3" : ""} ${hasUserMessages ? "hidden" : "hidden lg:block"} min-w-0`}>
            <p className="truncate text-xs font-black uppercase tracking-[0.14em] text-ink-muted">Vaakya screening chat</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {activeShare && (
              <button type="button" onClick={revokeShare} disabled={shareBusy} className="grid h-10 w-10 place-items-center rounded-xl border border-red-200 bg-red-50 text-xs font-black text-red-700 transition hover:bg-red-100 disabled:opacity-50 sm:inline-flex sm:w-auto sm:px-3" aria-label="Revoke share link">
                <X size={14} />
                <span className="hidden sm:inline">Revoke</span>
              </button>
            )}
            <button
              type="button"
              onClick={shareChat}
              disabled={!hasUserMessages || shareBusy}
              className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-[#fffdf8]/90 text-ink-body backdrop-blur transition hover:text-brand disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:px-3"
              aria-label={activeShare ? "Copy share link" : "Share chat"}
            >
              <span className="hidden items-center gap-2 text-xs font-black sm:flex">
                {activeShare ? <Copy size={15} /> : <Share2 size={15} />}
                {activeShare ? "Copy link" : "Share"}
              </span>
              <span className="sm:hidden">{activeShare ? <Copy size={16} /> : <Share2 size={16} />}</span>
            </button>
            <button
              type="button"
              onClick={downloadTranscript}
              disabled={!hasUserMessages}
              className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-[#fffdf8]/90 text-ink-body backdrop-blur transition hover:text-brand disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:px-3"
              aria-label="Download transcript"
            >
              <span className="hidden items-center gap-2 text-xs font-black sm:flex">
                <Download size={15} />
                Download
              </span>
              <span className="sm:hidden">
                <Download size={16} />
              </span>
            </button>
            <button type="button" onClick={() => setShowConsent(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-[#fffdf8]/90 text-ink-body backdrop-blur transition hover:text-brand" aria-label="Data notice">
              <LockKeyhole size={16} />
            </button>
            <Link href="/" className="grid h-10 w-10 place-items-center rounded-xl border border-black/10 bg-[#fffdf8]/90 text-ink-body backdrop-blur transition hover:text-brand" aria-label="Home">
              <Home size={17} />
            </Link>
          </div>
        </header>

        <AnimatePresence>
          {shareMessage && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="absolute left-1/2 top-16 z-20 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full border border-black/10 bg-[#fffdf8] px-4 py-2 text-center text-xs font-black text-ink-body shadow-panel"
            >
              {shareMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {!hasUserMessages ? (
          <section className="flex min-h-0 flex-1 items-center justify-center px-4 py-20 sm:px-6">
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-5xl">
              <h1 className="text-center text-3xl leading-tight text-ink-strong sm:text-4xl">What have you noticed today?</h1>
              <div className="mx-auto mt-9 max-w-4xl">{composer}</div>
              <div className="mx-auto mt-8 grid max-w-4xl gap-2 sm:grid-cols-2">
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
                    className="rounded-2xl border border-black/10 bg-[#fffdf8]/70 p-4 text-left text-sm leading-6 text-ink-body transition hover:border-brand/30 hover:bg-[#fffdf8]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </motion.div>
          </section>
        ) : (
          <section className="relative flex min-h-0 flex-1 flex-col">
            <div ref={scrollAreaRef} className="min-h-0 flex-1 overflow-y-auto px-4 pb-40 pt-20 sm:px-6">
              <div className="mx-auto w-full max-w-3xl space-y-6">
                {visibleMessages.map((message) => (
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
                          <p className="text-sm leading-6">{message.content || "The response could not be completed."}</p>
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
                            <div className="mt-3 border-t border-black/10 pt-3 text-xs leading-5 text-ink-muted">
                              <p className="font-black text-ink-strong">Why this status</p>
                              <ul className="mt-1 space-y-1">
                                {scoreBreakdown(message.screening).map((item) => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ul>
                              <p className="mt-2 font-black text-brand">
                                {recommendationLabel(message.screening.score.recommendation)} · {message.screening.score.total_score}/{message.screening.score.max_score}
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
                      )}
                    </div>
                  </motion.article>
                ))}
                <div ref={bottomRef} className="h-2" />
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 px-4 pb-4 pt-10 sm:px-6" style={{ background: "linear-gradient(to top, #f7f4ee 72%, rgba(247,244,238,0))" }}>
              <div className="mx-auto max-w-4xl">{composer}</div>
            </div>
          </section>
        )}
      </main>

      <AnimatePresence>
        {showConsent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              className="w-full max-w-3xl overflow-x-hidden rounded-3xl bg-[#fffdf8] shadow-2xl"
            >
              <div className="bg-[#101828] p-5 text-white sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="mb-4 grid h-11 w-11 place-items-center rounded-2xl bg-white/10 sm:h-12 sm:w-12">
                      <LockKeyhole size={20} />
                    </div>
                    <h2 className="text-2xl leading-tight text-white sm:text-3xl">{consentAccepted ? "Data notice" : "Before you start"}</h2>
                    <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
                      Vaakya organizes caregiver observations for screening support,
                      but it does not diagnose autism or replace clinical evaluation.
                    </p>
                  </div>
                  <button type="button" onClick={() => setShowConsent(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 transition hover:bg-white/15">
                    <X size={17} />
                  </button>
                </div>
              </div>

              <div className="min-w-0 p-5 sm:p-7">
                <div className="grid gap-3 md:grid-cols-3">
                  <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
                    <FileText size={18} className="text-brand" />
                    <p className="mt-3 text-sm font-black text-ink-strong">What is collected</p>
                    <p className="mt-1 break-words text-xs leading-5 text-ink-muted">Chat text, voice transcripts, structured indicators, scores, and timestamps.</p>
                  </div>
                  <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
                    <AudioLines size={18} className="text-brand" />
                    <p className="mt-3 text-sm font-black text-ink-strong">Why it is collected</p>
                    <p className="mt-1 break-words text-xs leading-5 text-ink-muted">To improve screening quality and support clinical validation.</p>
                  </div>
                  <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
                    <ShieldCheck size={18} className="text-brand" />
                    <p className="mt-3 text-sm font-black text-ink-strong">How it is protected</p>
                    <p className="mt-1 break-words text-xs leading-5 text-ink-muted">Handled privately with consent, retention, and secure role-based access controls.</p>
                  </div>
                </div>

                <div className="mt-5 min-w-0 rounded-2xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] p-4">
                  <p className="break-words text-sm leading-6 text-ink-body">
                    Continue only if you are comfortable with this research data capture. Do not share emergency
                    concerns here; contact local medical services or a clinician for urgent safety issues.
                  </p>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  {consentAccepted ? (
                    <button type="button" onClick={() => setShowConsent(false)} className="btn-primary">
                      OK
                      <CheckCircle2 size={16} />
                    </button>
                  ) : (
                    <>
                      <Link href="/" className="btn-secondary">
                        Back to home
                        <ArrowLeft size={15} />
                      </Link>
                      <button type="button" onClick={acceptConsent} className="btn-primary">
                        I understand and agree
                        <CheckCircle2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
