import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Vision Board 2027 · Live board"
};

// Dark browser chrome on phones to match the board.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0f2f2b"
};

export default function BoardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
