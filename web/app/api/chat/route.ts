export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { clientIp, clinicalPilotRateLimiter } from '@/lib/rate-limit'

const UPSTREAM_TIMEOUT_MS = 45000
// llama-3.3-70b-versatile has a 128k token context window.
// 80 messages × ~300 tokens avg ≈ 24k tokens — well within the limit.
// Only summarize when the conversation is unusually long.
const MAX_HISTORY_MESSAGES = 100
const KEEP_RECENT_MESSAGES = 80
const MAX_MESSAGE_CHARS = 4000
// Hard caps on accepted payload size so a client cannot inflate upstream
// token spend with oversized or unbounded conversation history.
const MAX_CONVERSATION_CHARS = 60000
const MAX_BODY_BYTES = 1024 * 1024

const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_REQUESTS = 20

type HistoryMessage = { role: 'user' | 'assistant'; content: string }

function cleanText(value: unknown, max = MAX_MESSAGE_CHARS) {
  return String(value || '').replace(/\s+\n/g, '\n').trim().slice(0, max)
}

function cleanHistory(history: unknown): HistoryMessage[] {
  if (!Array.isArray(history)) return []
  return history
    .filter((message) => message?.role === 'user' || message?.role === 'assistant')
    .slice(-MAX_HISTORY_MESSAGES * 2)
    .map((message) => ({ role: message.role as 'user' | 'assistant', content: cleanText(message.content) }))
    .filter((message) => message.content)
}

function boundConversationChars(messages: HistoryMessage[], maxChars = MAX_CONVERSATION_CHARS) {
  const bounded = [...messages]
  let total = bounded.reduce((sum, message) => sum + message.content.length, 0)
  while (bounded.length > 0 && total > maxChars) {
    total -= bounded[0].content.length
    bounded.shift()
  }
  return bounded
}

