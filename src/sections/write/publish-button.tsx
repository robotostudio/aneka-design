"use client";

import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { usePopover } from "./menu";
import { clock, hasUnpublishedChanges, publish, useWrite } from "./store";
import { ownerOf, site } from "./url";
import { PostStatus } from "./post-status";
import { StatusGlyph } from "./status-glyph";
import s from "./write.module.css";

function imagesWithoutAlt(editor: Editor | null) {
  const at: number[] = [];
  editor?.state.doc.descendants((node, pos) => {
    if (node.type.name === "image" && node.attrs.kind === "image" && !node.attrs.decorative && !node.attrs.alt.trim()) at.push(pos);
  });
  return at;
}

export function PublishButton({
  editor,
  onMissingTitle,
  onUrl,
}: {
  editor: Editor | null;
  onMissingTitle: () => void;
  onUrl: () => void;
}) {
  const state = useWrite();
  const { post, status, published, publishing } = state;
  const [copied, setCopied] = useState(false);
  const changed = hasUnpublishedChanges(state);
  const live = !!published && !changed;
  // Once it's live there's nothing left to decide, so the next click goes wherever it was going.
  const { open, setOpen, root } = usePopover(live);
  const moving = !!published && published.slug !== post.slug;
  const taken = open ? ownerOf(post.slug) : undefined;
  const noAlt = open ? imagesWithoutAlt(editor) : [];

  const waiting =
    status === "offline"
      ? "You’re offline. You can publish once you’re back."
      : status === "failed"
        ? "Your latest words aren’t saved yet, so they can’t go live."
        : undefined;

  const heading = live ? "This post is live" : published ? "Publish your changes" : "Ready to publish?";
  const detail = live
    ? `Live since ${clock(published.at)}. New edits stay private.`
    : published
      ? "Readers still see the version before these."
      : "It goes live straight away, for everyone.";

  return (
    <div ref={root} className="relative">
      <Button
        mode={live ? "secondary" : "primary"}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={status === "new"}
        onClick={() => setOpen(!open)}
      >
        {live ? <PostStatus status="published" /> : published ? "Publish changes" : "Publish"}
      </Button>
      {open && (
        <div
          role="dialog"
          aria-label="Publish"
          className="absolute top-9 right-0 z-30 w-84 rounded-12 bg-bg-primary p-4 shadow-menu"
        >
          {/* The frame, the mark and the URL stay put. Only the words and the bottom edge change. */}
          <div className="flex items-center gap-2">
            <StatusGlyph state={live ? "done" : publishing ? "busy" : "open"} />
            <p key={heading} className={`text-[14px] leading-5 font-medium ${s.arrive}`}>
              {heading}
            </p>
          </div>
          <p key={detail} className={`mt-1 text-text-secondary tabular-nums ${s.arrive}`}>
            {detail}
          </p>
          <div className="mt-3 flex h-8 items-center gap-2 rounded-8 bg-control-bg pr-1 pl-2.5">
            <span className="min-w-0 grow truncate text-text-tertiary">
              {site}
              <span className="text-text-primary">{post.slug || "…"}</span>
            </span>
            {live && (
              <Button
                size="small"
                mode="ghost"
                className={s.arrive}
                onClick={() => {
                  navigator.clipboard.writeText(encodeURI(`https://${site}${published.slug}`)).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                }}
                aria-label={copied ? "Copied" : "Copy link"}
                data-tip="Copy link"
                start={<Icon name={copied ? "check" : "copy"} />}
              />
            )}
          </div>

          <div data-open={!live} inert={!!live} className={s.collapse}>
            <div>
              {!post.title.trim() && (
                <Check
                  tone="text-red-base"
                  text="It needs a title first."
                  action="Add title"
                  onClick={() => {
                    setOpen(false);
                    onMissingTitle();
                  }}
                />
              )}
              {post.title.trim() && !post.slug && (
                <Check
                  tone="text-red-base"
                  text="It needs a URL."
                  action="Add one"
                  onClick={() => {
                    setOpen(false);
                    onUrl();
                  }}
                />
              )}
              {taken && (
                <Check
                  tone="text-red-base"
                  text={`“${taken.title || "An untitled post"}” has the same URL.`}
                  action="Change it"
                  onClick={() => {
                    setOpen(false);
                    onUrl();
                  }}
                />
              )}
              {moving && (
                <div className="mt-3 flex items-start gap-2">
                  <span className="mt-px">
                    <StatusGlyph state="done" />
                  </span>
                  <p className="min-w-0 text-pretty">Its old URL will bring people to the new one.</p>
                </div>
              )}
              {noAlt.length > 0 && (
                <Check
                  tone="text-amber-base"
                  text={`${noAlt.length === 1 ? "An image has" : `${noAlt.length} images have`} no alt text.`}
                  action="Show me"
                  onClick={() => {
                    setOpen(false);
                    editor?.chain().focus().setNodeSelection(noAlt[0]).scrollIntoView().run();
                  }}
                />
              )}
              {waiting && <Check tone="text-amber-base" text={waiting} />}
              <Button
                mode="primary"
                size="large"
                className="mt-4 w-full"
                disabled={!post.title.trim() || !post.slug || !!taken || !!waiting || publishing || status === "saving"}
                onClick={publish}
              >
                {publishing
                  ? "Publishing"
                  : status === "saving"
                    ? "Saving first"
                    : published
                      ? "Publish changes"
                      : "Publish now"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Each problem says what's wrong and takes you to it. */
function Check({
  tone,
  text,
  action,
  onClick,
}: {
  tone: string;
  text: string;
  action?: string;
  onClick?: () => void;
}) {
  return (
    <div className="mt-3 flex items-start gap-2">
      <Icon name="warning" className={`mt-px ${tone}`} />
      <p className="grow">{text}</p>
      {action && (
        <button type="button" onClick={onClick} className="shrink-0 rounded-4 font-medium text-text-link hover:underline">
          {action}
        </button>
      )}
    </div>
  );
}
