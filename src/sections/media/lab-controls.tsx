"use client";

import { useId, useState } from "react";
import { Button } from "@/components/button";
import { sampleUploads } from "./samples";
import { add, reset, setConnection } from "./store";

/** Not part of the design. Sets up moments that are hard to reach by hand. */
export function LabControls() {
  const id = useId();
  const [failing, setFailing] = useState(false);
  return (
    <>
      <div id={id} popover="auto" className="fixed inset-auto bottom-14 left-[calc(var(--panel-left)+24px)] m-0 w-64 rounded-12 bg-bg-primary p-3 text-text-primary shadow-menu">
        <p className="font-medium">Uploads</p>
        <div className="mt-2 flex flex-col items-start gap-1">
          <Button size="small" onClick={() => add(sampleUploads())}>
            Upload 8 files, 4 with problems
          </Button>
          <Button
            size="small"
            mode={failing ? "tertiary" : "secondary"}
            aria-pressed={failing}
            onClick={() => {
              setConnection(failing ? "online" : "failing");
              setFailing(!failing);
            }}
          >
            Drop every connection
          </Button>
        </div>
        <p className="mt-4 font-medium">Library</p>
        <div className="mt-2 flex gap-1">
          <Button size="small" onClick={() => reset(true)}>
            Empty
          </Button>
          <Button size="small" onClick={() => reset(false)}>
            Start again
          </Button>
        </div>
      </div>
      <Button size="small" mode="dashed" popoverTarget={id} className="fixed bottom-6 left-[calc(var(--panel-left)+24px)] z-30 bg-bg-primary">
        Try states
      </Button>
    </>
  );
}
