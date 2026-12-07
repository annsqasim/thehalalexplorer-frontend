import type React from "react"
import { DEFAULT_OG_IMAGE } from "@/lib/constants/site";
import type { Metadata } from "next"
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google"
import "./globals.css"
import ThemeRegistry from "@/components/theme-registry"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import Script from "next/script"
import { AdBanner } from "@/components/AdBanner"
import { JsonLd } from "@/components/JsonLd"

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
})
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-playfair",
  display: "swap",
})

export const metadata: Metadata = {
  title: "The Halal Explorer — Halal Travel Guides for Muslim Travellers",
  description:
    "Honest halal travel guides for Muslim travellers: halal food, mosques, prayer facilities and ratings for 53+ cities worldwide. Start exploring.",
  generator: "Next.js",
  applicationName: "The Halal Explorer",
  referrer: "origin-when-cross-origin",
  keywords: [
    "Halal Travel",
    "Muslim-Friendly Destinations",
    "Halal Food",
    "Mosques",
    "Prayer Timings",
    "Travel Tips",
    "Cultural Insights",
    "Islamic Travel Guide",
    "Halal Tourism",
    "Family Travel",
  ],
  authors: [{ name: "The Halal Explorer Team", url: "https://www.thehalalexplorer.com/about" }],
  creator: "The Halal Explorer",
  publisher: "The Halal Explorer",
  metadataBase: new URL("https://www.thehalalexplorer.com"),
  openGraph: {
    images: [DEFAULT_OG_IMAGE],
    title: "The Halal Explorer — Halal Travel Guides for Muslim Travellers",
    description:
      "Honest halal travel guides for Muslim travellers: halal food, mosques, prayer facilities and ratings for 53+ cities worldwide. Start exploring.",
    url: "https://www.thehalalexplorer.com",
    siteName: "The Halal Explorer",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    images: [DEFAULT_OG_IMAGE],
    title: "The Halal Explorer — Halal Travel Guides for Muslim Travellers",
    description:
      "Honest halal travel guides for Muslim travellers: halal food, mosques, prayer facilities and ratings for 53+ cities worldwide. Start exploring.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT; // ca-pub-...
const GOOGLE_SITE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION; // the exact token Google gave you
// Google Tag Manager container. GA4 is configured as a tag inside this container.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || "GTM-WN6FSWVK";
const LOAD_GTM = process.env.NODE_ENV === "production" && /^GTM-[A-Z0-9]+$/.test(GTM_ID);

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${playfair.variable}`} suppressHydrationWarning>
      <head>
        {GOOGLE_SITE_VERIFICATION && (
          <meta name="google-site-verification" content="qkD-WldpRfqgjVToUTfSI3jILgKRb8YpVFMf2H0LGbE" />
        )}
      </head>
      <body className={`${plusJakarta.className} antialiased text-slate-800`}>
        {LOAD_GTM && (
          <>
            <Script id="gtm" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
            </Script>
            <noscript>
              <iframe
                src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
                height="0"
                width="0"
                style={{ display: "none", visibility: "hidden" }}
              />
            </noscript>
          </>
        )}
        <JsonLd
          data={{
            '@type': 'Organization',
            name: 'The Halal Explorer',
            url: 'https://www.thehalalexplorer.com',
            logo: 'https://www.thehalalexplorer.com/the-logo.svg',
            sameAs: [],
            description:
              'Honest halal travel guides for Muslim travellers. Halal food, mosque locations, prayer facilities and destination ratings for 53 cities worldwide.',
          }}
        />
        <JsonLd
          data={{
            '@type': 'WebSite',
            name: 'The Halal Explorer',
            url: 'https://www.thehalalexplorer.com',
            potentialAction: {
              '@type': 'SearchAction',
              target: 'https://www.thehalalexplorer.com/search?q={search_term_string}',
              'query-input': 'required name=search_term_string',
            },
          }}
        />
        {process.env.NODE_ENV === "production" && (
          <Script
            id="emrld-ad-script"
            strategy="lazyOnload"
            src="https://emrldco.com/NTU2MzE0.js?t=556314"
          />
        )}
        <ThemeRegistry>
          <Navbar />
            {/* Load AdSense script only in production */}
            {ADSENSE_CLIENT && process.env.NODE_ENV === "production" && (
              <Script
                src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
                strategy="afterInteractive"
                crossOrigin="anonymous"
              />
            )}
          {process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP && (
            <div className="container mx-auto px-4">
              <AdBanner slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP as string} format="fluid" />
            </div>
          )}
          <main className="min-h-screen">{children}</main>
          {process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM && (
            <div className="container mx-auto px-4">
              <AdBanner slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM as string} format="banner" />
            </div>
          )}
          <Analytics />
          <SpeedInsights />
          <Footer />
        </ThemeRegistry>
      </body>
    </html>
  )
}
