import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { BackgroundFX } from "@/components/layout/background-fx";
import { BottomNav } from "@/components/layout/bottom-nav";
import { CommandPalette } from "@/components/layout/command-palette";
import { FlashToaster } from "@/components/layout/flash-toaster";
import { Footer } from "@/components/layout/footer";
import { Providers } from "@/components/layout/providers";
import { TopBar } from "@/components/layout/top-bar";
import { PageTransition } from "@/components/motion/page-transition";
import { SpotlightTracker } from "@/components/motion/spotlight";
import { getCurrentUser } from "@/lib/auth/session";
import { siteUrl } from "@/lib/env";
import "./globals.css";

const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

/** Search engine ownership tags, set as environment variables so no code change is needed. */
function verification(): Metadata["verification"] {
  const google = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  const bing = process.env.BING_SITE_VERIFICATION?.trim();
  if (!google && !bing) return undefined;
  return { ...(google ? { google } : {}), ...(bing ? { other: { "msvalidate.01": bing } } : {}) };
}

// Read per request so verification codes added on Render apply without a rebuild.
export const generateMetadata = (): Metadata => ({
  metadataBase: new URL(siteUrl()),
  verification: verification(),
  title: { default: "Tech Legends · The people who built computing", template: "%s · Tech Legends" },
  description:
    "A community tribute to the pioneers of computing: browse legends from Ada Lovelace to Linus Torvalds, explore the timeline, and add your own.",
  applicationName: "Tech Legends",
  alternates: {
    types: {
      "application/rss+xml": [
        { url: "/feed.xml", title: "Tech Legends: new legends" },
        { url: "/born/feed.xml", title: "Tech Legends: born on this day" },
      ],
    },
  },
  openGraph: { type: "website", siteName: "Tech Legends" },
  twitter: { card: "summary_large_image" },
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#07070c" },
    { media: "(prefers-color-scheme: light)", color: "#f6f6fb" },
  ],
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="noise min-h-dvh">
        <Providers>
          <a
            href="#main"
            className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-full bg-primary px-4 py-2 text-sm text-primary-fg transition focus:translate-y-0"
          >
            Skip to content
          </a>
          <BackgroundFX />
          <TopBar user={user} />
          <main id="main" className="relative z-[2]">
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
          <BottomNav username={user?.username ?? null} />
          <CommandPalette username={user?.username ?? null} />
          <SpotlightTracker />
          <Suspense>
            <FlashToaster />
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
