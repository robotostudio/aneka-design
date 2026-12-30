"use client";

import type { Editor } from "@tiptap/react";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { setSlug } from "./details";
import { StatusGlyph } from "./status-glyph";
import { useWrite } from "./store";
import { freeSlug, isReserved, ownerOf, site, slugFromLink, slugify, slugInput, uniqueSlug, type Owner } from "./url";

const openPost = (post: Owner) => `/write?post=${post.id}`;
const nameOf = (post: Owner) => (post.title ? `“${post.title}”` : "An untitled post");

const action = "flex size-6 shrink-0 items-center justify-center rounded-6 text-text-secondary";

/**
 * The post's address, always in sight under the title. It looks after itself: it follows the title until
 * someone changes it or the post is live, picks one nobody has, and never breaks a link that's been shared.
 */
export function UrlField({
  editor,
  open,
  onOpen,
}: {
  editor: Editor;
  open: boolean;
  onOpen: (open: boolean) => void;
}) {
  const { post, published } = useWrite();
  const button = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);
  const wanted = slugify(post.title);
  const inTheWay = !post.slugTouched && !published && post.slug !== wanted ? ownerOf(wanted) : undefined;

  return (
    <div className="relative mt-3 flex h-7 items-center gap-2">
      {/* A soft fill and no outline: with one it competed with the title, and with neither it went unnoticed. */}
      <div className="flex h-7 max-w-full shrink-0 items-center rounded-8 bg-bg-secondary pr-0.5">
        <button
          ref={button}
          type="button"
          aria-label={post.slug ? `Change the URL, ${site}${post.slug}` : "Add a URL"}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => onOpen(!open)}
          className="group flex h-7 min-w-0 items-center gap-1.5 rounded-8 pl-2"
        >
          <Icon name="globe" size={14} className="text-text-tertiary" />
          <span className="truncate text-text-tertiary">
            {site}
            {post.slug ? (
              <span className="text-text-primary">{post.slug}</span>
            ) : (
              <span className="text-amber-base">add-a-url</span>
            )}
          </span>
          {/* The whole address opens the editor, but only the pencil lights up, the same as copy does. */}
          <span className={`${action} group-hover:bg-bg-quaternary group-hover:text-text-primary group-aria-expanded:bg-bg-quaternary group-aria-expanded:text-text-primary`}>
            <Icon name="edit" size={14} />
          </span>
        </button>
        {published && (
          <button
            type="button"
            aria-label={copied ? "Copied" : "Copy the live link"}
            data-tip="Copy the live link"
            onClick={() => {
              navigator.clipboard.writeText(encodeURI(`https://${site}${published.slug}`)).catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className={`${action} hover:bg-bg-quaternary hover:text-text-primary`}
          >
            <Icon name={copied ? "check" : "copy"} size={14} />
          </button>
        )}
      </div>
      {!open && !published && !post.slugTouched && (inTheWay || !post.slug) && (
        <p className="min-w-0 truncate text-text-tertiary">
          {inTheWay ? (
            <>
              The first is used by{" "}
              <Link href={openPost(inTheWay)} target="_blank" className="text-text-secondary underline underline-offset-2 hover:text-text-primary">
                {nameOf(inTheWay)}
              </Link>
            </>
          ) : (
            "Your title has no letters to use"
          )}
        </p>
      )}
      {open && (
        <UrlEditor
          editor={editor}
          onClose={(refocus) => {
            onOpen(false);
            if (refocus) button.current?.focus();
          }}
        />
      )}
    </div>
  );
}

