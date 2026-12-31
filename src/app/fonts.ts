import { Inter_Tight, Poppins } from "next/font/google";

export { coolvetica } from "@/app/coolvetica";

export const interTight = Inter_Tight({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter-tight",
  preload: false,
});

export const poppins = Poppins({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-poppins",
});
