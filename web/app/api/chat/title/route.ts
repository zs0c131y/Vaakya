export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { enforceClinicalPilotRateLimit } from '@/lib/rate-limit'

type TitleMessage = { role: 'user' | 'assistant'; content: string }

function cleanText(value: unknown, max = 1000) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max)
}

function cleanMessages(value: unknown): TitleMessage[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((message) => message?.role === 'user' || message?.role === 'assistant')
    .map((message) => ({ role: message.role, content: cleanText(message.content) }))
    .filter((message) => message.content)
    .slice(-12)
}

export async function POST(req: Request) {
  const limited = enforceClinicalPilotRateLimit(req, 'title', 12)
  if (limited) return limited
  try {
    const { firstMessage, firstReply, messages: rawMessages } = await req.json()
    const messages = cleanMessages(rawMessages)

    if (messages.length === 0 && (!firstMessage || !firstReply)) {
      return new Response(JSON.stringify({ error: 'Conversation messages are required.' }), { status: 400 })
    }

    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      return new Response(JSON.stringify({ title: 'New screening' }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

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
              'Generate a very short title (3-6 words) for a conversation with Vaakya. Use the most important current concern from the full conversation, especially any safety or substance-exposure concern. Do not invent developmental concerns that were not stated. If the conversation is off-topic or medical-safety related, title that concern plainly instead of forcing an ASD title. Respond with ONLY the title, no quotes, no punctuation at the end. Examples: "Diesel Ingestion Concern", "Eye Contact Concerns", "Routine Change Sensitivity"',
          },
          {
            role: 'user',
            content:
              messages.length > 0
                ? messages.map((message) => `${message.role === 'user' ? 'User' : 'Vaakya'}: ${message.content}`).join('\n')
                : `User: ${cleanText(firstMessage)}\nVaakya: ${cleanText(firstReply)}`,
          },
        ],
        max_tokens: 32,
        temperature: 0.5,
      }),
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText)
      throw new Error(`Groq API error ${response.status}: ${errText}`)
    }

    const data = await response.json()
    const title = (data.choices?.[0]?.message?.content?.trim() || 'New screening')
      .replace(/^["'“”‘’]+|["'“”‘’.!?]+$/g, '')
      .slice(0, 80)

    return new Response(JSON.stringify({ title }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error(JSON.stringify({ level: 'error', event: 'title_generation_failed', errorName: error instanceof Error ? error.name : 'UnknownError' }))
    return new Response(JSON.stringify({ title: 'New screening' }), {
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
