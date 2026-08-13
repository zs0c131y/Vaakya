export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { clientIp, clinicalPilotRateLimiter } from '@/lib/rate-limit'

const MAX_AUDIO_BYTES = 12 * 1024 * 1024
const ALLOWED_AUDIO_TYPES = new Set([
  'audio/mpeg',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/webm',
  'audio/x-wav',
])

export async function POST(req: Request) {
  const limit = clinicalPilotRateLimiter.check(`transcribe:${clientIp(req)}`, 6, 60_000)
  if (!limit.allowed) {
    return new Response(JSON.stringify({ error: 'Too many transcription requests. Please wait before trying again.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': String(limit.retryAfterSeconds) },
    })
  }
  try {
    const contentLength = Number(req.headers.get('content-length') || 0)
    if (Number.isFinite(contentLength) && contentLength > MAX_AUDIO_BYTES + 256 * 1024) {
      return new Response(JSON.stringify({ error: 'Upload an audio recording no larger than 12 MB.' }), { status: 413 })
    }
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return new Response(JSON.stringify({ error: 'Audio file is required.' }), { status: 400 })
    }
    if (!ALLOWED_AUDIO_TYPES.has(file.type) || file.size === 0 || file.size > MAX_AUDIO_BYTES) {
      return new Response(JSON.stringify({ error: 'Upload an audio recording no larger than 12 MB.' }), { status: 400 })
    }

    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'Voice transcription is temporarily unavailable.' }), { status: 500 })
    }

    const groqForm = new FormData()
    groqForm.append('file', file)
    groqForm.append('model', 'whisper-large-v3-turbo')
    groqForm.append('response_format', 'json')

    const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: groqForm,
    })

    if (!response.ok) {
      console.error(JSON.stringify({ level: 'error', event: 'transcription_upstream_failed', status: response.status }))
      return new Response(JSON.stringify({ error: 'Transcription failed. Please try again or type your message.' }), { status: 502 })
    }

    const data = await response.json()
    const text = data.text?.trim() || ''

    if (!text) {
      return new Response(JSON.stringify({ error: 'Could not detect speech. Please try again or type your message.' }), { status: 422 })
    }

    return new Response(JSON.stringify({ text }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error(JSON.stringify({ level: 'error', event: 'transcription_failed', errorName: error instanceof Error ? error.name : 'UnknownError' }))
    return new Response(JSON.stringify({ error: 'Transcription failed. Please try again or type your message.' }), { status: 500 })
  }
}
