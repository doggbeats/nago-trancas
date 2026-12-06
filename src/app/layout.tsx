import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import { MyBookingLink } from "@/components/booking/my-booking-link";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: {
    default: "Agenda Studio — Agendamento",
    template: "%s · Agenda Studio",
  },
  description:
    "Plataforma de agendamento para salões, barbearias, clínicas e profissionais autônomos.",
  applicationName: "Agenda Studio",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#FFFFFF",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${montserrat.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-canvas font-sans text-ink">
        {children}
        <MyBookingLink />
      </body>
    </html>
  );
}
