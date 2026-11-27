import { DM_Sans, Manrope } from "next/font/google";

// Same faces as the Bangkit Series survey, so the board and the event feel like one thing.
export const vbBody = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--vb-font-body",
  display: "swap"
});

export const vbDisplay = Manrope({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--vb-font-display",
  display: "swap"
});
