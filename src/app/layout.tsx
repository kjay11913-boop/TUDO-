import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope";
import "@fontsource-variable/fraunces";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";

export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:3000"),
  title: {
    default: "Tudo — Rent, rewards and your neighborhood in one place",
    template: "%s · Tudo",
  },
  description:
    "Tudo is Nairobi's neighborhood money app for tenants, landlords and merchants: fee-free rent rails, KES 1-pegged TudoPoints, and a 2 km local rewards network.",
  applicationName: "Tudo",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Tudo",
  },
  formatDetection: { telephone: false },
  openGraph: {
    title: "Tudo — Your household, running smarter",
    description:
      "Fee-free rent rails, TudoPoints worth KES 1 each, and the best of Kilimani within 2 km.",
    type: "website",
    siteName: "Tudo",
    locale: "en_KE",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#5A1A26",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-paper text-ink antialiased">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
