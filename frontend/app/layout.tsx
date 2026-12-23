
import type { Metadata } from "next";
import type { ReactNode } from "react";
// @ts-expect-error CSS is loaded by Next.js and has no TypeScript module declaration.
import "./globals.css";

export const metadata: Metadata = {
  title: "TrafficCast",
  description: "Predict tomorrow's traffic, today.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
