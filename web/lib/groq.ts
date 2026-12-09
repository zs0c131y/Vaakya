import "server-only"

export const GROQ_CHAT_COMPLETIONS_URL = "https://api.groq.com/openai/v1/chat/completions"

// Groq retires models periodically (llama-3.3-70b-versatile was removed and
// every request started returning 404 model_not_found). Keep the model in one
// place and allow an override so a future retirement can be handled with a
// config change instead of a redeploy.
export const GROQ_CHAT_MODEL = process.env.GROQ_CHAT_MODEL?.trim() || "openai/gpt-oss-120b"

// gpt-oss is a reasoning model. Reasoning tokens count against max_tokens, so
// keep the effort low for these short, latency-sensitive calls and leave the
// reasoning text out of the response.
export const GROQ_CHAT_OPTIONS = {
  model: GROQ_CHAT_MODEL,
  reasoning_effort: "low",
  include_reasoning: false,
} as const

export class GroqUpstreamError extends Error {
  readonly status: number
  readonly code: string | null

  constructor(status: number, code: string | null) {
    super(`Groq request failed with status ${status}${code ? ` (${code})` : ""}`)
    this.name = "GroqUpstreamError"
    this.status = status
    this.code = code
  }
}

/** Builds an error from a failed Groq response without keeping the upstream body, which can echo user content. */
export async function groqErrorFromResponse(response: Response) {
  let code: string | null = null
  try {
    const body = (await response.json()) as { error?: { code?: unknown } }
    if (typeof body?.error?.code === "string") code = body.error.code.slice(0, 64)
  } catch {
    // The body was not JSON; the status code is still enough to diagnose.
  }
  return new GroqUpstreamError(response.status, code)
}
