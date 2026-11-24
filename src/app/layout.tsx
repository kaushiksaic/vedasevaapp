import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Newsreader, Tiro_Devanagari_Sanskrit } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

const sans = Instrument_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans", display: "swap" });
const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-serif", display: "swap" });
const deva = Tiro_Devanagari_Sanskrit({ subsets: ["devanagari", "latin"], weight: "400", variable: "--font-deva", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} | ${SITE.org}`, template: `%s | ${SITE.name}` },
  description:
    "Online and weekend Vedic classes from Sri Shankara Vedabhyasa Samithi. Learn Krishna Yajurveda, Sri Rudram and Nitya Karmas, free of cost.",
  applicationName: SITE.name,
  openGraph: { type: "website", locale: "en_IN", siteName: SITE.name },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#1F4D3F" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${deva.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
