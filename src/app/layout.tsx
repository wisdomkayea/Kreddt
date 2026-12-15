import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import { NotificationProvider } from "@/components/ui/ToastNotification";
import { AuthStateListener } from "@/components/auth/AuthStateListener";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "Kreddt | Installment payment management for vendors",
  description:
    "Kreddt helps vendors build customer payment plans, send reminders before every due date, and track each installment in one ledger.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable}`}>
      <body className="min-h-screen bg-[#F3F4F6] font-body antialiased">
        <NotificationProvider>
          <AuthStateListener />
          {children}
        </NotificationProvider>
      </body>
    </html>
  );
}
