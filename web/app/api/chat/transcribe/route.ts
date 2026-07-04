export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return new Response(JSON.stringify({ error: 'Audio file is required.' }), { status: 400 })
    }

    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'Voice transcription is temporarily unavailable.' }), { status: 500 })
    }

    const groqForm = new FormData()
    groqForm.append('file', file)
    groqForm.append('model', 'whisper-large-v3-turbo')
    groqForm.append('response_format', 'json')
    groqForm.append('language', 'en')

    const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: groqForm,
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText)
      console.error('Groq Whisper error:', response.status, errText)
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
    console.error('Transcription error:', error)
    return new Response(JSON.stringify({ error: 'Transcription failed. Please try again or type your message.' }), { status: 500 })
  }
}
