import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BookEasy - online booking for local businesses",
  description: "Let customers book appointments online. Built for salons, classes, clinics and shops.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
