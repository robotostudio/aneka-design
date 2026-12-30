import type { Metadata } from "next";
import { WriteScreen } from "@/sections/write/write-screen";

export const metadata: Metadata = { title: "Write · Aneka" };

export default function WritePage() {
  return <WriteScreen insight ask="step" />;
}