function UrlEditor({ editor, onClose }: { editor: Editor; onClose: (refocus: boolean) => void }) {
  const { post, published } = useWrite();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // Always a new object, so the cursor is put back even when cleaning leaves the same words.
  const [entry, setEntry] = useState<{ text: string; caret?: number }>({ text: post.slug });
  const { text } = entry;
  const setText = (next: string, at?: number) => setEntry({ text: next, caret: at });
  const [pasted, setPasted] = useState(false);

  const fromTitle = uniqueSlug(post.title);
  const typed = slugify(text);
  // Left empty, it goes back to following the title.
  const slug = typed || fromTitle;
  const owner = slug === post.slug ? undefined : ownerOf(slug);
  const blocked = !!owner || isReserved(slug) || !slug;
  const free = freeSlug(slug);
  const first = slug === fromTitle ? ownerOf(slugify(post.title)) : undefined;

  function save(next = slug) {
    if (next !== post.slug) setSlug(editor, next);
  }

  // Cleaning what's typed can change its length, which would throw the cursor to the end.
  useLayoutEffect(() => {
    if (entry.caret !== undefined) input.current?.setSelectionRange(entry.caret, entry.caret);
  }, [entry]);

  // Clicking away keeps a good URL, and drops one that can't be used. Undo covers both.
  const leave = useRef(() => {});
  useEffect(() => {
    leave.current = () => {
      if (!blocked) save();
      onClose(false);
    };
  });
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!form.current?.parentElement?.contains(event.target as Node)) leave.current();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  let status: ReactNode;
  if (owner)
    status = (
      <Status tone="problem">
        <Link href={openPost(owner)} target="_blank" className="font-medium underline underline-offset-2">
          {nameOf(owner)}
        </Link>{" "}
        already has this URL.
      </Status>
    );
  else if (isReserved(slug)) status = <Status tone="problem">The blog uses this one itself.</Status>;
  else if (!slug) status = <Status tone="problem">Add a few words, so people can find the post.</Status>;
  else if (published && slug !== published.slug)
    status = (
      <Status tone="good">
        Links to <span className="break-all text-text-primary">{published.slug}</span> will bring people here once you publish.
      </Status>
    );
  else if (!typed) status = <Status tone="good">Follows your title again.</Status>;
  else if (published?.from?.includes(slug)) status = <Status tone="good">This post had this URL before.</Status>;
  else if (published)
    status = (
      <Status tone="good">
        {published.from?.length
          ? `Live. ${published.from.length === 1 ? "1 older URL brings" : `${published.from.length} older URLs bring`} people here too.`
          : "Live. Changing it won't break links you've shared."}
      </Status>
    );
  else if (first)
    status = (
      <Status tone="good">
        Follows your title. It has a number because{" "}
        <Link href={openPost(first)} target="_blank" className="text-text-primary underline underline-offset-2">
          {nameOf(first)}
        </Link>{" "}
        uses the first.
      </Status>
    );
  else if (pasted) status = <Status tone="good">Kept the last part of your link. Nobody else has it.</Status>;
  else
    status = (
      <Status tone="good">
        {slug === fromTitle ? "Follows your title. Nobody else has it." : "Nobody else has it. It won't change with your title."}
      </Status>
    );

  return (
    <form
      ref={form}
      role="dialog"
      aria-label="URL"
      onSubmit={(event) => {
        event.preventDefault();
        if (blocked) return;
        save();
        onClose(true);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onClose(true);
      }}
      className="absolute top-9 left-0 z-20 w-120 max-w-full rounded-12 bg-bg-primary p-4 shadow-menu"
    >
      <label
        className={`flex h-8 items-center rounded-8 bg-control-bg px-2.5 ${blocked ? "shadow-[0_0_0_1px_var(--color-red-base)]" : "shadow-ring focus-within:shadow-[0_0_0_1px_var(--color-fill-tertiary)]"}`}
      >
        <span className="shrink-0 text-text-tertiary">{site}</span>
        <input
          ref={input}
          autoFocus
          aria-label="URL"
          aria-invalid={blocked}
          aria-describedby={`${id}-status`}
          autoComplete="off"
          data-1p-ignore
          spellCheck={false}
          value={text}
          placeholder={fromTitle || "a-few-words"}
          onFocus={(event) => event.target.select()}
          onPaste={(event) => {
            const last = slugFromLink(event.clipboardData.getData("text"));
            if (!last) return;
            event.preventDefault();
            setText(last);
            setPasted(true);
          }}
          onChange={(event) => {
            setPasted(false);
            const { value, selectionStart } = event.target;
            // Japanese and Chinese arrive in steps. Cleaning halfway would break them.
            if ((event.nativeEvent as InputEvent).isComposing) return setText(value);
            const clean = slugInput(value);
            setText(clean, clean === value ? undefined : slugInput(value.slice(0, selectionStart ?? value.length)).length);
          }}
          onCompositionEnd={(event) => setText(slugInput(event.currentTarget.value))}
          className="min-w-0 grow bg-transparent outline-none placeholder:text-text-quaternary"
        />
      </label>
      <div id={`${id}-status`} role="status" className="mt-2">
        {status}
      </div>
      <div className="mt-4 flex items-center gap-1.5">
        {blocked && free && free !== slug ? (
          <Button onClick={() => setText(free)}>Use {free.length > 32 ? `…${free.slice(-24)}` : free}</Button>
        ) : (
          fromTitle && slug !== fromTitle && <Button mode="ghost" className="-ml-2" onClick={() => setText(fromTitle)}>Use title</Button>
        )}
        <div className="grow" />
        <Button mode="ghost" onClick={() => onClose(true)}>
          Cancel
        </Button>
        <Button type="submit" mode="primary" disabled={blocked}>
          Save
        </Button>
      </div>
    </form>
  );
}

function Status({ tone, children }: { tone: "good" | "problem"; children: ReactNode }) {
  return (
    <p className={`flex items-start gap-1.5 ${tone === "problem" ? "text-red-base" : "text-text-secondary"}`}>
      {tone === "problem" ? (
        <Icon name="warning" size={16} className="mt-px" />
      ) : (
        <span className="mt-px">
          <StatusGlyph state="done" />
        </span>
      )}
      <span className="min-w-0 text-pretty">{children}</span>
    </p>
  );
}
