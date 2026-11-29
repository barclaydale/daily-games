import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Tabs from "@/components/Tabs";
import "./globals.css";

export const metadata: Metadata = { title: "Daily Games", description: "Today's puzzles and how they went.", robots: { index: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header><h1>Daily Games</h1><Tabs /></header>
        <main>{children}</main>
        <footer><Link href="/setup">Set up this browser</Link></footer>
      </body>
    </html>
  );
}
