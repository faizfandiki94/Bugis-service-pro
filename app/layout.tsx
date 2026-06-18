import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bugis Service Pro",
  description: "Premium restaurant staff training and hourly task management."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
