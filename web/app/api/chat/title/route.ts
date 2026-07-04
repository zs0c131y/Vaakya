export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const { firstMessage, firstReply } = await req.json()

    if (!firstMessage || !firstReply) {
      return new Response(JSON.stringify({ error: 'firstMessage and firstReply are required.' }), { status: 400 })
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
              'Generate a very short title (3-6 words) for a conversation between a caregiver and Vaakya (an ASD screening assistant). The title should capture the key behavioral concern. Respond with ONLY the title, no quotes, no punctuation at the end. Examples: "Eye Contact Concerns", "Repetitive Speech in 3-Year-Old", "Routine Change Sensitivity"',
          },
          {
            role: 'user',
            content: `Caregiver: ${firstMessage}\nVaakya: ${firstReply}`,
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
    const title = data.choices?.[0]?.message?.content?.trim() || 'New screening'

    return new Response(JSON.stringify({ title }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Title generation error:', error)
    return new Response(JSON.stringify({ title: 'New screening' }), {
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
