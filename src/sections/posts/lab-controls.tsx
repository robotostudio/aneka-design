"use client";

import { useRouter, usePathname } from "next/navigation";
import { useId } from "react";
import { Button } from "@/components/button";
import { reset, setMode } from "./store";

/** Not part of the design. Sets up moments that are hard to reach by hand. */
export function LabControls() {
  const id = useId();
  const router = useRouter();
  const oneRow = usePathname() === "/lab/posts/one-row";
  const states: [string, () => void][] = [
    [oneRow ? "Show two rows on top" : "Show one row on top", () => router.push(oneRow ? "/lab/posts/library" : "/lab/posts/one-row")],
    ["Start again", () => reset("sample")],
    ["No posts", () => reset("empty")],
    ["2,000 posts", () => reset("many")],
    ["Loading", () => setMode("loading")],
    ["Couldn’t load", () => setMode("failed")],
  ];
  return (
    <>
      <div id={id} popover="auto" className="fixed inset-auto right-20 bottom-14 m-0 rounded-12 bg-bg-primary p-3 text-text-primary shadow-popover">
        <div className="flex flex-col items-start gap-1">
          {states.map(([label, run]) => (
            <Button key={label} size="small" onClick={run}>
              {label}
            </Button>
          ))}
        </div>
      </div>
      <Button size="small" mode="dashed" popoverTarget={id} className="fixed right-20 bottom-6 z-30 bg-bg-primary">
        Try states
      </Button>
    </>
  );
}
