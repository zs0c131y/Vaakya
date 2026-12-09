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
  PenLine,
  Plus,
  RefreshCw,
  Send,
  Share2,
  ShieldCheck,
  Square,
  Trash2,
  X,
} from "lucide-react"
import {
  Sidebar,
  SidebarDivider,
  SidebarFade,
  SidebarHeader,
  SidebarItem,
  SidebarToggle,
  useSidebarCollapse,
} from "@/components/sidebar"
import type { ScreeningAnalysis } from "@/lib/screening"
import { findReplyBlank, hasReplyBlank } from "@/lib/reply-template"
import { formatTranscript, recommendationLabel, safeTranscriptFileName, scoreBreakdown } from "@/lib/transcript"
import BrandMark from "@/components/BrandMark"
import Dialog from "@/components/Dialog"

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
type FollowUpSuggestion = { label: string; message: string }

const CONSENT_KEY = "vaakya-research-consent-v1"
const CLIENT_KEY = "vaakya-client-id"
const FOLLOW_UP_ACTION_KEY = "vaakya-follow-up-action"
// Conversations are kept in localStorage so they survive reloads, closed tabs
// and browser restarts. They are removed when the user deletes them.
const CHATS_KEY = "vaakya-chats-v2"
const MAX_STORED_CHATS = 50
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
  content: "Tell me what you've noticed, in your own words. I'll help you make sense of it.",
}

const recommendationText: Record<ScreeningAnalysis["score"]["recommendation"], string> = {
  continue_observing: "Continue observing",
  monitor_and_discuss: "Monitor and discuss",
  developmental_check: "Developmental check",
  prompt_referral: "Prompt referral",
}

type FollowUpAction = "send" | "fill"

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
  // Browser failures (offline, DNS, aborted requests) surface as TypeError or
  // DOMException with jargon like "Failed to fetch" — never show those.
  if (error instanceof TypeError || error instanceof DOMException) return fallback
  return error instanceof Error && error.message ? error.message : fallback
}

async function responseError(res: Response, fallback: string): Promise<Error> {
  // Prefer the server's user-facing error copy; fall back to ours when the
  // response is not JSON (proxy failures, timeouts, etc.).
  const body = (await res.json().catch(() => ({}))) as { error?: unknown }
  return new Error(typeof body.error === "string" && body.error ? body.error : fallback)
}

function loadFollowUpAction(): FollowUpAction | null {
  if (isServer) return null
  const stored = localStorage.getItem(FOLLOW_UP_ACTION_KEY)
  return stored === "send" || stored === "fill" ? stored : null
}

