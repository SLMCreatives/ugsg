import { DM_Sans, Manrope } from "next/font/google";

// Shared by /bangkit26recap and /vision2027. Declare each Google font ONCE in the
// whole app: two DM_Sans()/Manrope() calls with different options make the
// Turbopack production build fail with "next/font/google queries have exactly one entry".
export const bangkitBody = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--bk-font-body",
  display: "swap"
});

export const bangkitDisplay = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--bk-font-display",
  display: "swap"
});
