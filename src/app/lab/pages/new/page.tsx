import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { Builder } from "@/sections/pages/builder";

export const metadata: Metadata = { title: "New page · Aneka" };

// The sample website's typeface, so the page never looks like part of Aneka.
const site = Schibsted_Grotesk({ subsets: ["latin"] });

export default function Page() {
  return <Builder font={site.className} page="new" />;
}
