import "server-only"

import { GroqUpstreamError } from "@/lib/groq"

export function logServerError(event: string, error?: unknown) {
  const errorName = error instanceof Error ? error.name : "UnknownError"
  const upstream =
    error instanceof GroqUpstreamError ? { upstreamStatus: error.status, upstreamCode: error.code } : {}
  console.error(JSON.stringify({ level: "error", event, errorName, ...upstream }))
}
