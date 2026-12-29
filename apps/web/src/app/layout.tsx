import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Handhop",
  description: "Find a trusted Specialist near you in Davao City.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
