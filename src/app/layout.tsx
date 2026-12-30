import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { FeedbackToolbar } from "@/components/feedback-toolbar";
import { beforePaint } from "@/components/sidebar-before-paint";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = { title: "Aneka" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: beforePaint }} />
        {children}
        {process.env.NODE_ENV === "development" && <FeedbackToolbar />}
      </body>
    </html>
  );
}
