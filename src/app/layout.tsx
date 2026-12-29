import type { Metadata, Viewport } from "next";
import { coolvetica, interTight, poppins } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Interval",
  description: "A private watchlist for two people",
  icons: { icon: "/icons/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#121211",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${coolvetica.variable} ${interTight.variable} ${poppins.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
