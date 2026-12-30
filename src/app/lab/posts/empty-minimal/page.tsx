import type { Metadata } from "next";
import { EmptyLab } from "@/sections/posts/empty-lab";

export const metadata: Metadata = { title: "Posts · Aneka" };

export default function Page() {
  return <EmptyLab look="minimal" />;
}
