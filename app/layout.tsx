import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EAIC — Engineering AI Calculations",
  description: "Turn 2D engineering drawings into detailed calculation reports via WhatsApp",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
