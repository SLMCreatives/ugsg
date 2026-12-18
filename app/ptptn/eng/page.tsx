import type { Metadata } from "next";

import { PtptnLanding } from "@/components/ptptn/landing";

export const metadata: Metadata = {
  title: "Free 1-to-1 PTPTN Application Session · January 2027 | UNITAR",
  description:
    "Secure your funding for the rest of your education journey. Book a free 1-to-1 PTPTN application session with the UNITAR Student Success Team, 4–15 January 2027.",
  alternates: { languages: { ms: "/ptptn", en: "/ptptn/eng" } },
  openGraph: {
    title: "Secure your funding for the rest of your education journey",
    description:
      "Free 30-minute 1-to-1 PTPTN session, online. Limited slots: 4–15 January 2027.",
    images: ["/ptptn/hero-students.jpg"],
    locale: "en_MY"
  }
};

export default function PTPTNPageEN() {
  return <PtptnLanding lang="en" />;
}
