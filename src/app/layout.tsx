import type { Metadata, Viewport } from "next";
import { Yuji_Syuku, Caveat, Inter } from "next/font/google";
import "./globals.css";

const yujiSyuku = Yuji_Syuku({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-yuji",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LetItGo — Release Your Thoughts",
  description:
    "A serene, zero-login stress-relief ritual. Write or draw what weighs on you onto an autumn maple leaf and release it into the fire.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "LetItGo",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0b0e11",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${yujiSyuku.variable} ${caveat.variable} ${inter.variable} h-full antialiased dark`}
    >
      <body className="h-[100dvh] w-full overflow-hidden bg-[#0b0e11] text-[#e6dfd5] select-none overscroll-none">
        {children}
      </body>
    </html>
  );
}
