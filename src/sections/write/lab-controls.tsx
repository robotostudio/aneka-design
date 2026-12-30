"use client";

import type { Editor } from "@tiptap/react";
import { Button } from "@/components/button";
import { usePopover } from "./menu";
import { googleDocsPaste, samplePost } from "./samples";
import { blankPost, load, setConnection, useWrite, type Connection } from "./store";

const connections: [Connection, string][] = [
  ["online", "Works"],
  ["offline", "Offline"],
  ["failing", "Saving fails"],
];

/** Not part of the design. Sets up moments that are hard to reach by hand. */
export function LabControls({ editor }: { editor: Editor | null }) {
  const { connection } = useWrite();
  const { open, setOpen, root } = usePopover();
  return (
    <div ref={root} className="absolute bottom-4 left-4 z-30">
      {open && (
        <div className="absolute bottom-9 left-0 w-64 rounded-12 bg-bg-primary p-3 shadow-menu">
          <p className="font-medium">Connection</p>
          <div className="mt-2 flex gap-1">
            {connections.map(([value, label]) => (
              <Button
                key={value}
                size="small"
                mode={connection === value ? "tertiary" : "ghost"}
                aria-pressed={connection === value}
                onClick={() => setConnection(value)}
              >
                {label}
              </Button>
            ))}
          </div>
          <p className="mt-4 font-medium">Post</p>
          <div className="mt-2 flex flex-col items-start gap-1">
            <Button size="small" onClick={() => load(blankPost)}>
              Start a blank post
            </Button>
            <Button size="small" onClick={() => load(samplePost)}>
              Fill in a sample post
            </Button>
            <Button
              size="small"
              onClick={() => {
                editor?.commands.focus("end");
                editor?.view.pasteHTML(googleDocsPaste);
              }}
            >
              Paste from a messy Google Doc
            </Button>
          </div>
        </div>
      )}
      <Button size="small" mode="dashed" aria-expanded={open} onClick={() => setOpen(!open)}>
        Try states
      </Button>
    </div>
  );
}
