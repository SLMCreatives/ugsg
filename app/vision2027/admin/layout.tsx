import type { Metadata } from "next";

export const metadata: Metadata = { title: "Vision Board 2027 · Staff", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
