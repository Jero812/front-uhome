import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { SessionInitializer } from "@/components/auth/SessionInitializer";
import { Notifications } from "@/components/ui/Notifications";

import "./globals.css";
import "../styles/tokens.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "UHome | Vivienda estudiantil",
  description:
    "Encuentra y gestiona vivienda estudiantil cerca del campus universitario con UHome.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SessionInitializer />
        {children}
        <Notifications />
      </body>
    </html>
  );
}
