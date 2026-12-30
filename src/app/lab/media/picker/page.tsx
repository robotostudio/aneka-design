import type { Metadata } from "next";
import { PickerLab } from "@/sections/media/picker-lab";

export const metadata: Metadata = { title: "Media picker · Aneka" };

export default function Page() {
  return <PickerLab />;
}
