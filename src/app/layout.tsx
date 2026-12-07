import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sialkot Export Intelligence",
  description: "Explore export records, buyers, and destination markets.",
  icons: { icon: "/icon.svg", shortcut: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `try { const t = localStorage.getItem("sei-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); document.documentElement.dataset.theme = t; document.documentElement.style.colorScheme = t; } catch (_) {}` }} /></head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
