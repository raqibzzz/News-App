import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { Navbar } from "@/components/layout/Navbar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AiProvider } from "@/components/ai/AiProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "NewsFlow — Your Personal News Aggregator",
    template: "%s | NewsFlow",
  },
  description:
    "Stay informed with NewsFlow — a modern news aggregator pulling from Reuters, BBC, TechCrunch, Hacker News, Reddit, and more. Browse by category, search, and save articles.",
  keywords: ["news", "aggregator", "headlines", "rss", "tech news", "world news"],
  openGraph: {
    title: "NewsFlow — Your Personal News Aggregator",
    description: "Modern news aggregator with deduplication, trending, and bookmarks.",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-background`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <TooltipProvider delayDuration={300}>
            <AiProvider>
              <Navbar />
              <main className="container mx-auto px-4 py-6 max-w-7xl">
                {children}
              </main>
              <footer className="border-t border-border/40 py-6 mt-12">
                <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
                  <p>NewsFlow — Aggregating news from trusted sources worldwide.</p>
                  <p className="mt-1 text-xs">
                    Powered by Reuters, BBC, TechCrunch, Hacker News, AP News & more.
                  </p>
                </div>
              </footer>
            </AiProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
