import type { Metadata, Viewport } from "next";
import {
  DM_Serif_Display,
  Kalam,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const dmSerif = DM_Serif_Display({
  variable: "--font-dm-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const kalam = Kalam({
  variable: "--font-kalam",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Planner Rumah Tangga",
  description:
    "Aplikasi mobile-first untuk mengatur anggaran rumah tangga, tagihan wajib, menu masakan 30 hari, dan daftar belanja tukang sayur.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Planner Rumah Tangga",
  },
};

export const viewport: Viewport = {
  themeColor: "#3D6B52",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${dmSerif.variable} ${kalam.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--theme-bg)] text-[var(--theme-ink)] selection:bg-[var(--theme-primary)]/15 selection:text-[var(--theme-dark)]">
        {children}
      </body>
    </html>
  );
}
