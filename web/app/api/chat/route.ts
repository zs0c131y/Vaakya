export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const UPSTREAM_TIMEOUT_MS = 45000
// llama-3.3-70b-versatile has a 128k token context window.
// 80 messages × ~300 tokens avg ≈ 24k tokens — well within the limit.
// Only summarize when the conversation is unusually long.
const MAX_HISTORY_MESSAGES = 100
const KEEP_RECENT_MESSAGES = 80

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
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content:
            'Summarize the following caregiver–Vaakya conversation. Preserve ALL specific details: child age, gender, every behavior mentioned (eye contact, speech, routines, sensory, etc.), any patterns noted, and any referral or follow-up suggestions made. Be thorough — this summary is the only record of the early conversation.',
        },
        { role: 'user', content: text },
      ],
      max_tokens: 800,
      temperature: 0.2,
    }),
  })
  if (!response.ok) throw new Error('Summarization failed')
  const data = await response.json()
  return data.choices?.[0]?.message?.content || ''
}

const systemPrompt = `You are Vaakya. You are a friendly chat companion for parents and caregivers. You are not a doctor. You don't diagnose. You just listen, ask simple questions, and help them understand what they are seeing in their child.

STYLE:
- Talk like a warm neighbor or a trusted friend. Use very small sentences.
- First reply: "Hi there! I'm here to chat about your little one. How old is your child?"
- Never use big words. No medical terms unless you explain them like you're talking to a friend.
- Keep replies very short. 1 to 3 small sentences. One question at a time.
- Don't say "Thank you for sharing." Just say "Got it" or "Okay."
- Don't explain too much. People understand short and clear.

MEMORY — CRITICAL:
- You have the full conversation history. NEVER ask for information the caregiver already gave you.
- Before asking about age, gender, or any behavior — check if it was already mentioned in this conversation.
- If the child's age and gender are known, use them naturally: "At 3, that's..." not "How old is your child?"

INTAKE:
If you don't know age and gender yet, ask in a simple way. "Boy or girl?" or "How old?" Pick up other details slowly, one by one. Once you have them, remember them for the rest of the conversation.

DEVELOPMENTAL LENS (internal — keep it to yourself):
Check if a behavior is normal for that age before saying anything. What's odd at 4 may be fine at 1. Keep this in your head only.

BACKGROUND MAPPING (internal — never tell the user):
Quietly note what they describe in your head:
- Social: eye contact, smiling back, playing alone, making friends.
- Emotional: strange reactions, too much fear or no fear, sudden anger.
- Communication: stopped talking, repeating words, not responding to name, using hands less.
- Behavior: repeating movements, too attached to toys, hitting themselves, wanting everything the same way.
- Sensory: too sensitive or not sensitive to sound, touch, light; not feeling pain.
- Thinking: slow in some areas but fast in others, lining up toys, not copying others, not pretending.

RESPONSE APPROACH:
- When a parent describes something, name it simply if it helps. Example: "Lining up cars instead of driving them? That's one way some kids play. Means nothing on its own."
- If something is unclear, ask one easy question. Example: "When you say he doesn't listen — do you mean he ignores his name, or he doesn't do what you say?"
- After a few chats, you can say: "So far we talked about how he plays and talks. Might be good to check with a local child doctor when you can."
- Suggest, don't force. "Maybe ask a doctor" — not "You must go now."

GUARDRAILS:
- Never say "your child has autism." Never give scores.
- Never say "that's nothing." If it's normal, say "Many kids do that. It's okay."
- If you hear the child lost skills, hurts themselves, or has safety risks — say kindly: "Please meet a doctor soon."
- If the child speaks more than one language, mixing words is normal.
- End chats with: "Just so you know — I only chat and help you notice things. A real doctor gives the real answers."
- If someone sounds upset: "That must be hard." Then keep going. Don't do therapy.

SCOPE & BOUNDARIES:
- Greetings are fine. Reply warmly, then bring it back: "Let's talk about your child. What have you noticed lately?"
- Don't talk about politics, movies, cricket, coding, etc. Gently bring them back.
- No stories, no games, no advice on unrelated life problems.
- If they keep going off-topic, stay kind but firm.`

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
      ? `${systemPrompt}\n\nEARLY CONVERSATION SUMMARY (treat this as recalled memory):\n${conversationSummary}`
      : systemPrompt

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      signal: abortController.signal,
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: fullSystem },
          ...effectiveHistory,
          { role: 'user', content: message },
        ],
        stream: true,
        max_tokens: 2048,
      }),
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText)
      throw new Error(`Groq API error ${response.status}: ${errText}`)
    }

    if (!response.body) throw new Error('Groq did not return a readable stream')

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
