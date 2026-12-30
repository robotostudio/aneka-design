"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/button";
import { linkTo, nameOf } from "@/sections/posts/format";
import type { Post } from "@/sections/posts/store";
import a from "@/sections/posts/ask/ask-bar.module.css";
import type { MediaItem } from "../store";
import { Picture } from "../tile";
import type { Cover, Draft } from "./plan";

export type Stage = "asking" | "done" | "undone" | "cancelled";
const count = (many: number) => (many === 1 ? "One picture" : `${many} pictures`);

/** Suggested words beside each picture. They're fields, so fixing one is just typing. Nothing is saved until you say. */
export function Describe({
  drafts,
  items,
  stage,
  onSave,
  onUndo,
  onCancel,
}: {
  drafts: Draft[];
  items: MediaItem[];
  stage: Stage;
  onSave: (drafts: Draft[]) => void;
  onUndo: () => void;
  onCancel: () => void;
}) {
  const [rows, setRows] = useState(drafts);
  const list = useRef<HTMLUListElement>(null);
  const ready = rows.filter((row) => row.alt.trim());
  const blank = drafts.filter((draft) => !draft.alt).length;

  if (stage !== "asking")
    return (
      <div className={`flex items-center justify-between gap-3 ${a.arrive}`}>
        <p role="status" className="text-[14px] leading-5.5">
          {stage === "done" ? `${count(ready.length)} described. Search can find ${ready.length === 1 ? "it" : "them"} now.` : stage === "undone" ? "Undone. They still need a description." : "OK. Nothing changed."}
        </p>
        {stage === "done" && (
          <Button size="small" mode="tertiary" onClick={onUndo}>
            Undo
          </Button>
        )}
      </div>
    );

  const change = (id: string, patch: Partial<Draft>) => setRows(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  return (
    <div className={`flex flex-col gap-3 ${a.arrive}`}>
      <p className="text-[14px] leading-5.5">
        {blank === 0 ? "Here’s what I see. Change anything that’s off." : blank === drafts.length ? "I can’t make these out. What do they show?" : `Here’s what I see. ${blank === 1 ? "One needs" : `${blank} need`} your words.`}
      </p>
      <ul ref={list} className="flex flex-col gap-3">
        {rows.map((row, index) => {
          const item = items.find((one) => one.id === row.id);
          if (!item) return null;
          return (
            <li key={row.id} className="flex gap-3">
              <span className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-8 bg-bg-primary shadow-ring">
                <Picture item={item} small />
              </span>
              <div className="min-w-0 grow">
                <div className="flex h-5 items-center gap-1.5">
                  {row.was ? (
                    <input
                      aria-label={`New name for ${row.was}`}
                      value={row.title}
                      onChange={(event) => change(row.id, { title: event.target.value })}
                      className="min-w-0 field-sizing-content max-w-[70%] rounded-4 bg-transparent font-medium outline-none focus:shadow-[0_0_0_3px_var(--color-bg-tertiary)] focus:bg-bg-tertiary"
                    />
                  ) : (
                    <span className="truncate font-medium">{row.title}</span>
                  )}
                  {row.was && <span className="shrink-0 truncate text-text-tertiary">was {row.was}</span>}
                </div>
                <textarea
                  data-alt
                  rows={1}
                  aria-label={`Alt text for ${row.title}`}
                  value={row.alt}
                  placeholder="What does it show?"
                  onChange={(event) => change(row.id, { alt: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                    event.preventDefault();
                    const fields = [...(list.current?.querySelectorAll<HTMLElement>("[data-alt]") ?? [])];
                    if (event.metaKey || event.ctrlKey || !fields[index + 1]) onSave(ready);
                    else fields[index + 1].focus();
                  }}
                  className="mt-1 block w-full resize-none rounded-8 bg-control-bg px-2 py-1.5 field-sizing-content shadow-ring outline-none placeholder:text-text-quaternary focus:shadow-[0_0_0_1px_var(--color-fill-tertiary)]"
                />
              </div>
            </li>
          );
        })}
      </ul>
      <div className="sticky -bottom-3 -mx-4 -mb-3 flex items-center gap-1.5 bg-bg-secondary px-4 pt-1 pb-3">
        <Button mode="primary" disabled={!ready.length} onClick={() => onSave(ready)}>
          {ready.length > 1 ? `Use all ${ready.length}` : "Use this"}
        </Button>
        <Button mode="ghost" onClick={onCancel}>
          Not now
        </Button>
      </div>
    </div>
  );
}

/** Three pictures for a post, best first, each with its reason. */
export function Covers({
  post,
  covers,
  items,
  stage,
  onUse,
  onUndo,
  onReveal,
}: {
  post?: Post;
  covers: Cover[];
  items: MediaItem[];
  stage: Stage;
  onUse: (item: MediaItem) => void;
  onUndo: () => void;
  onReveal: (id: string) => void;
}) {
  const [chosen, setChosen] = useState(covers[0].id);
  const row = useRef<HTMLDivElement>(null);
  const item = items.find((one) => one.id === chosen);
  if (!post || post.trashed) return <p className="text-text-tertiary">This post is in Trash now.</p>;

  if (stage === "done" || stage === "undone")
    return (
      <div className={`flex flex-col gap-2 ${a.arrive}`}>
        <p role="status" className="text-[14px] leading-5.5">
          {stage === "undone" ? "Undone. The post is as it was." : post.status === "published" ? "It’s the cover. Readers see it once you publish your edits." : "It’s the cover."}
        </p>
        <Link href={linkTo(post)} prefetch={false} className="-mx-2 flex items-center gap-3 rounded-8 p-2 outline-none hover:bg-bg-tertiary focus-visible:bg-bg-tertiary">
          <span className="flex h-10 w-15 shrink-0 items-center justify-center overflow-hidden rounded-6 bg-bg-primary shadow-ring">
            {stage === "done" && item && <Picture item={item} small />}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium">{nameOf(post)}</span>
            <span className="block truncate text-text-secondary">{post.status === "draft" ? "Draft" : "Published"}</span>
          </span>
        </Link>
        {stage === "done" && (
          <div>
            <Button size="small" mode="tertiary" onClick={onUndo}>
              Undo
            </Button>
          </div>
        )}
      </div>
    );

  return (
    <div className={`flex flex-col gap-3 ${a.arrive}`}>
      <p className="text-[14px] leading-5.5">{covers.length === 1 ? "This one could work" : "These could work"} for “{nameOf(post)}”.</p>
      <div
        ref={row}
        role="radiogroup"
        aria-label="Covers"
        onKeyDown={(event) => {
          const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
          if (!step) return;
          event.preventDefault();
          const at = covers.findIndex((cover) => cover.id === chosen);
          const next = (at + step + covers.length) % covers.length;
          setChosen(covers[next].id);
          row.current?.querySelectorAll<HTMLElement>("[role=radio]")[next]?.focus();
        }}
        className="grid grid-cols-3 gap-2"
      >
        {covers.map((cover) => {
          const picture = items.find((one) => one.id === cover.id);
          if (!picture) return null;
          const on = cover.id === chosen;
          return (
            <button key={cover.id} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} onClick={() => setChosen(cover.id)} className="group/cover min-w-0 text-left outline-none">
              <span
                className={`relative flex aspect-3/2 items-center justify-center overflow-hidden rounded-8 bg-bg-primary after:absolute after:inset-0 after:rounded-8 ${on ? "after:shadow-[inset_0_0_0_2px_var(--color-blue-base)]" : "after:shadow-[inset_0_0_0_1px_#d6d5d41f] group-hover/cover:after:shadow-[inset_0_0_0_1px_var(--color-fill-tertiary)]"} group-focus-visible/cover:outline-2 group-focus-visible/cover:outline-offset-2 group-focus-visible/cover:outline-text-tertiary`}
              >
                <Picture item={picture} />
              </span>
              <span className={`mt-1.5 block text-[12px] leading-4 text-balance ${on ? "text-text-primary" : "text-text-secondary"}`}>{cover.why}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5">
        <Button mode="primary" disabled={!item} onClick={() => item && onUse(item)}>
          Use as cover
        </Button>
        <Button mode="ghost" disabled={!item} onClick={() => item && onReveal(item.id)}>
          Show in library
        </Button>
      </div>
    </div>
  );
}
