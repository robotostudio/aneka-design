import type { Metadata } from "next";
import { LibraryScreen } from "@/sections/media/library-screen";

export const metadata: Metadata = { title: "Media · Aneka" };

export default function MediaPage() {
  return <LibraryScreen ask />;
}
