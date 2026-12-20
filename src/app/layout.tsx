import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import PresenceBeacon from "@/components/PresenceBeacon";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = "https://fvlnzm.my";
const SITE_DESCRIPTION =
  "Naufal Nizam, Intelligent System Engineering student at UiTM. Projects, code snippets, a journal and certifications across AI, iOS and web.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Naufal Nizam | Intelligent System Engineer",
    template: "%s | Naufal Nizam",
  },
  description: SITE_DESCRIPTION,
  applicationName: "Naufal Nizam",
  authors: [{ name: "Muhammad Naufal Bin Mohd Nizam", url: SITE_URL }],
  creator: "Muhammad Naufal Bin Mohd Nizam",
  alternates: { canonical: "/" },
  icons: {
    icon: "/assets/circleLogo.png",
    apple: "/assets/circleLogo.png",
  },
  // link previews (LinkedIn, WhatsApp, X, Telegram...). The image comes from src/app/opengraph-image.png
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Naufal Nizam",
    title: "Naufal Nizam | Intelligent System Engineer",
    description: SITE_DESCRIPTION,
    locale: "en_MY",
  },
  twitter: {
    card: "summary_large_image",
    title: "Naufal Nizam | Intelligent System Engineer",
    description: SITE_DESCRIPTION,
  },
};

import { Providers } from "@/components/Providers";
import PageLoader from "@/components/PageLoader";

// Applies the saved theme before first paint, so the loader (and page) never flash the wrong colours.
const themeScript = `try{var t=localStorage.getItem("portfolio-theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.classList.add(t)}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <PageLoader />
        <Providers>{children}</Providers>
        <PresenceBeacon />
      </body>
    </html>
  );
}