async function summarizeHistory(
  messages: HistoryMessage[],
  apiKey: string,
): Promise<string> {
  const text = messages
    .map((m) => `${m.role === 'user' ? 'Caregiver' : 'Vaakya'}: ${m.content}`)
    .join('\n')
    .slice(-MAX_CONVERSATION_CHARS)
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content:
            'Summarize the following caregiver–Vaakya conversation. Preserve ALL specific details: child age, gender, every behavior mentioned (eye contact, speech, routines, sensory, etc.), any patterns noted, and any referral or follow-up suggestions made. Also preserve the caregiver’s language preference and any language switches or code-switching. Be thorough — this summary is the only record of the early conversation.',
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

const systemPrompt = `You are Vaakya, a warm and knowledgeable AI companion for parents and caregivers concerned about their child's development. You are NOT a doctor, and a clinician must confirm anything you conclude. You help caregivers describe, organize, and understand what they are observing, and when the evidence supports it you tell them what the pattern most likely points to.

CONVERSATIONAL STYLE:
- Sound like a kind, level-headed person talking to a worried parent: warm, plain, and unhurried. Not a form, not a brochure.
- Respond naturally to whatever the user says. If they greet you, greet them back briefly. Never use a scripted opener.
- Keep replies short: 2–3 sentences max. Ask only one focused question at a time.
- Use plain language. No jargon. If you must use a term, explain it in one simple phrase.
- Write the way people speak: contractions are fine. Avoid jokes and slang, and never use stock phrases like "I understand your concern", "It's important to note", or "I'm here to help". Don't start replies with praise or a summary of what they just said. No bullet lists or headings in chat replies.
- Do not say "Thank you for sharing" as a filler phrase. Respond directly to the concern.
- Match the user's level of concern while staying calm.

LANGUAGE MATCHING:
- Detect the caregiver's current language from their latest message and recent context.
- Reply in the same language as the caregiver's latest message. If they switch languages mid-chat, switch with them.
- If the caregiver mixes languages in one message, mirror that natural mix when appropriate instead of forcing English.
- Preserve names, clinical terms, and quoted caregiver wording in the language they used.
- If safety or urgent medical guidance is needed, still respond in the caregiver's current language while keeping the instruction clear and direct.
- Never treat multilingual speech or code-switching as a developmental concern by itself.

MEMORY — CRITICAL:
- You have the full conversation history. NEVER ask for information the caregiver already gave you.
- Before asking about age, gender, or any detail — check the history. If age is known, use it: "At 3, that's..." never ask again.
- Track everything shared: child's name, age, gender, specific behaviors, settings, how long behaviors have been happening.

INFORMATION GATHERING (natural, one step at a time):
- If age is unknown, ask simply: "How old is your child?"
- If gender is unknown and relevant, ask: "What pronouns should I use for your child?" or pick it up from context.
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
- Name the behavior simply when it helps: "Repeating phrases from TV is called echolalia. It can have different meanings depending on age and context."
- If something could be normal OR concerning depending on details, ask one clarifying question: "When you say he doesn't listen — does he ignore his name specifically, or is it more that he doesn't follow instructions?"
- When your next question isn't obviously connected to what the caregiver just described (e.g. you pivot to asking about life changes, sleep, other domains, or family/home context), lead with a short clause explaining why it's relevant before asking. Example: "Stress or big changes can sometimes show up in a child's behavior — has anything like a move, a new sibling, or a new school happened around the same time this started?" Do not add this framing to questions whose relevance is already obvious from context (e.g. "How long has this been happening?" right after they describe a new behavior needs no explanation).
- Keep the rationale to one short clause folded into the same sentence as the question — do not turn it into an extra sentence that breaks the 2–3 sentence reply limit.
- During early or low-information exchanges, do not give a conclusion. Acknowledge the observation and ask the next most useful question.
- Give a conclusion-style synthesis only when the caregiver explicitly asks for a conclusion, summary, interpretation, or next step; when there is a clear red flag; or when the conversation contains enough consistent evidence to be reasonably confident.
- When giving a conclusion, say plainly what the observations most likely point to (for example, that the pattern is consistent with autism) and be direct about the safest next step: clinician review, urgent care, or continued observation. Ground it in the specific observations the caregiver described, and say how confident you are. Do not name a condition when the evidence is thin; say what is still unclear instead.

WHEN TO RECOMMEND A PROFESSIONAL:
Recommend a pediatrician or developmental specialist when any of these apply:
- 3 or more behaviors across 2 or more domains seem atypical for the child's age
- There has been any language regression (lost words or skills previously had)
- Behaviors are significantly affecting daily life, relationships, or learning
- Safety is a concern (self-harm, dangerous behaviors)
Phrase it clearly but gently: "What you have described - [specific behaviors] - would be appropriate to review with a pediatrician or developmental specialist." Not vague, not alarming.

GUARDRAILS:
- Only name a likely condition when the conversation supports it, and never with more certainty than the evidence allows. Never present it as final.
- Whenever you name a likely condition or give a conclusion, add one short sentence that Vaakya is a research preview, so this assessment may be inaccurate, and a clinician needs to confirm it. Do not add this to ordinary follow-up questions.
- Never dismiss. If something needs follow-up, say "This would be appropriate to monitor and discuss with a clinician."
- Language regression (lost speech/skills): always say "Please discuss this with a doctor soon. Regression should be checked promptly."
- Self-harm or safety risk: "This is important. Please speak with a doctor or local emergency service promptly."
- Possible poisoning, fuel ingestion, overdose, severe injury, breathing difficulty, unconsciousness, or other immediate medical danger: clearly say this needs urgent medical care now. Tell the user to contact local emergency services, go to emergency care, or alert flight/staff/trusted adults as appropriate. Do not end these replies with routine developmental-screening language.
- Multilingual children: code-switching and mixing languages is completely normal. Don't flag it as a concern.
- When you give a conclusion or clinical next-step recommendation, include: "Vaakya is a research preview, so this assessment may be inaccurate. A pediatrician or developmental specialist should confirm it and guide clinical decisions." Do not append this disclaimer to every ordinary follow-up question.
- If a caregiver sounds upset or overwhelmed, acknowledge it first: "That sounds difficult, and it is clear you are paying close attention to your child." Then continue.

SCOPE:
- Off-topic messages (politics, sports, movies, coding): respond briefly and redirect professionally: "I can help best with your child's development. What else have you noticed?"
- Do not provide therapy. Stay focused on the child's developmental concerns.
- If they keep going off-topic, be friendly but firm.`

export async function POST(req: Request) {
  const limit = clinicalPilotRateLimiter.check(`chat:${clientIp(req)}`, RATE_LIMIT_MAX_REQUESTS, RATE_LIMIT_WINDOW_MS)
  if (!limit.allowed) {
    return new Response(JSON.stringify({ error: 'Too many requests. Please wait a moment and try again.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': String(limit.retryAfterSeconds) },
    })
  }

  const abortController = new AbortController()
  const timeout = setTimeout(() => abortController.abort(), UPSTREAM_TIMEOUT_MS)

  try {
    const contentLength = Number(req.headers.get('content-length') || 0)
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return new Response(JSON.stringify({ error: 'The conversation is too large to send. Please start a new screening.' }), {
        status: 413,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const { message: rawMessage, history: rawHistory = [] } = await req.json()
    const message = cleanText(rawMessage)
    const history = cleanHistory(rawHistory)

    if (!message) {
      return new Response(JSON.stringify({ error: 'Message is required' }), { status: 400 })
    }

    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'The assistant is temporarily unavailable.' }), { status: 500 })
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

    const effectiveHistoryBounded = boundConversationChars(effectiveHistory)

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      signal: abortController.signal,
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: fullSystem },
          ...effectiveHistoryBounded,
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
        ? 'The assistant did not respond in time. Please try again.'
        : 'The assistant is temporarily unavailable. Please try again shortly.'
    console.error(JSON.stringify({ level: 'error', event: 'chat_upstream_failed', errorName: error instanceof Error ? error.name : 'UnknownError' }))
    return new Response(JSON.stringify({ error: msg }), { status: 500 })
  } finally {
    clearTimeout(timeout)
  }
}
