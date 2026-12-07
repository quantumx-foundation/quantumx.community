import type { Metadata } from "next";
import { Geist, Geist_Mono, Geist_Pixel } from "next/font/google";
import Script from "next/script";
import { GA_MEASUREMENT_ID, listNames, listSome } from "@/lib/site";
import { getChapters } from "@/server/content";
import { SiteChrome } from "@/components/site-chrome";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const geistPixel = Geist_Pixel({
  adjustFontFallback: false,
  // Turbopack has no metrics for this family; naming a fallback skips the lookup.
  fallback: ["monospace"],
  variable: "--font-geist-pixel",
  subsets: ["latin"],
});

const title = "QuantumX Community";

// Listings come from the admin portal's database. The admin asks for a rebuild
// on every change (see /api/revalidate); this hourly refresh is the backstop.
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { live, forming } = await getChapters();
  const description = `A global community for people learning, researching and building quantum technology, in chapters run city by city and campus by campus. Live in ${listNames(live)}; forming in ${listSome(forming)}.`;
  return {
    metadataBase: new URL("https://quantumx.community"),
    title: { default: title, template: `%s · ${title}` },
    description,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      url: "/",
      siteName: title,
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${geistPixel.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <SiteChrome>
          <SiteHeader />
        </SiteChrome>
        <main className="flex-1">{children}</main>
        <SiteChrome>
          <SiteFooter />
        </SiteChrome>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} />
        <Script id="gtag-init">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`}
        </Script>
      </body>
    </html>
  );
}
