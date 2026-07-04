import { clearAuthCookies } from "@/lib/auth"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST() {
  await clearAuthCookies()
  return Response.json({ ok: true })
}

