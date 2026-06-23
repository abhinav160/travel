import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Travel Buddy Finder | Discover Compatible Travel Companions",
  description: "Find compatible travel partners based on destination, overlapping dates, travel style, interests, and budget. Plan trips, split expenses, and chat in real-time.",
  keywords: ["travel buddy", "find travel companion", "trip matching", "backpacker finder", "travel group", "expense splitting"],
  openGraph: {
    title: "Travel Buddy Finder - Find Your Next Travel Companion",
    description: "Match with compatible travelers based on interests, budget, and travel style. Plan together, chat, and split bills easily.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Travel Buddy Finder",
    description: "Discover compatible travel partners, split expenses, and share your adventures.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white transition-colors duration-300">
        {children}
      </body>
    </html>
  );
}
