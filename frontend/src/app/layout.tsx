import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sindhu Shopping | Local Shopping in Sindhudurg",
  description:
    "Discover and shop products from local sellers across Sindhudurg, Maharashtra.",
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
