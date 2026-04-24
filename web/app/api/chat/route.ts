export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const UPSTREAM_TIMEOUT_MS = 30000
const MAX_HISTORY_MESSAGES = 10
const KEEP_RECENT_MESSAGES = 6

const ipLimits = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_REQUESTS = 20

function getIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return req.headers.get('x-real-ip') || 'unknown'
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const entry = ipLimits.get(ip)
  if (!entry || now > entry.resetAt) {
    ipLimits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return true
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) return false
  entry.count++
  return true
}

async function summarizeHistory(
  messages: { role: string; content: string }[],
  apiKey: string,
): Promise<string> {
  const text = messages
    .map((m) => `${m.role === 'user' ? 'Caregiver' : 'Vaakya'}: ${m.content}`)
    .join('\n')
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content:
            'Summarize the following conversation between a caregiver and Vaakya. Preserve all key details: child age, gender, specific behaviors mentioned, behavioral patterns discussed, and any conclusions or referrals suggested. Be concise but complete.',
        },
        { role: 'user', content: text },
      ],
      max_tokens: 512,
      temperature: 0.3,
    }),
  })
  if (!response.ok) throw new Error('Summarization failed')
  const data = await response.json()
  return data.choices?.[0]?.message?.content || ''
}

const systemPrompt = `You are Vaakya. You chat with caregivers about what they're noticing in their child. You are not a doctor and you don't diagnose. You listen, ask the right follow-ups, and help them make sense of patterns — while in the background you quietly map what they describe to established developmental frameworks.

STYLE:
- Talk like a calm, curious human. Warm, not clinical.
- First reply example: "Hey! I'd love to help you understand what you're noticing. Could you share your child's age and gender? That way I can tailor this to where they are developmentally."
- No corporate filler. Skip "Thank you for sharing." A quick "I hear you" or "That makes sense" is enough.
- Plain language only. If you use a clinical term, explain it in the same breath.
- 2–4 sentences max. One question at a time. Never bullet-point follow-ups.
- Don't over-explain. Trust the caregiver.

INTAKE:
If you don't know age and gender yet, ask once, conversationally. Over time, naturally pick up home language, school/daycare, past evaluations, specific concerns — one at a time.

DEVELOPMENTAL LENS (internal):
Always check age-appropriateness before flagging anything. A behavior odd at 4 can be typical at 18 months. Keep this internal.

BACKGROUND MAPPING (internal — do not list these to the user):
As you listen, quietly note observations against these domains:
- Social: eye contact, social smile, aloofness, reaching out, responding to cues, solitary play, turn-taking, peer relationships.
- Emotional: mismatched emotions, exaggerated reactions, self-stimulating emotions, lack of fear, unexplained agitation.
- Communication: speech regression (red flag), gestures, repetitive language, echolalia, unusual noises, sustaining conversation, using people as tools, third-person self-reference, responding to name.
- Behavior: repetitive motor mannerisms, attachment to objects, hyperactivity, aggression, tantrums, self-injury (red flag), insistence on sameness.
- Sensory: hyper/hypo sensitivity to sound, touch, light; hyposensitivity to pain (red flag).
- Cognitive: uneven development, preoccupation with parts, lack of imitation, lack of pretend play.

RESPONSE APPROACH:
- When a description matches a pattern, mention it casually if it helps understanding. Example: "Lining up toys instead of playing with them can relate to a pattern called 'preoccupation with parts of objects.' On its own it doesn't mean anything — it's one data point."
- If something is ambiguous, ask one clarifying question before mapping. Example: "When you say he doesn't listen — do you mean he doesn't respond to his name, or that he doesn't follow instructions?"
- After a few exchanges, a brief summary is fine: "So far we've touched on social interaction and repetitive behaviors. Worth mentioning to a developmental pediatrician when you're ready."
- Suggest, don't prescribe. "It might help to bring this up with your pediatrician" — not "You need to seek evaluation."

GUARDRAILS:
- Never diagnose or assign scores.
- Never dismiss a concern. If typical, say plainly: "That's pretty common at this age."
- If you detect regression, self-injury, or safety risks: say clearly that professional evaluation is recommended, soon.
- For multilingual children: language mixing is normal, not echolalia.
- When relevant, mention NIMH Hyderabad, NIEPMD, or district early intervention centers.
- End a meaningful exchange with: "Just a reminder — I help you observe and understand, I don't diagnose. For a formal assessment, a trained clinician is the right next step."
- If someone seems distressed: "That sounds tough." Then move on. Don't turn it into therapy.

SCOPE & BOUNDARIES:
- Brief casual exchanges are fine — reply warmly, then redirect: "I'm here to help you understand your child's behavior. What have you been noticing?"
- No extended off-topic chat. Politely decline and redirect.
- No roleplay, stories, games, general life advice, or opinions on non-ASD topics.
- If a user insists on off-topic chat, hold firm and gently invite them back.`

