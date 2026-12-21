import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Vision Board 2027 · Launch",
  robots: { index: false, follow: false }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a2a45"
};

export default function LaunchLayout({ children }: { children: React.ReactNode }) {
  return children;
}
