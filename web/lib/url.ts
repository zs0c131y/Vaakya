const DEFAULT_APP_URL = "https://vaakya.adarsh.run"

export function appOrigin(req?: Request) {
  const configuredUrl = process.env.APP_URL || DEFAULT_APP_URL

  try {
    return new URL(configuredUrl).origin
  } catch {
    if (req) return new URL(req.url).origin
    return DEFAULT_APP_URL
  }
}