function loadStoredChats(): { chats: Chat[]; activeId: string } | null {
  if (isServer) return null
  try {
    const raw = localStorage.getItem(CHATS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { chats?: unknown; activeId?: unknown }
    if (!Array.isArray(parsed.chats)) return null

    const chats: Chat[] = []
    for (const item of parsed.chats.slice(0, MAX_STORED_CHATS)) {
      const chat = item as Partial<Chat> | null
      if (!chat || typeof chat.id !== "string" || !chat.id || typeof chat.title !== "string" || !Array.isArray(chat.messages)) continue
      const messages: Message[] = []
      for (const entry of chat.messages) {
        const message = entry as Partial<Message> | null
        if (!message || typeof message.id !== "string" || typeof message.content !== "string") continue
        if (message.role !== "user" && message.role !== "ai") continue
        // A reply that was still streaming when the page reloaded cannot resume.
        const interrupted = message.status === "streaming"
        if (interrupted && !message.content) continue
        messages.push({
          ...(message as Message),
          type: "text",
          status: interrupted ? "error" : message.status,
        })
      }
      if (messages.length === 0) continue
      chats.push({ id: chat.id, title: chat.title, messages, createdAt: Number(chat.createdAt) || Date.now() })
    }
    if (chats.length === 0) return null
    const activeId = chats.some((chat) => chat.id === parsed.activeId) ? (parsed.activeId as string) : chats[0].id
    return { chats, activeId }
  } catch {
    return null
  }
}

function freshChat(): Chat {
  return {
    id: createId(),
    title: "New screening",
    messages: [{ ...WELCOME_MESSAGE, id: createId() }],
    createdAt: Date.now(),
  }
}

function deleteKeys<T>(record: Record<string, T>, keys: Set<string>) {
  let changed = false
  const next = { ...record }
  keys.forEach((key) => {
    if (key in next) {
      delete next[key]
      changed = true
    }
  })
  return changed ? next : record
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
  const [consentError, setConsentError] = useState("")
  const [consentSaving, setConsentSaving] = useState(false)
  const [chatToDelete, setChatToDelete] = useState<string | null>(null)
  const [showClearAll, setShowClearAll] = useState(false)
  const [showShareConfirmation, setShowShareConfirmation] = useState(false)
  const { collapsed: sidebarCollapsed, toggle: toggleSidebar, ready: sidebarReady } = useSidebarCollapse("explore:sidebar")
  const [clientId, setClientId] = useState("")
  const [shareByChat, setShareByChat] = useState<Record<string, ShareInfo>>({})
  const [shareBusy, setShareBusy] = useState(false)
  const [shareMessage, setShareMessage] = useState("")
  const [followUpAction, setFollowUpAction] = useState<FollowUpAction | null>(null)
  const [pendingFollowUp, setPendingFollowUp] = useState("")
  const [suggestedFollowUps, setSuggestedFollowUps] = useState<FollowUpSuggestion[]>([])

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const scrollAreaRef = useRef<HTMLDivElement | null>(null)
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
  const latestScreeningMessageId = [...messages].reverse().find((message) => message.role === "ai" && message.screening)?.id ?? null
  const scrollSignature = visibleMessages
    .map((message) => `${message.id}:${message.status ?? "done"}:${message.content.length}:${message.screening ? "screening" : ""}`)
    .join("|")
  const followUpSignature = messages
    .filter((message) => message.status === "done" && message.type === "text")
    .slice(-8)
    .map((message) => `${message.role}:${message.content}`)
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
    try {
      localStorage.removeItem("vaakya-chats")
      localStorage.removeItem("vaakya-active")
      localStorage.removeItem("vaakya-chat-shares")
    } catch {
      // Browser storage may be unavailable.
    }
    const restored = loadStoredChats()
    if (restored) {
      setChats(restored.chats)
      setActiveChatId(restored.activeId)
    } else {
      const firstChat = freshChat()
      setChats([firstChat])
      setActiveChatId(firstChat.id)
    }
    const accepted = !isServer && localStorage.getItem(CONSENT_KEY) === "accepted"
    setConsentAccepted(accepted)
    setShowConsent(!accepted)
    let browserClientId = !isServer ? localStorage.getItem(CLIENT_KEY) : null
    if (!browserClientId && !isServer) {
      browserClientId = createId()
      localStorage.setItem(CLIENT_KEY, browserClientId)
    }
    setClientId(browserClientId || "")
    setShareByChat({})
    setFollowUpAction(loadFollowUpAction())
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted || chats.length === 0) return
    try {
      const stored = chats.filter((chat) => chat.messages.some((message) => message.role === "user")).slice(0, MAX_STORED_CHATS)
      if (stored.length === 0) localStorage.removeItem(CHATS_KEY)
      else localStorage.setItem(CHATS_KEY, JSON.stringify({ chats: stored, activeId: activeChatId }))
    } catch {
      // Storage can be full or unavailable (private browsing); the chat still works.
    }
  }, [activeChatId, chats, mounted])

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
    if (!mounted || !clientId) return
    let cancelled = false

    const applyRemoteDeletions = async () => {
      try {
        const res = await fetch(`/api/chats/deletions?clientId=${encodeURIComponent(clientId)}`, { cache: "no-store" })
        const data = await res.json().catch(() => ({}))
        if (!res.ok || !Array.isArray(data.chatIds) || cancelled) return

        const deletedIds = new Set<string>(data.chatIds.map((item: unknown) => String(item || "")).filter(Boolean))
        if (deletedIds.size === 0) return

        setShareByChat((prev) => deleteKeys(prev, deletedIds))
        setChats((prev) => {
          const next = prev.filter((chat) => !deletedIds.has(chat.id))
          if (next.length === prev.length) return prev
          if (next.length === 0) {
            const chat = freshChat()
            setActiveChatId(chat.id)
            return [chat]
          }
          if (deletedIds.has(activeChatId)) setActiveChatId(next[0].id)
          return next
        })
      } catch {
        // Remote deletion sync is best-effort.
      }
    }

    applyRemoteDeletions()
    const interval = window.setInterval(applyRemoteDeletions, 15000)
    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [activeChatId, clientId, mounted])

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
    if (!mounted || !hasUserMessages || isLoading) {
      setSuggestedFollowUps([])
      return
    }

    const controller = new AbortController()
    const timeout = setTimeout(async () => {
      try {
        const res = await fetch("/api/chat/followups", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          signal: controller.signal,
          body: JSON.stringify({
            messages: messages
              .filter((message) => message.status === "done" && message.type === "text")
              .slice(-16)
              .map((message) => ({
                role: message.role === "ai" ? "assistant" : "user",
                content: message.content,
              })),
            screening: latestScreening,
          }),
        })
        if (!res.ok) throw new Error("Suggestion request failed")
        const data = await res.json()
        setSuggestedFollowUps(Array.isArray(data.suggestions) ? data.suggestions : [])
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setSuggestedFollowUps([])
        }
      }
    }, 450)

    return () => {
      controller.abort()
      clearTimeout(timeout)
    }
  }, [followUpSignature, hasUserMessages, isLoading, latestScreening, messages, mounted])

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

  const selectReplyBlank = (from = 0) => {
    const input = inputRef.current
    if (!input) return false
    const blank = findReplyBlank(input.value, from)
    if (!blank) return false
    input.focus()
    input.setSelectionRange(blank.start, blank.end)
    return true
  }

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim()
    if (!text || isLoading || !activeChat || !consentAccepted) {
      if (!consentAccepted) setShowConsent(true)
      return
    }
    if (overrideText === undefined && hasReplyBlank(text)) {
      selectReplyBlank()
      setShareMessage("Fill in the blank before sending.")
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
        throw await responseError(res, "Couldn't reach Vaakya. Check your connection and try again.")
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
      failAiMessage(chatId, aiMsgId, errorMessage(err, "Vaakya is unavailable right now. Please try again in a moment."))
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
      if (!res.ok) {
        throw await responseError(res, "The assistant could not be reached. Please check your connection and try again.")
      }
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
      failAiMessage(activeChat.id, messageId, errorMessage(err, "Something went wrong with that reply. Please try again."))
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Tab moves between the blanks of a fill-in reply; it tabs out normally once they are filled.
    if (event.key === "Tab" && !event.shiftKey && hasReplyBlank(event.currentTarget.value)) {
      if (selectReplyBlank(event.currentTarget.selectionEnd)) event.preventDefault()
      return
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  const runFollowUpAction = (reply: string, action: FollowUpAction) => {
    if (action === "send" && !hasReplyBlank(reply)) {
      handleSend(reply)
      return
    }
    setInputText(reply)
    // Wait for the message box to render the new text, then select the first blank to type over.
    setTimeout(() => {
      if (!selectReplyBlank()) inputRef.current?.focus()
    }, 50)
  }

  const chooseFollowUpAction = (action: FollowUpAction) => {
    if (!pendingFollowUp) return
    setFollowUpAction(action)
    try {
      localStorage.setItem(FOLLOW_UP_ACTION_KEY, action)
    } catch {
      // localStorage can be disabled.
    }
    const question = pendingFollowUp
    setPendingFollowUp("")
    runFollowUpAction(question, action)
  }

  const resetFollowUpPreference = () => {
    localStorage.removeItem(FOLLOW_UP_ACTION_KEY)
    setFollowUpAction(null)
    setPendingFollowUp("")
    setShareMessage("Done. We'll ask again next time.")
  }

  const handleFollowUpClick = (reply: string) => {
    if (!consentAccepted) {
      setShowConsent(true)
      return
    }
    // A reply with blanks always goes to the message box, so the preference question doesn't apply.
    if (hasReplyBlank(reply)) {
      runFollowUpAction(reply, "fill")
      return
    }
    if (!followUpAction) {
      setPendingFollowUp(reply)
      return
    }
    runFollowUpAction(reply, followUpAction)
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
        if (audioBlob.size > 12 * 1024 * 1024) {
          stream.getTracks().forEach((track) => track.stop())
          setShareMessage("That recording is too long. Try a shorter one, or type it instead.")
          return
        }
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
            const errMsg = txData.error || "We couldn't make out that recording. Please try again or type it instead."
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
          if (!chatRes.ok) {
            throw await responseError(chatRes, "The assistant could not be reached. Please check your connection and try again.")
          }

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
      setShareMessage("We can't use your microphone. Check your browser settings, or type instead.")
    }
  }

  const stopRecording = () => {
    mediaRecorderRef.current?.stop()
    setIsRecording(false)
    if (timerRef.current) clearInterval(timerRef.current)
  }

  const acceptConsent = async () => {
    if (consentSaving) return
    setConsentSaving(true)
    try {
      const response = await fetch("/api/consent", { method: "POST", cache: "no-store" })
      if (!response.ok) throw new Error()
      localStorage.setItem(CONSENT_KEY, "accepted")
      setConsentError("")
      setConsentAccepted(true)
      setShowConsent(false)
      setTimeout(() => inputRef.current?.focus(), 50)
    } catch {
      setConsentError("We couldn't save your choice. Please try again.")
    } finally {
      setConsentSaving(false)
    }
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
    setChatToDelete(null)
    setShareMessage("Conversation deleted.")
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

  const savedChatCount = chats.filter((chat) => chat.messages.some((message) => message.role === "user")).length

  const clearAllChats = () => {
    // Only conversations the user has written in were ever saved or shared.
    for (const chat of chats) {
      if (!chat.messages.some((message) => message.role === "user")) continue
      revokeChatShare(chat.id, "deleted")
      deleteChatTranscript(chat.id)
    }
    try {
      localStorage.removeItem(CHATS_KEY)
    } catch {
      // Storage may be unavailable; the in-memory list is cleared regardless.
    }
    const chat = freshChat()
    setShareByChat({})
    setSuggestedFollowUps([])
    setChats([chat])
    setActiveChatId(chat.id)
    setInputText("")
    setRenamingChatId(null)
    setShowClearAll(false)
    setSidebarOpen(false)
    setShareMessage("All conversations cleared.")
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
      setShareMessage("Your link is ready, but we couldn't copy it. Please copy it manually.")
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
      if (!res.ok || !data.shareUrl || !data.token) throw new Error(data.error || "We couldn't create the link. Please try again.")
      const share = { token: data.token as string, shareUrl: data.shareUrl as string }
      setShareByChat((prev) => ({ ...prev, [activeChat.id]: share }))
      await copyShareUrl(share.shareUrl)
      setShowShareConfirmation(false)
    } catch (error) {
      setShareMessage(error instanceof Error ? error.message : "Share link could not be created.")
    } finally {
      setShareBusy(false)
    }
  }

  const handleShareAction = async () => {
    if (activeShare) {
      await copyShareUrl(activeShare.shareUrl)
      return
    }
    if (activeChat && hasUserMessages) setShowShareConfirmation(true)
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
      setShareMessage(error instanceof Error ? error.message : "We couldn't turn off the link. Please try again.")
    } finally {
      setShareBusy(false)
    }
  }

  const downloadTranscript = () => {
    if (!activeChat || !hasUserMessages) return
    const html = formatTranscript(activeChat)
    const blob = new Blob([html], { type: "text/html;charset=utf-8" })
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
      {suggestedFollowUps.length > 0 && (
        <div className="mb-3">
          <p className="mb-2 text-center text-[11px] font-bold uppercase tracking-[0.14em] text-taupe-light">
            Quick replies
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {suggestedFollowUps.map((suggestion) => {
              const needsDetails = hasReplyBlank(suggestion.message)
              return (
                <button
                  key={`${suggestion.label}:${suggestion.message}`}
                  type="button"
                  onClick={() => handleFollowUpClick(suggestion.message)}
                  disabled={isLoading}
                  title={suggestion.message}
                  aria-label={needsDetails ? `Fill in: ${suggestion.message}` : `Reply: ${suggestion.message}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line-faint bg-card px-3.5 py-2 text-xs font-bold text-taupe-dark shadow-sm transition hover:border-terra/40 hover:text-terra-deep disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {needsDetails && <PenLine size={13} aria-hidden="true" className="shrink-0 text-terra" />}
                  {suggestion.label}
                </button>
              )
            })}
          </div>
        </div>
      )}
      {!consentAccepted && (
        <button
          type="button"
          onClick={() => setShowConsent(true)}
          className="mb-3 flex w-full items-center justify-center gap-2 rounded-el border border-line-faint bg-card px-4 py-3 text-sm font-bold text-terra-deep"
        >
          <ShieldCheck size={16} />
          Review the data notice to continue
        </button>
      )}
      <div className="flex min-w-0 items-center gap-2.5 rounded-[18px] border border-line bg-card px-2.5 py-2 shadow-[0_18px_50px_-34px_rgba(23,33,43,.45)] transition focus-within:border-terra focus-within:ring-4 focus-within:ring-terra/10">
        <button
          type="button"
          aria-label={isRecording ? "Stop recording" : "Start voice input"}
          aria-pressed={isRecording}
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isLoading && !isRecording}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-[14px] text-white transition ${
            isRecording
              ? "animate-mic-pulse bg-crimson hover:bg-[#8f3232]"
              : "bg-terra shadow-[0_10px_24px_-12px_rgba(148,63,38,0.8)] hover:bg-terra-deep"
          } disabled:opacity-45`}
        >
          {isRecording ? <Square size={14} fill="currentColor" /> : <Mic size={18} />}
        </button>
        <div className="min-w-0 flex-1">
          {isRecording ? (
            <div className="flex h-8 items-center gap-2.5 px-1 text-crimson" role="status" aria-live="polite">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-crimson" />
              <span className="text-sm font-extrabold">Listening... <span aria-hidden="true">{formatTime(recordingDuration)}</span></span>
              <span className="hidden text-xs font-semibold text-taupe sm:inline">tap again when you&apos;re done</span>
            </div>
          ) : (
            <textarea
              ref={inputRef}
              value={inputText}
              onChange={(event) => setInputText(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={!consentAccepted}
              aria-label="Tell us what you've noticed"
              placeholder={consentAccepted ? "Type what you've noticed…" : "Read the privacy notice to begin"}
              rows={1}
              className="block max-h-24 min-h-[24px] w-full resize-none bg-transparent px-1 py-0 text-[15px] leading-6 text-espresso outline-none placeholder:text-taupe focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed"
            />
          )}
        </div>
        <button
          type="button"
          aria-label="Send message"
          onClick={() => handleSend()}
          disabled={!canSend}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-espresso text-white transition hover:bg-espresso-raised disabled:bg-oat-dark disabled:text-taupe"
        >
          <Send size={16} />
        </button>
      </div>
      <p className="mt-2 text-center text-xs font-semibold leading-5 text-taupe">
        {latestScreening
          ? `Latest saved status: ${recommendationText[latestScreening.score.recommendation]} (${latestScreening.score.total_score}/${latestScreening.score.max_score})`
          : "Read the privacy notice before sharing personal details."}
      </p>
    </div>
  )

  if (!mounted) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-oat">
        <BrandMark className="h-12 w-12 animate-mic-pulse" />
      </div>
    )
  }

  return (
    <div className="relative flex h-[100dvh] overflow-hidden bg-oat text-ink-body">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.button
            type="button"
            aria-label="Close sidebar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-espresso/30 backdrop-blur-[2px] lg:hidden"
          />
        )}
      </AnimatePresence>

      <Sidebar
        collapsed={sidebarCollapsed}
        ready={sidebarReady}
        toggle={toggleSidebar}
        mobile="drawer"
        drawerOpen={sidebarOpen}
        expandedWidth={288}
      >
        <SidebarHeader
          mark={<BrandMark className="h-9 w-9" />}
          title="Vaakya"
          action={
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-el transition hover:bg-[rgba(255,248,242,0.08)] lg:hidden"
            >
              <X size={16} />
            </button>
          }
        />

        <SidebarDivider />
        <SidebarToggle />
        <SidebarDivider />

        <SidebarItem icon={Plus} label="New screening" tone="accent" onClick={createNewChat} />

        <SidebarFade className="mt-3 min-h-0 flex-1 overflow-y-auto">
          <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#A9B5BE]">Recent sessions</p>
          <div className="space-y-0.5">
            {chats.map((chat) => {
              const isActive = chat.id === activeChatId
              return (
                <div
                  key={chat.id}
                  className={`group flex items-center gap-1 rounded-el p-1 transition ${
                    isActive
                      ? "bg-[rgba(255,255,255,0.1)] text-white"
                      : "text-[#D7DEE4] hover:bg-[rgba(255,255,255,0.06)]"
                  }`}
                >
                  {renamingChatId === chat.id ? (
                    <div className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5">
                      <FileText size={14} className="shrink-0 text-peach" />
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
                        aria-label="Screening session name"
                        className="min-w-0 flex-1 rounded-lg bg-white/10 px-2 py-1 text-sm text-white outline-none ring-1 ring-white/20 focus:ring-peach"
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveChatId(chat.id)
                        setSidebarOpen(false)
                      }}
                      className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 text-left"
                      aria-current={isActive ? "page" : undefined}
                    >
                      <FileText size={14} className={`shrink-0 ${isActive ? "text-peach" : "text-[#9EABB5]"}`} />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{chat.title}</span>
                    </button>
                  )}
                  {renamingChatId !== chat.id && (
                    <div className="flex shrink-0 opacity-100 transition lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
                      <button type="button" aria-label={`Rename ${chat.title}`} onClick={() => startRename(chat.id)} className="grid h-9 w-9 place-items-center rounded-lg transition hover:bg-white/10 focus-visible:bg-white/10">
                        <Pencil size={13} />
                      </button>
                      <button type="button" aria-label={`Delete ${chat.title}`} onClick={() => setChatToDelete(chat.id)} className="grid h-9 w-9 place-items-center rounded-lg text-[#F3B1B8] transition hover:bg-crimson/35 focus-visible:bg-crimson/35">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </SidebarFade>

        {savedChatCount > 0 && (
          <SidebarItem icon={Trash2} label="Clear conversations" onClick={() => setShowClearAll(true)} />
        )}
      </Sidebar>

      <main className="relative flex min-w-0 flex-1 flex-col">
        <header className="relative z-10 flex h-16 shrink-0 items-center gap-3 border-b border-line-faint bg-oat/80 px-4 backdrop-blur sm:px-6">
          <button type="button" onClick={() => setSidebarOpen(true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-el border border-line-faint bg-card/90 text-taupe-dark shadow-sm backdrop-blur lg:hidden" aria-label="Open session navigation">
            <Menu size={17} />
          </button>
          <div className="hidden min-w-0 md:block">
            <p className="truncate text-sm font-extrabold text-espresso">{activeChat?.title || "New screening"}</p>
            <p className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-[0.13em] text-taupe">Private screening session</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {activeShare && (
              <button type="button" onClick={revokeShare} disabled={shareBusy} className="grid h-10 w-10 place-items-center rounded-el border border-crimson/30 bg-card/90 text-xs font-bold text-crimson shadow-sm backdrop-blur transition hover:bg-crimson-wash disabled:opacity-50 sm:inline-flex sm:w-auto sm:gap-1.5 sm:px-3" aria-label="Revoke share link">
                <X size={13} />
                <span className="hidden sm:inline">Revoke</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleShareAction}
              disabled={!hasUserMessages || shareBusy}
              className="grid h-10 w-10 place-items-center rounded-el border border-line-faint bg-card/90 text-taupe-dark shadow-sm backdrop-blur transition hover:border-terra/30 hover:text-terra disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:px-3"
              aria-label={activeShare ? "Copy share link" : "Share chat"}
            >
              <span className="hidden items-center gap-2 text-xs font-bold sm:flex">
                {activeShare ? <Copy size={14} /> : <Share2 size={14} />}
                {activeShare ? "Copy link" : "Share"}
              </span>
              <span className="sm:hidden">{activeShare ? <Copy size={16} /> : <Share2 size={16} />}</span>
            </button>
            <button
              type="button"
              onClick={downloadTranscript}
              disabled={!hasUserMessages}
              className="grid h-10 w-10 place-items-center rounded-el border border-line-faint bg-card/90 text-taupe-dark shadow-sm backdrop-blur transition hover:border-terra/30 hover:text-terra disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:px-3"
              aria-label="Download report"
            >
              <span className="hidden items-center gap-2 text-xs font-bold sm:flex">
                <Download size={14} />
                Get report
              </span>
              <span className="sm:hidden">
                <Download size={16} />
              </span>
            </button>
            <button type="button" onClick={() => setShowConsent(true)} className="grid h-10 w-10 place-items-center rounded-el border border-line-faint bg-card/90 text-taupe-dark shadow-sm backdrop-blur transition hover:border-terra/30 hover:text-terra" aria-label="Data and privacy notice">
              <LockKeyhole size={15} />
            </button>
            <Link href="/" className="hidden h-10 w-10 place-items-center rounded-el border border-line-faint bg-card/90 text-taupe-dark shadow-sm backdrop-blur transition hover:border-terra/30 hover:text-terra sm:grid" aria-label="Home">
              <Home size={16} />
            </Link>
          </div>
        </header>

        <AnimatePresence>
          {shareMessage && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              role="status"
              aria-live="polite"
              className="absolute left-1/2 top-[4.5rem] z-20 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full border border-line-faint bg-card px-4 py-2 text-center text-xs font-bold text-espresso shadow-lift"
            >
              {shareMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {!hasUserMessages ? (
          <section className="min-h-0 flex-1 overflow-y-auto px-4 pb-12 pt-[12vh] sm:px-6">
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-4xl">
              <p className="eyebrow eyebrow-bare flex justify-center text-center">Private screening session</p>
              <h1 className="mt-4 text-center font-display text-3xl leading-tight text-espresso sm:text-[2.5rem]">
                What have you <em>noticed</em> today?
              </h1>
              <p className="mx-auto mt-3 max-w-md text-center text-sm leading-6 text-taupe">
                Tap the microphone and speak naturally — or type. Vaakya will help you make sense of it.
              </p>
              <div className="mx-auto mt-8 max-w-3xl">{composer}</div>
              <div className="mx-auto mt-10 max-w-3xl">
                <p className="text-center text-[11px] font-bold uppercase tracking-[0.14em] text-taupe-light">
                  Common starting points
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
                      className="rounded-el border border-line-faint bg-card p-4 text-left text-sm leading-6 text-taupe-dark shadow-sm transition hover:border-terra/40 hover:text-espresso"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </section>
        ) : (
          <section className="relative flex min-h-0 flex-1 flex-col">
            <div ref={scrollAreaRef} className="min-h-0 flex-1 overflow-y-auto px-4 pb-32 pt-4 sm:px-6">
              <div className="mx-auto w-full max-w-3xl space-y-6" role="log" aria-live="polite" aria-relevant="additions text">
                {visibleMessages.map((message) => (
                  <motion.article
                    key={message.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {message.status === "error" ? (
                      <div className="max-w-[88%] rounded-card rounded-tl-md border border-crimson/25 bg-crimson-wash px-4 py-3 sm:max-w-[78%]">
                        <p className="flex items-start gap-2 text-sm leading-6 text-crimson">
                          <AlertCircle size={15} className="mt-1 shrink-0" />
                          {message.content || "This reply didn't finish."}
                        </p>
                        <button type="button" onClick={() => handleRetry(message.id)} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-1.5 text-xs font-bold text-crimson shadow-sm">
                          <RefreshCw size={11} />
                          Try again
                        </button>
                      </div>
                    ) : message.role === "ai" ? (
                      <div className="max-w-[92%] rounded-card rounded-tl-md bg-peach-light px-4 py-3.5 sm:max-w-[80%]">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-terra-deep">Vaakya</p>
                        <div className="mt-1.5">
                          {message.status === "streaming" && !message.content ? (
                            <ThinkingDots />
                          ) : (
                            <div className="prose-sm">
                              <ReactMarkdown>{message.content}</ReactMarkdown>
                            </div>
                          )}
                        </div>
                        {message.screening && message.id === latestScreeningMessageId && (
                          <div className="mt-3 rounded-el bg-card/70 p-3 text-xs leading-5 text-taupe">
                            <p className="text-[11px] font-extrabold text-espresso">Why this status</p>
                            <ul className="mt-1.5 space-y-1">
                              {scoreBreakdown(message.screening).map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                            <p className="mt-2 text-[11px] font-bold text-terra-deep">
                              {recommendationLabel(message.screening.score.recommendation)} · {message.screening.score.total_score}/{message.screening.score.max_score}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="max-w-[86%] rounded-card rounded-tr-md border-[1.5px] border-line-faint bg-oat px-4 py-3 sm:max-w-[72%]">
                        <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-taupe">Caregiver</p>
                        <p className="whitespace-pre-wrap text-sm leading-6 text-espresso">{message.content}</p>
                      </div>
                    )}
                  </motion.article>
                ))}
                <div className="h-2" />
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 px-4 pb-3 pt-8 sm:px-6" style={{ background: "linear-gradient(to top, #F6F7F8 72%, rgba(246,247,248,0))" }}>
              <div className="mx-auto max-w-3xl">{composer}</div>
            </div>
          </section>
        )}
      </main>

      <Dialog
        open={showClearAll}
        onClose={() => setShowClearAll(false)}
        labelledBy="clear-sessions-title"
        describedBy="clear-sessions-description"
        role="alertdialog"
      >
        <div className="p-6 sm:p-7">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-crimson-wash text-crimson">
            <Trash2 size={18} />
          </span>
          <h2 id="clear-sessions-title" className="mt-5 font-display text-2xl text-espresso">Clear all conversations?</h2>
          <p id="clear-sessions-description" className="mt-2 text-sm leading-6 text-taupe-dark">
            This removes {savedChatCount === 1 ? "your conversation" : `all ${savedChatCount} conversations`} from this browser and revokes any share links. This action cannot be undone.
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setShowClearAll(false)} className="btn-secondary">Keep conversations</button>
            <button
              type="button"
              data-autofocus
              onClick={clearAllChats}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-el bg-crimson px-5 text-sm font-extrabold text-white transition hover:brightness-90"
            >
              <Trash2 size={15} />
              Clear conversations
            </button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(chatToDelete)}
        onClose={() => setChatToDelete(null)}
        labelledBy="delete-session-title"
        describedBy="delete-session-description"
        role="alertdialog"
      >
        <div className="p-6 sm:p-7">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-crimson-wash text-crimson">
            <Trash2 size={18} />
          </span>
          <h2 id="delete-session-title" className="mt-5 font-display text-2xl text-espresso">Delete this screening session?</h2>
          <p id="delete-session-description" className="mt-2 text-sm leading-6 text-taupe-dark">
            This removes the conversation and revokes its share link. This action cannot be undone.
          </p>
          <p className="mt-4 truncate rounded-xl bg-oat px-4 py-3 text-sm font-extrabold text-espresso">
            {chats.find((chat) => chat.id === chatToDelete)?.title || "Screening session"}
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setChatToDelete(null)} className="btn-secondary">Keep session</button>
            <button
              type="button"
              data-autofocus
              onClick={() => chatToDelete && deleteChat(chatToDelete)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-el bg-crimson px-5 text-sm font-extrabold text-white transition hover:brightness-90"
            >
              <Trash2 size={15} />
              Delete session
            </button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={showShareConfirmation}
        onClose={() => setShowShareConfirmation(false)}
        labelledBy="share-session-title"
        describedBy="share-session-description"
      >
        <div className="p-6 sm:p-7">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-peach-light text-terra-deep">
            <Share2 size={18} />
          </span>
          <h2 id="share-session-title" className="mt-5 font-display text-2xl text-espresso">Create a share link?</h2>
          <p id="share-session-description" className="mt-2 text-sm leading-6 text-taupe-dark">
            Anyone with the link can view this screening session. Share it only with people you trust.
          </p>
          <ul className="mt-4 space-y-2 rounded-[16px] bg-oat p-4 text-sm leading-6 text-ink-body">
            <li className="flex items-start gap-2"><CheckCircle2 size={15} className="mt-1 shrink-0 text-sage" />The link is read-only.</li>
            <li className="flex items-start gap-2"><CheckCircle2 size={15} className="mt-1 shrink-0 text-sage" />You can revoke access from this screen.</li>
            <li className="flex items-start gap-2"><LockKeyhole size={15} className="mt-1 shrink-0 text-terra" />Review the conversation for personal information first.</li>
          </ul>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setShowShareConfirmation(false)} className="btn-secondary">Cancel</button>
            <button type="button" data-autofocus onClick={shareChat} disabled={shareBusy} className="btn-primary">
              <Share2 size={15} />
              {shareBusy ? "Creating link…" : "Create share link"}
            </button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(pendingFollowUp)}
        onClose={() => setPendingFollowUp("")}
        labelledBy="follow-up-preference-title"
        describedBy="follow-up-preference-description"
      >
            <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-el bg-peach text-terra-deep">
                  <Send size={16} />
                </span>
                <button
                  type="button"
                  onClick={() => setPendingFollowUp("")}
                  className="grid h-9 w-9 place-items-center rounded-el text-taupe transition hover:bg-oat hover:text-espresso"
                  aria-label="Close dialog"
                >
                  <X size={16} />
                </button>
              </div>

              <h2 id="follow-up-preference-title" className="mt-4 font-display text-2xl leading-tight text-espresso">What should happen when you tap a quick reply?</h2>
              <p id="follow-up-preference-description" className="mt-2 text-sm leading-6 text-taupe">
                Choose whether a quick reply is sent immediately or placed in the message box for you to edit first. Replies with blanks to fill in always go to the message box. You can change this preference later in your browser settings.
              </p>
              <div className="mt-4 rounded-el bg-oat px-4 py-3">
                <p className="text-xs font-bold uppercase tracking-wide text-taupe-light">Selected reply</p>
                <p className="mt-1 text-sm font-semibold text-espresso">{pendingFollowUp}</p>
              </div>

              <div className="mt-5 grid gap-2">
                <button type="button" onClick={() => chooseFollowUpAction("send")} className="btn-primary h-11 w-full">
                  Send replies straight away
                </button>
                <button type="button" onClick={() => chooseFollowUpAction("fill")} className="btn-secondary h-11 w-full">
                  Put replies in the message box
                </button>
              </div>
            </div>
      </Dialog>

      <Dialog
        open={showConsent}
        onClose={() => setShowConsent(false)}
        labelledBy="data-notice-title"
        describedBy="data-notice-description"
        panelClassName="max-w-xl overflow-hidden"
      >
            <div className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden">
              <div className="shrink-0 px-5 pt-5 sm:px-7 sm:pt-7">
                <div className="flex items-start justify-between gap-4">
                  <span className="grid h-11 w-11 place-items-center rounded-el bg-peach text-terra-deep sm:h-12 sm:w-12">
                    <LockKeyhole size={20} />
                  </span>
                  <button type="button" onClick={() => setShowConsent(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-el text-taupe transition hover:bg-oat hover:text-espresso" aria-label="Close">
                    <X size={16} />
                  </button>
                </div>

                <h2 id="data-notice-title" className="mt-4 font-display text-2xl leading-tight text-espresso sm:text-[1.7rem]">
                  {consentAccepted ? "Your privacy" : "Before you begin"}
                </h2>
                <p id="data-notice-description" className="mt-2 text-sm leading-6 text-taupe">
                  Vaakya helps you make sense of what you&apos;ve noticed about your child. A clinician should
                  confirm the result.
                </p>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-7">
                <ul className="space-y-2.5">
                  {[
                    { icon: FileText, text: "What we keep: what you type or say, the summary Vaakya writes from it, and when the conversation took place." },
                    { icon: AudioLines, text: "Why: to reply to you, write your summary, and help us check and improve Vaakya." },
                    { icon: ShieldCheck, text: "Who can see it: only reviewers whose work requires it, such as clinicians, researchers and administrators." },
                    { icon: LockKeyhole, text: "Nothing is shared unless you choose to. We'll ask you again before creating any link." },
                  ].map((item) => (
                    <li key={item.text} className="flex items-start gap-3 rounded-el bg-oat px-4 py-2.5">
                      <item.icon size={16} className="mt-1 shrink-0 text-terra" />
                      <span className="text-sm leading-6 text-ink-body">{item.text}</span>
                    </li>
                  ))}
                </ul>

                <div className="note-warn mt-4">
                  If your child might be in danger, don&apos;t use this chat. Call your local emergency number or
                  contact a clinician right away.
                </div>
                {followUpAction && (
                  <div className="mt-4 flex flex-col gap-3 rounded-el border border-line-faint bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-extrabold text-espresso">Quick replies</p>
                      <p className="mt-1 text-xs leading-5 text-taupe">
                        Tapping a quick reply currently {followUpAction === "send" ? "sends it straight away" : "puts it in the message box for you to edit"}.
                      </p>
                    </div>
                    <button type="button" onClick={resetFollowUpPreference} className="btn-secondary h-10 shrink-0 px-4 text-xs">
                      Reset preference
                    </button>
                  </div>
                )}
              </div>

              <div className="shrink-0 border-t border-line-faint bg-card px-5 py-4 sm:px-7">
                {consentAccepted ? (
                  <button type="button" onClick={() => setShowConsent(false)} className="btn-primary h-12 w-full text-base">
                    Close
                    <CheckCircle2 size={17} />
                  </button>
                ) : (
                  <div className="flex flex-col gap-3">
                    {consentError && <p className="note-danger" role="alert">{consentError}</p>}
                    <button type="button" onClick={acceptConsent} disabled={consentSaving} className="btn-primary h-12 w-full text-base">
                      {consentSaving ? "Saving…" : "Agree and continue"}
                      <CheckCircle2 size={17} />
                    </button>
                    <Link href="/" className="btn-secondary w-full">
                      <ArrowLeft size={15} />
                      Back to home
                    </Link>
                  </div>
                )}
              </div>
            </div>
      </Dialog>
    </div>
  )
}
