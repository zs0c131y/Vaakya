import type { Metadata } from "next"
import { IBM_Plex_Sans, IBM_Plex_Serif } from "next/font/google"
import "./globals.css"

const plexSerif = IBM_Plex_Serif({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700"],
})

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  weight: ["400", "500", "600", "700"],
})

export const metadata: Metadata = {
  title: "VAAKYA - Voice-first ASD Screening Research Assistant",
  description:
    "VAAKYA helps caregivers turn developmental concerns into structured, explainable screening observations for research and clinician handoff.",
  keywords: [
    "autism screening",
    "ASD",
    "voice AI",
    "explainable AI",
    "India",
    "ISAA",
    "DSM-5",
    "early intervention",
  ],
  openGraph: {
    title: "VAAKYA - Voice-first ASD Screening Research Assistant",
    description: "Structured caregiver observations for screening support, research capture, and clinician handoff.",
    type: "website",
  },
}

const assetRecoveryScript = `
(() => {
  const reloadKey = "vaakya_asset_reload_attempted";
  let pageLoaded = false;

  const isNextAsset = (url) => {
    try {
      return new URL(url, window.location.href).pathname.startsWith("/_next/static/");
    } catch {
      return false;
    }
  };

  const isCriticalAsset = (target) => {
    if (target instanceof HTMLScriptElement) return isNextAsset(target.src);
    if (!(target instanceof HTMLLinkElement)) return false;

    const rel = (target.rel || "").toLowerCase();
    const as = (target.as || "").toLowerCase();
    const href = target.href || "";

    if (!isNextAsset(href)) return false;
    return rel === "stylesheet" || (rel === "preload" && (as === "script" || as === "style"));
  };

  const showFallback = () => {
    if (pageLoaded) return;
    if (document.getElementById("vaakya-load-fallback")) return;
    const root = document.createElement("div");
    root.id = "vaakya-load-fallback";
    root.setAttribute("role", "alert");
    root.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#f7f4ee;color:#344054;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:24px;";
    root.innerHTML = '<div style="max-width:420px;width:100%;background:#fffdf8;border:1px solid rgba(17,24,39,.12);border-radius:12px;box-shadow:0 24px 80px -44px rgba(15,23,42,.4);padding:24px;text-align:center;"><div style="margin:0 auto 16px;width:44px;height:44px;border-radius:12px;background:#08756f;color:white;display:grid;place-items:center;font-weight:800;">V</div><h1 style="margin:0;color:#111827;font-size:22px;line-height:1.2;font-weight:800;">Vaakya could not finish loading</h1><p style="margin:12px 0 20px;font-size:14px;line-height:1.6;color:#667085;">Refresh the page to continue.</p><button type="button" style="height:42px;border:0;border-radius:10px;background:#08756f;color:white;font-weight:700;padding:0 18px;cursor:pointer;">Refresh page</button></div>';
    root.querySelector("button")?.addEventListener("click", () => window.location.reload());
    document.body.appendChild(root);
  };

  const recover = () => {
    if (pageLoaded) return;
    try {
      if (!sessionStorage.getItem(reloadKey)) {
        sessionStorage.setItem(reloadKey, "1");
        window.location.reload();
        return;
      }
    } catch {}
    showFallback();
  };

  window.addEventListener("load", () => {
    pageLoaded = true;
    try { sessionStorage.removeItem(reloadKey); } catch {}
  });
  window.addEventListener("error", (event) => {
    if (isCriticalAsset(event.target)) recover();
  }, true);
  window.addEventListener("unhandledrejection", (event) => {
    const message = String(event.reason?.message || event.reason || "");
    if (/ChunkLoadError|Loading chunk|failed to fetch dynamically imported module/i.test(message)) recover();
  });
})();
`

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${plexSerif.variable} ${plexSans.variable}`}>
      <body className="antialiased">
        <script dangerouslySetInnerHTML={{ __html: assetRecoveryScript }} />
        {children}
      </body>
    </html>
  )
}
