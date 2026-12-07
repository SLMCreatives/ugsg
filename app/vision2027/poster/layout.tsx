import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Vision Board 2027 · Posters",
  robots: { index: false, follow: false }
};

export default function PosterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
