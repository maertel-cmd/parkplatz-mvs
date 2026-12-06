import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Parkplatz M‑VS",
    template: "%s · Parkplatz M‑VS",
  },
  description: "Parkplatz für Vertriebsservices & Freunde",
  applicationName: "Parkplatz M‑VS",
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    title: "Parkplatz M‑VS",
    statusBarStyle: "default",
  },
  icons: {
    apple: "/icon-192",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FF5A5F" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1115" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de" className={inter.variable}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
