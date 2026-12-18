import type { Metadata } from "next";

import { PtptnLanding } from "@/components/ptptn/landing";

export const metadata: Metadata = {
  title: "Sesi Bimbingan PTPTN 1-ke-1 Percuma · Januari 2027 | UNITAR",
  description:
    "Jamin pembiayaan anda untuk sepanjang perjalanan pengajian. Tempah sesi bimbingan permohonan PTPTN 1-ke-1 percuma bersama Student Success Team UNITAR, 4–15 Januari 2027.",
  alternates: { languages: { ms: "/ptptn", en: "/ptptn/eng" } },
  openGraph: {
    title: "Jamin pembiayaan anda untuk sepanjang perjalanan pengajian",
    description:
      "Sesi bimbingan PTPTN 1-ke-1 percuma, 30 minit, dalam talian. Slot terhad: 4–15 Januari 2027.",
    images: ["/ptptn/hero-students.jpg"],
    locale: "ms_MY"
  }
};

export default function PTPTNPageBM() {
  return <PtptnLanding lang="ms" />;
}
