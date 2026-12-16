import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Campus IT Manager · Thangavelu Engineering College",
    template: "%s · Campus IT Manager",
  },
  description:
    "The IT estate, maintenance, procurement and reporting command centre for Thangavelu Engineering College, Chennai.",
  applicationName: "Campus IT Manager",
  keywords: ["Thangavelu Engineering College", "Campus IT Manager", "asset management", "helpdesk"],
  authors: [{ name: "Thangavelu Engineering College" }],
};

export const viewport: Viewport = {
  themeColor: "#073B2A",
  width: "device-width",
  initialScale: 1,
};

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300..700&family=Manrope:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-paper text-ink">{children}</body>
    </html>
  );
}
