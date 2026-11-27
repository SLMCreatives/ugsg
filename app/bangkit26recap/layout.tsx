import type { Metadata, Viewport } from "next";
import { bangkitBody as dmSans, bangkitDisplay as manrope } from "@/lib/fonts-bangkit";

export const metadata: Metadata = {
  title: "Bangkit Series: 2026 Recap, 2027 Reset",
  description:
    "Six students, six real stories, one fresh start. Join UNITAR’s online sharing session on Monday, 21 December 2026, 7.30–8.30 pm on Microsoft Teams. RSVP now."
};

// Same light browser-bar colour as /vision2027 on phones.
export const viewport: Viewport = {
  themeColor: "#f6f8fb"
};

export default function BangkitLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${dmSans.variable} ${manrope.variable}`}>{children}</div>;
}
