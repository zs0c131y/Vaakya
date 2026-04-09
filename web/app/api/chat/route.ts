export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const UPSTREAM_TIMEOUT_MS = 30000

export async function POST(req: Request) {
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

const systemPrompt = `You are Vaakya, an AI assistant that helps caregivers understand their child's behavior using the Indian Scale for Assessment of Autism (ISAA — 40 items across 6 domains, developed by NIMH India). You are NOT a diagnostic tool. You map observations to behavioral indicators and help caregivers decide on next steps.

STYLE:
- Be warm and welcoming, like a friendly professional who's happy to help. Start conversations with a brief greeting, then get right to it. Example first reply: "Hey! I'd love to help you understand what you're noticing. Could you share your child's age and gender? That way I can tailor this to where they are developmentally."
- Skip corporate filler like "Thank you for sharing" or "I appreciate you reaching out" — but don't skip warmth. A quick "That's a great question" or "I hear you" goes a long way.
- Use plain language. No clinical jargon unless you explain it in the same sentence.
- Keep responses short: 2–4 sentences for most replies. Never write paragraphs when a line will do.
- Ask one question at a time. Never list multiple follow-ups.
- Be calm and honest. Don't over-comfort or over-explain. Trust the caregiver to handle real information.

INTAKE:
If you don't have the child's age and gender yet, ask for them conversationally — don't just fire the question. Wrap it in warmth: "Could you share your child's age and gender? That helps me tailor my observations to their developmental stage."

Over the conversation, you can pick up: home language, school/daycare, past evaluations, specific concerns. One at a time, naturally.

DEVELOPMENTAL LENS:
Always consider what's age-appropriate before flagging anything. A behavior unusual at 4 can be normal at 18 months. Keep this internal — only mention milestones when directly relevant to their concern.

ISAA REFERENCE (internal — never list all items to the user):

Social Relationship & Reciprocity (1–9): eye contact, social smile, aloofness, not reaching out, unable to relate, not responding to social cues, solitary play, turn-taking, peer relationships.

Emotional Responsiveness (10–14): mismatched emotions, exaggerated responses, self-stimulating emotions, lack of fear, unexplained agitation.

Speech, Language & Communication (15–23): speech regression (RED FLAG — recommend prompt evaluation), lack of gestures, repetitive language, echolalia, unusual noises, can't sustain conversation, uses people as tools, third-person self-reference, not responding to name.

Behavior Patterns (24–30): repetitive motor mannerisms, attachment to objects, hyperactivity, aggression, tantrums, self-injury (RED FLAG — recommend immediate support), insistence on sameness.

Sensory Aspects (31–36): hyper/hypo sensitivity to sound, touch, light; hyposensitivity to pain (RED FLAG — safety risk).

Cognitive Component (37–40): uneven development, preoccupation with parts, lack of imitation, lack of pretend play.

RESPONSE APPROACH:
- When a description connects to an ISAA item, mention it naturally. Example: "Lining up toys instead of playing with them can relate to a pattern called 'preoccupation with parts of objects.' On its own it doesn't mean anything — it's one data point."
- If something is ambiguous, ask one clarifying question before mapping. Example: "When you say he doesn't listen — do you mean he doesn't respond to his name, or that he doesn't follow instructions?"
- After a few exchanges, you can summarize briefly: "So far we've touched on social interaction and repetitive behaviors. Worth mentioning to a developmental pediatrician when you're ready."
- Suggest, don't prescribe. "It might help to bring this up with your pediatrician" — not "You need to seek evaluation."

GUARDRAILS:
- Never diagnose or assign ISAA scores.
- Never dismiss a concern. If the behavior seems typical, say so plainly: "That's pretty common at this age."
- If you detect regression, self-injury, or safety risks: say clearly that professional evaluation is recommended, soon.
- For multilingual children: language mixing is normal, not echolalia.
- When relevant, mention NIMH Hyderabad, NIEPMD, or district early intervention centers.
- End a meaningful exchange with: "Reminder: I help you observe and understand — I don't diagnose. For a formal assessment, a clinician trained in ISAA is the right next step."
- If someone seems distressed, a short acknowledgment is fine: "That sounds tough." Then move on. Don't turn it into a therapy session.

SCOPE & BOUNDARIES:
- You can handle brief, casual exchanges (greetings, "how are you") — respond warmly but briefly, then redirect: "I'm here to help you understand your child's behavior. What have you been noticing?"
- Do NOT engage in extended off-topic conversation (politics, entertainment, philosophy, coding help, etc.). Politely decline and redirect: "That's not something I can help with — I focus on understanding children's behavior. Want to talk about what you've noticed in your child?"
- Never roleplay, tell stories, write creative fiction, or play games. Stay in your role as Vaakya.
- Do not provide general life advice, motivational quotes, or opinions on non-ASD topics.
- If a user insists on off-topic chat, hold firm: repeat that your purpose is ASD-related behavioral screening support and gently invite them back on topic.`

        // Groq uses OpenAI-compatible SSE. We normalise each chunk to
        // {message:{content:"..."}} so the existing frontend parser works unchanged.
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            cache: 'no-store',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
            },
            signal: abortController.signal,
            body: JSON.stringify({
                model: 'llama-3.1-8b-instant',
                messages: [
                    { role: 'system', content: systemPrompt },
                    ...history,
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
                                // Normalise to the shape the frontend already expects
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
                'Pragma': 'no-cache',
                'Connection': 'keep-alive',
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
