import type { Metadata, Viewport } from "next";
import { vbBody, vbDisplay } from "./fonts";
import "./vision.css";

export const metadata: Metadata = {
  title: "UNITAR Vision Board 2027",
  description:
    "What’s your goal for 2027? Add your photo and goal to the UNITAR Vision Board, get a card to share, and see it on the big screen at Bangkit Series: 2026 Recap, 2027 Reset.",
  openGraph: {
    title: "UNITAR Vision Board 2027",
    description: "Add your photo and your goal for 2027 to the UNITAR Vision Board."
  }
};

// viewport-fit=cover lets the safe-area insets (notch, home indicator) be honoured in CSS.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f6f8fb"
};

export default function VisionLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${vbBody.variable} ${vbDisplay.variable}`}>{children}</div>;
}
