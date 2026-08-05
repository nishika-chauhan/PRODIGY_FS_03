import type { Metadata } from "next";
import { Fraunces, Inter, IBM_Plex_Mono } from "next/font/google";
import Navbar from "@/components/Navbar";
import CartDrawer from "@/components/CartDrawer";
import { getCategories } from "@/lib/data";
import "./globals.css";

// Display face: Fraunces — a warm, slightly quirky serif with soft ink-trap
// detailing, used sparingly for headings/wordmark.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["500", "600"],
  style: ["normal", "italic"],
});

// Body face: Inter — quiet, highly legible workhorse for paragraphs and UI copy.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

// Utility face: IBM Plex Mono — used for prices, SKUs, and search, in the
// spirit of a hardware-store inventory ticket.
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: "Foothill Supply Co.",
  description: "Your neighborhood supply store — outdoor gear, hardware, and homegoods.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const categories = await getCategories();

  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable} ${plexMono.variable}`}>
      <body className="min-h-screen bg-[#FAF7F2] font-sans text-stone-900 antialiased">
        <Navbar categories={categories} />
        <CartDrawer />
        <main>{children}</main>
      </body>
    </html>
  );
}
