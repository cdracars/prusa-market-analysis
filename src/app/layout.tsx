import type { Metadata } from "next";
import "./globals.css";
import "./workshop.css";
export const metadata: Metadata = {
  title: "Prusa Index — Printers, Kits & Market Observations",
  description:
    "Explore saved Prusa listings and compare observed prices across printers, kits and bundles.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
