import { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

export const metadata: Metadata = {
  title: "PTPTN 1-to-1 Application Session | UNITAR",
  description:
    "Book a free 1-to-1 PTPTN application session with the UNITAR Student Success Team."
};

export default function PTPTNLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-sand-50 font-sans text-sand-900">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
