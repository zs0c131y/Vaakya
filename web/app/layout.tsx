import type { Metadata } from "next"
import { IBM_Plex_Mono, Lora, Nunito } from "next/font/google"
import "./globals.css"

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700"],
})

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
})

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500", "600"],
})

export const metadata: Metadata = {
  metadataBase: new URL("https://vaakya.ai"),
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
    images: [{ url: "/logo.png", width: 1245, height: 1245, alt: "Vaakya" }],
  },
  icons: {
    icon: [
      { url: "/assets/favicon.ico" },
      { url: "/assets/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/assets/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/assets/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/assets/site.webmanifest",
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
    root.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#FBF9F6;color:#4A403C;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:24px;";
    root.innerHTML = '<div style="max-width:420px;width:100%;background:#ffffff;border:1px solid rgba(45,36,34,.1);border-radius:16px;box-shadow:0 18px 44px -24px rgba(45,36,34,.2);padding:28px;text-align:center;"><img src="/logo.png" alt="" aria-hidden="true" style="margin:0 auto 16px;width:44px;height:44px;display:block;" /><h1 style="margin:0;color:#2D2422;font-size:22px;line-height:1.25;font-weight:700;">Vaakya could not finish loading</h1><p style="margin:12px 0 20px;font-size:14px;line-height:1.6;color:#7A6F6C;">Refresh the page to continue.</p><button type="button" style="height:44px;border:0;border-radius:12px;background:#D26941;color:#FFF8F2;font-weight:700;padding:0 20px;cursor:pointer;">Refresh page</button></div>';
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
    <html lang="en" className={`${lora.variable} ${nunito.variable} ${plexMono.variable}`}>
      <body className="antialiased">
        <script dangerouslySetInnerHTML={{ __html: assetRecoveryScript }} />
        {children}
      </body>
    </html>
  )
}
