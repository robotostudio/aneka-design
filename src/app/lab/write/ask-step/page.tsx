import type { Metadata } from "next";
import { samplePost } from "@/sections/write/samples";
import { WriteScreen } from "@/sections/write/write-screen";

export const metadata: Metadata = { title: "How we price for teams · Aneka" };

export default function Page() {
  return <WriteScreen draft="aneka-write-ask-step" first={samplePost} self="post-0" insight ask="step" lab />;
}
