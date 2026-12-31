"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { kinds, type BlockType } from "./blocks";
import { starts } from "./starts";

/** The one frame at the side. It never changes size by itself, whatever is in it. */
export const frame = "absolute inset-y-3 right-3 z-20 flex w-(--panel) flex-col rounded-12 bg-bg-primary shadow-menu";

function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div data-panel role="dialog" aria-label={title} className={frame}>
      <div className="flex h-11 shrink-0 items-center justify-between pr-2 pl-3 font-medium">
        <span className="truncate">{title}</span>
        <Button mode="ghost" aria-label="Close" onClick={onClose} start={<Icon name="close" />} />
      </div>
      {children}
    </div>
  );
}

/** Names only, because the block itself is standing on the page. */
export function AddPanel({
  type,
  after,
  onLook,
  onAdd,
  onClose,
}: {
  type: BlockType;
  after?: string;
  onLook: (type: BlockType) => void;
  onAdd: (type: BlockType) => void;
  onClose: () => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => list.current?.focus({ preventScroll: true }), []);
  const at = kinds.findIndex((kind) => kind.type === type);

  return (
    <Panel title={after ? `Add after ${after}` : "Add at the top"} onClose={onClose}>
      <div
        ref={list}
        role="listbox"
        tabIndex={0}
        aria-label="Blocks"
        aria-activedescendant={`add-${type}`}
        onKeyDown={(event) => {
          const by = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
          if (by) {
            event.preventDefault();
            onLook(kinds[(at + by + kinds.length) % kinds.length].type);
          } else if (event.key === "Enter") {
            event.preventDefault();
            onAdd(type);
          }
        }}
        className="min-h-0 grow overflow-y-auto px-1 outline-none"
      >
        {kinds.map((kind) => (
          <div
            key={kind.type}
            id={`add-${kind.type}`}
            role="option"
            aria-selected={kind.type === type}
            onClick={() => {
              list.current?.focus({ preventScroll: true });
              onLook(kind.type);
            }}
            onDoubleClick={() => onAdd(kind.type)}
            className="cursor-pointer rounded-8 px-2 py-1.5 hover:bg-bg-secondary aria-selected:bg-control-selected"
          >
            <p className="font-medium">{kind.name}</p>
            <p className="text-text-tertiary">{kind.about}</p>
          </div>
        ))}
      </div>
      <div className="mt-auto flex shrink-0 gap-2 border-t border-fill-quaternary p-3">
        <Button size="large" className="grow" onClick={onClose}>
          Cancel
        </Button>
        <Button size="large" mode="primary" className="grow" onClick={() => onAdd(type)}>
          Add block
        </Button>
      </div>
    </Panel>
  );
}

/** Ways to begin. Like adding a block, only the names are here: the whole page stands on the sheet while you look. */
export function StartPanel({ trying, onLook, onKeep, onDescribe, onClose }: { trying?: string; onLook: (key: string) => void; onKeep: (key: string) => void; onDescribe: () => void; onClose?: () => void }) {
  const list = useRef<HTMLDivElement>(null);
  return (
    <div data-panel role="group" aria-label="Start a page" className={frame}>
      <div className="flex h-11 shrink-0 items-center justify-between pr-2 pl-3 font-medium">
        Start from
        {trying && onClose && <Button mode="ghost" aria-label="Back to an empty page" onClick={onClose} start={<Icon name="close" />} />}
      </div>
      <div ref={list} className="min-h-0 grow overflow-y-auto px-1 pb-1">
        {starts.map((start, index) => (
          <button
            key={start.key}
            type="button"
            aria-pressed={start.key === trying}
            onKeyDown={(event) => {
              const by = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
              if (!by) return;
              event.preventDefault();
              list.current?.querySelectorAll("button")[(index + by + starts.length) % starts.length].focus();
              onLook(starts[(index + by + starts.length) % starts.length].key);
            }}
            onClick={() => onLook(start.key)}
            onDoubleClick={() => onKeep(start.key)}
            className="block w-full rounded-8 px-2 py-1.5 text-left hover:bg-bg-secondary aria-pressed:bg-control-selected"
          >
            <p className="font-medium">{start.name}</p>
            <p className="text-text-tertiary">{start.about}</p>
          </button>
        ))}
        <div aria-hidden className="mx-2 my-1 h-px bg-fill-quaternary" />
        <button type="button" onClick={onDescribe} className="block w-full rounded-8 px-2 py-1.5 text-left hover:bg-bg-tertiary">
          <p className="font-medium">Describe it</p>
          <p className="text-text-tertiary">AI Marketer writes the first version</p>
        </button>
      </div>
      {trying && (
        <div className="shrink-0 border-t border-fill-quaternary p-3">
          <Button size="large" mode="primary" className="w-full" onClick={() => onKeep(trying)}>
            Use this page
          </Button>
        </div>
      )}
    </div>
  );
}
