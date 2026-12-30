import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { FeedbackToolbar } from "@/components/feedback-toolbar";
import "./globals.css";

// opsz gives large text Inter's tighter display shapes, as on Profound.
const inter = Inter({ subsets: ["latin"], axes: ["opsz"], variable: "--font-inter" });

export const metadata: Metadata = { title: "Aneka" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        {children}
        {process.env.NODE_ENV === "development" && <FeedbackToolbar />}
      </body>
    </html>
  );
}
