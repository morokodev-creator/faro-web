import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { FaroProvider } from "@/context/FaroContext";
import { PwaRegister } from "@/components/PwaRegister";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FARO — Guía Financiera",
  description:
    "Finanzas personales inteligentes: controla tus gastos en segundos, aplica la regla 80/20 y descubre las mejores tasas de ahorro.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FARO",
  },
  icons: {
    icon: "/faro-logo.jpg",
    apple: "/faro-logo.jpg",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F294A",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={plusJakartaSans.variable} suppressHydrationWarning>
      <body
        className="font-sans min-h-screen bg-faro-bg text-faro-ink"
        suppressHydrationWarning
      >
        <PwaRegister />
        <FaroProvider>{children}</FaroProvider>
      </body>
    </html>
  );
}
