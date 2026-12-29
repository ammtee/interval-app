import { Inter_Tight, Poppins } from "next/font/google";
import localFont from "next/font/local";

// Coolvetica Regular, declared as 700 because every title is set at 700. That way the
// Inter Tight 700 fallback has the right weight while Coolvetica loads.
export const coolvetica = localFont({
  src: "../../public/fonts/coolvetica.woff2",
  weight: "700",
  style: "normal",
  display: "swap",
  variable: "--font-coolvetica",
  adjustFontFallback: false,
});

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
