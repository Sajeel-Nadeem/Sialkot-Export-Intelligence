import type { Metadata } from "next";
import { Anton, DM_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const display = Anton({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const data = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-data", display: "swap" });

export const metadata: Metadata = {
  title: { default: "SEI — Sialkot Export Intelligence", template: "%s · SEI" },
  description: "Explore recorded export shipments, discover buyers, and research destination markets for Sialkot products.",
  icons: { icon: "/icon.svg", shortcut: "/icon.svg" },
};

const themeScript = `try { const t = localStorage.getItem("sei-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); document.documentElement.dataset.theme = t; document.documentElement.style.colorScheme = t; } catch (_) {}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${data.variable} h-full antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