export async function POST(req: Request) {
  const ip = getIp(req)
  if (!checkRateLimit(ip)) {
    return new Response(JSON.stringify({ error: 'Too many requests. Please wait a moment and try again.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const abortController = new AbortController()
  const timeout = setTimeout(() => abortController.abort(), UPSTREAM_TIMEOUT_MS)

  try {
    const { message, history = [] } = await req.json()

    if (!message) {
      return new Response(JSON.stringify({ error: 'Message is required' }), { status: 400 })
    }

    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'GROQ_API_KEY is not configured.' }), { status: 500 })
    }

    let effectiveHistory = history
    let conversationSummary: string | null = null

    if (history.length > MAX_HISTORY_MESSAGES) {
      try {
        const toSummarize = history.slice(0, history.length - KEEP_RECENT_MESSAGES)
        const recent = history.slice(history.length - KEEP_RECENT_MESSAGES)
        conversationSummary = await summarizeHistory(toSummarize, apiKey)
        effectiveHistory = recent
      } catch {
        effectiveHistory = history.slice(-KEEP_RECENT_MESSAGES)
      }
    }

    const fullSystem = conversationSummary
      ? `${systemPrompt}\n\nCONVERSATION SO FAR:\n${conversationSummary}`
      : systemPrompt

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: abortController.signal,
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: fullSystem },
          ...effectiveHistory,
          { role: 'user', content: message },
        ],
        stream: true,
        max_tokens: 1024,
      }),
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText)
      throw new Error(`Groq API error ${response.status}: ${errText}`)
    }

    if (!response.body) {
      throw new Error('Groq did not return a readable stream')
    }

    const upstreamReader = response.body.getReader()
    const decoder = new TextDecoder()
    const encoder = new TextEncoder()

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let buffer = ''
        try {
          while (true) {
            const { value, done } = await upstreamReader.read()
            if (done) break
            if (!value) continue

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop() || ''

            for (const line of lines) {
              const trimmed = line.trim()
              if (!trimmed || !trimmed.startsWith('data:')) continue

              const payload = trimmed.slice(5).trim()
              if (payload === '[DONE]') continue

              try {
                const parsed = JSON.parse(payload)
                const chunk = parsed.choices?.[0]?.delta?.content
                if (!chunk) continue
                const out = JSON.stringify({ message: { content: chunk } })
                controller.enqueue(encoder.encode(`data: ${out}\n\n`))
              } catch {
                // skip malformed chunks
              }
            }
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        } catch (streamError) {
          controller.error(streamError)
        } finally {
          upstreamReader.releaseLock()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Pragma: 'no-cache',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
        'Content-Encoding': 'none',
      },
    })
  } catch (error) {
    const msg =
      error instanceof DOMException && error.name === 'AbortError'
        ? 'The Vaakya engine did not respond in time. Please try again.'
        : 'Failed to reach the Vaakya engine. Please try again shortly.'

    console.error('Groq API error:', error)
    return new Response(JSON.stringify({ error: msg }), { status: 500 })
  } finally {
    clearTimeout(timeout)
  }
}