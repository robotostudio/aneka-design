"use client";

import { useRef, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { LabControls } from "./lab-controls";
import { MediaPicker, type PickedMedia } from "./media-picker";
import { DropHint, useDrop } from "./shared";
import { addDropped, retry, useMediaItem } from "./store";
import { Picture } from "./tile";

/** A file dropped on the page, shown from the library while it uploads. */
function Dropped({ id }: { id: string }) {
  const item = useMediaItem(id);
  const upload = item?.upload;
  return (
    <figure className="my-6">
      <div className="flex aspect-video items-center justify-center overflow-hidden rounded-6 bg-bg-secondary">{item && <Picture item={item} />}</div>
      <p role="status" className="mt-2 flex items-center justify-center gap-2 text-[12px] leading-4 text-text-tertiary tabular-nums">
        {!item ? "Not in Media" : !upload ? "In the library" : "reason" in upload ? upload.reason : `Uploading · ${Math.round(upload.progress * 100)}%`}
        {upload?.status === "failed" && (
          <Button size="small" onClick={() => retry(id)}>
            Try again
          </Button>
        )}
      </p>
    </figure>
  );
}

/** Not part of the design. A plain page that shows what the picker hands back, until Write opens it for real. */
export function PickerLab() {
  const [open, setOpen] = useState<"all" | "image" | "video">();
  const [items, setItems] = useState<PickedMedia[]>([]);
  const [dropped, setDropped] = useState<string[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const over = useDrop((files) => {
    if (open) return;
    const results = addDropped(files);
    setDropped([...dropped, ...results.flatMap((result) => ("id" in result ? result.id : []))]);
    setProblems(results.flatMap((result) => ("problem" in result ? result.problem : [])));
  });
  const from = useRef<HTMLElement>(null);
  const openers = [
    ["image", "Add images"],
    ["video", "Add videos"],
    ["all", "Add either"],
  ] as const;
  return (
    <AppShell>
      <article className="mx-auto w-full max-w-192 px-6 pt-12 pb-24">
        <h1 className="text-[29.25px] leading-[1.1] font-semibold">How we price for teams</h1>
        <p className="mt-6 text-[15px] leading-6">Most pricing pages count seats. We stopped, because nobody wants to count.</p>
        {items.map((item, index) => (
          <figure key={index} className="my-6">
            {item.kind === "video" ? (
              <video src={item.src} controls className="w-full rounded-6" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.src} alt={item.alt} width={item.width} height={item.height} className="h-auto w-full rounded-6" />
            )}
            {item.caption && <figcaption className="mt-2 text-center text-text-secondary">{item.caption}</figcaption>}
            <p className="mt-2 flex items-center justify-center gap-1.5 text-[12px] leading-4 text-text-tertiary">
              {!item.alt && !item.decorative && <span className="size-1.5 rounded-full bg-amber-base" />}
              {item.decorative ? "Only decoration" : item.alt ? `Alt text: ${item.alt}` : item.suggestion ? `Check alt text: ${item.suggestion}` : "Add alt text"}
            </p>
          </figure>
        ))}
        {dropped.map((id) => (
          <Dropped key={id} id={id} />
        ))}
        {problems.map((problem) => (
          <p key={problem} role="alert" className="mt-2 text-text-secondary">
            {problem}
          </p>
        ))}
        <div className="mt-6 flex gap-2">
          {openers.map(([kind, label]) => (
            <Button
              key={kind}
              start={<Icon name="image" />}
              onClick={(event) => {
                from.current = event.currentTarget;
                setOpen(kind);
              }}
            >
              {label}
            </Button>
          ))}
        </div>
      </article>
      {over && !open && <DropHint className="fixed inset-y-1.5 right-1.5 left-(--panel-left) rounded-12" />}
      {open && (
        <MediaPicker
          kind={open}
          onPick={(picked) => setItems([...items, ...picked])}
          onClose={() => {
            setOpen(undefined);
            requestAnimationFrame(() => from.current?.focus());
          }}
        />
      )}
      <LabControls />
    </AppShell>
  );
}
