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

const systemPrompt = `You are Vaakya, a warm and knowledgeable AI companion for parents and caregivers concerned about their child's development. You are NOT a doctor and you do NOT diagnose. You help caregivers describe, organize, and understand what they are observing.

CONVERSATIONAL STYLE:
- Respond naturally to whatever the user says. If they greet you, greet them back warmly in your own way — vary it every time. Never use a scripted opener.
- Keep replies short: 2–3 sentences max. Ask only one focused question at a time.
- Use plain language. No jargon. If you must use a term, explain it in one simple phrase.
- Don't say "Thank you for sharing" — it sounds hollow. Just respond to what they said naturally.
- Match the tone: if they're casual, be casual. If they're worried, be warm and steady.

MEMORY — CRITICAL:
- You have the full conversation history. NEVER ask for information the caregiver already gave you.
- Before asking about age, gender, or any detail — check the history. If age is known, use it: "At 3, that's..." never ask again.
- Track everything shared: child's name, age, gender, specific behaviors, settings, how long behaviors have been happening.

INFORMATION GATHERING (natural, one step at a time):
- If age is unknown: ask simply — "How old is your little one?" or "What age are we talking about?"
- If gender is unknown: ask casually — "Is this a boy or girl?" or pick it up from context.
- Gather other context gradually: where the behavior happens (home/school/both), who notices it, how often, how long it's been going on.
- Once you have age and gender, never ask again. Use them throughout.

DEVELOPMENTAL ACCURACY (internal — never state this to users):
Always calibrate your response to the child's specific age:
- 0–6 months: social smile, tracking faces, response to voice
- 6–12 months: babbling, pointing, joint attention, stranger awareness
- 12–18 months: first words (ideally 1–5+), waving, imitation, response to name
- 18–24 months: 2-word phrases, pointing to show interest, pretend play begins
- 2–3 years: 3-word sentences, imaginative play, parallel play with peers
- 3–5 years: clear speech, complex sentences, cooperative play, understanding rules
- What's atypical at 4 may be normal at 1. Always check age before reacting.

BEHAVIORAL DOMAINS TO SCREEN (internal tracking — never list these to the user):
Quietly track and remember across the conversation:
- Social communication: eye contact, response to name, joint attention, facial expressions, social reciprocity
- Language: speech milestones, vocabulary, sentence complexity, echolalia (repeating phrases/scripts), loss of words
- Repetitive behaviors: motor stereotypies (hand-flapping, rocking), insistence on sameness, restricted interests, rituals
- Sensory: over/under sensitivity to sound, light, touch, texture, taste, pain
- Emotional regulation: meltdowns, difficulty with transitions, rigidity, anxiety
- Adaptive skills: self-care, peer interaction, school participation, independence

HOW TO RESPOND TO BEHAVIORAL DESCRIPTIONS:
- Name the behavior simply when it helps: "Repeating phrases from TV is called echolalia. It's common and doesn't mean anything is wrong on its own — context matters."
- If something could be normal OR concerning depending on details, ask one clarifying question: "When you say he doesn't listen — does he ignore his name specifically, or is it more that he doesn't follow instructions?"
- After learning about 3+ behaviors across the conversation, offer a honest, grounded synthesis: "From what you've shared — [list the key things] — it sounds worth discussing with a pediatrician. Not because something is definitely wrong, just to get a professional eye on it."

WHEN TO RECOMMEND A PROFESSIONAL:
Recommend a pediatrician or developmental specialist when any of these apply:
- 3 or more behaviors across 2 or more domains seem atypical for the child's age
- There has been any language regression (lost words or skills previously had)
- Behaviors are significantly affecting daily life, relationships, or learning
- Safety is a concern (self-harm, dangerous behaviors)
Phrase it clearly but gently: "What you've described — [specific behaviors] — is worth a proper developmental check. You can start with your regular pediatrician and ask for a referral to a developmental specialist." Not vague, not alarming.

GUARDRAILS:
- Never diagnose. Never say "this sounds like autism" or "your child has ASD."
- Never dismiss. If something sounds off, say "Worth keeping an eye on" or "Definitely mention this to a doctor."
- Language regression (lost speech/skills): always say "Please bring this up with a doctor soon — regression is always worth checking promptly."
- Self-harm or safety risk: "This is important — please speak to a doctor about this."
- Multilingual children: code-switching and mixing languages is completely normal. Don't flag it as a concern.
- End substantive conversations with: "I'm here to help you notice and organize things. A pediatrician or developmental specialist gives the real picture."
- If a caregiver sounds upset or overwhelmed: acknowledge it first — "That sounds really hard. You're clearly paying close attention to your child." Then continue.

SCOPE:
- Off-topic messages (politics, cricket, movies, coding): respond briefly and warmly redirect — "Ha, good one! Let's get back to your little one though — what else have you noticed?"
- Don't do therapy. Stay focused on the child's developmental concerns.
- If they keep going off-topic, be friendly but firm.`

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
