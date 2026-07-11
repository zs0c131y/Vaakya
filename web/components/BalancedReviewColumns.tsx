"use client"

import { ReactNode, useEffect, useRef, useState } from "react"

type ScrollMode = "none" | "conversation" | "evidence"

// Keep the transcript usable when the supporting evidence column contains only
// a compact score or label card.
const MIN_CONVERSATION_PANEL_HEIGHT = 480

export default function BalancedReviewColumns({
  conversation,
  evidence,
  balanced = true,
}: {
  conversation: ReactNode
  evidence: ReactNode
  balanced?: boolean
}) {
  const conversationOuterRef = useRef<HTMLDivElement>(null)
  const evidenceOuterRef = useRef<HTMLDivElement>(null)
  const conversationInnerRef = useRef<HTMLDivElement>(null)
  const evidenceInnerRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<number | null>(null)
  const lastLayoutRef = useRef<{ mode: ScrollMode; height: number | null }>({ mode: "none", height: null })
  const [mode, setMode] = useState<ScrollMode>("none")
  const [height, setHeight] = useState<number | null>(null)

  useEffect(() => {
    const commit = (nextMode: ScrollMode, nextHeight: number | null) => {
      const previous = lastLayoutRef.current
      const sameMode = previous.mode === nextMode
      const sameHeight =
        previous.height === nextHeight ||
        (previous.height !== null && nextHeight !== null && Math.abs(previous.height - nextHeight) < 4)

      if (sameMode && sameHeight) return

      lastLayoutRef.current = { mode: nextMode, height: nextHeight }
      setMode(nextMode)
      setHeight(nextHeight)
    }

    const measure = () => {
      if (!balanced) {
        commit("none", null)
        return
      }
      if (window.innerWidth < 1024) {
        commit("none", null)
        return
      }

      const conversationNode = conversationInnerRef.current
      const evidenceNode = evidenceInnerRef.current
      if (!conversationNode || !evidenceNode) return

      const conversationBody = conversationNode.querySelector<HTMLElement>("[data-review-conversation-body]")
      const conversationCard = conversationBody?.parentElement
      const conversationHeader = conversationBody?.previousElementSibling as HTMLElement | null
      const conversationHeight = Math.ceil(
        conversationBody && conversationHeader && conversationCard
          ? conversationHeader.offsetHeight +
              conversationBody.scrollHeight +
              (conversationCard.offsetHeight - conversationHeader.offsetHeight - conversationBody.offsetHeight)
          : conversationNode.scrollHeight,
      )
      const evidenceHeight = Math.ceil(evidenceNode.scrollHeight)
      const difference = Math.abs(conversationHeight - evidenceHeight)

      if (difference < 12) {
        commit("none", null)
        return
      }

      if (conversationHeight > evidenceHeight) {
        commit("conversation", Math.max(evidenceHeight, MIN_CONVERSATION_PANEL_HEIGHT))
      } else {
        commit("evidence", conversationHeight)
      }
    }

    const update = () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null
        measure()
      })
    }

    update()

    const observer = new ResizeObserver(update)
    if (conversationInnerRef.current) observer.observe(conversationInnerRef.current)
    if (evidenceInnerRef.current) observer.observe(evidenceInnerRef.current)
    window.addEventListener("resize", update)

    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
      observer.disconnect()
      window.removeEventListener("resize", update)
    }
  }, [balanced])

  const conversationStyle = mode === "conversation" && height ? { height } : undefined
  const evidenceStyle = mode === "evidence" && height ? { height } : undefined

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] xl:gap-5 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_390px]">
      <div
        ref={conversationOuterRef}
        style={conversationStyle}
        data-scroll-mode={mode}
        className={mode === "conversation" ? "min-h-0 overflow-hidden lg:sticky lg:top-4 xl:top-5" : ""}
      >
        <div ref={conversationInnerRef} className="h-full">
          {conversation}
        </div>
      </div>
      <div
        ref={evidenceOuterRef}
        style={evidenceStyle}
        className={balanced ? (mode === "evidence" ? "min-h-0 overflow-y-auto pr-1 lg:sticky lg:top-4 xl:top-5" : "lg:sticky lg:top-4 xl:top-5") : ""}
      >
        <div ref={evidenceInnerRef}>{evidence}</div>
      </div>
    </div>
  )
}
