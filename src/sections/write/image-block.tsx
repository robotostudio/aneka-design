"use client";

import { mergeAttributes, Node, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { retry, useMedia } from "@/sections/media/store";
import { savedImage } from "./images";
import { usePopover } from "./menu";
import s from "./write.module.css";

type Attrs = {
  /** A web address, from a paste. */
  src: string | null;
  /** Dropped into the text before those files joined the library. */
  imageId: string | null;
  /** A file in the media library, chosen from it or dropped into the text. */
  mediaId: string | null;
  kind: "image" | "video";
  suggestion: string; alt: string; decorative: boolean; caption: string; width: number };

const narrowest = 25;

/** Alt text and caption sit on the image itself, so there's no settings panel to go and find. */
function ImageBlock({ node, selected, updateAttributes, deleteNode }: NodeViewProps) {
  const { src, imageId, mediaId, kind, suggestion, alt, decorative, caption, width } = node.attrs as Attrs;
  const [dragging, setDragging] = useState<number>();
  const shown = dragging ?? width;
  const id = useId();
  const [older] = useState(() => savedImage(imageId));
  const { open, setOpen, root } = usePopover();
  const library = useMedia();
  const media = mediaId ? library?.find((item) => item.id === mediaId) : undefined;
  const upload = media?.upload;
  const image = media?.src || src || older;
  // Arrived while uploading, so it sharpens with the upload and has no entrance of its own.
  const [dropped] = useState(!!upload);
  const [broken, setBroken] = useState(false);
  const progress = upload && "progress" in upload ? upload.progress : 1;
  const look = {
    // Its size takes a moment to read. Until then the picture's own shape is right.
    aspectRatio: media?.width && media.height ? `${media.width} / ${media.height}` : undefined,
    ...(dropped && { filter: progress < 1 ? `blur(${Math.round((1 - progress) * 14)}px)` : undefined, opacity: 0.35 + progress * 0.65 }),
  };
  // Clipped, or the blur would spill past the corners.
  const arrival = dropped ? "[clip-path:inset(0_round_6px)] transition-[filter,opacity] duration-200 ease-out motion-reduce:transition-none" : s.develop;
  const video = kind === "video";
  const described = decorative || alt.trim();

  // Said once, because the percentage changes too often to read out. It comes a moment after the block does:
  // screen readers only hear words that arrive in a status that was already there.
  const saying = !upload ? "" : "reason" in upload ? upload.reason : "Uploading";
  const [said, setSaid] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSaid(saying), 150);
    return () => clearTimeout(timer);
  }, [saying]);

  // Files kept in the browser take a moment to read. Hold their space meanwhile.
  const reading = !!mediaId && (!library || !!media);
  const refused = upload?.status === "refused" && upload.reason;
  if (refused || (!image && !reading))
    return (
      <NodeViewWrapper className="my-6 flex items-center gap-3 rounded-8 bg-bg-secondary p-4 text-[13px] leading-4.5">
        <Icon name="image" className="text-text-tertiary" />
        <p className="grow text-text-secondary">{refused || (mediaId ? "This file isn’t in Media. It was removed, or didn’t finish uploading." : "This image didn’t finish uploading.")}</p>
        <Button size="small" onClick={deleteNode}>
          Remove
        </Button>
      </NodeViewWrapper>
    );

  return (
    <NodeViewWrapper as="figure" className="group my-6 text-[13px] leading-4.5">
      <div
        ref={root}
        style={{ width: `${shown}%` }}
        className={`relative mx-auto rounded-6 ${selected ? "outline-2 outline-blue-base" : ""}`}
      >
        {broken ? (
          // HEIC, mostly. It uploads, but this browser can't draw it.
          <div className="flex aspect-video flex-col items-center justify-center gap-2 rounded-6 bg-bg-secondary text-text-secondary">
            <Icon name="image" className="text-text-tertiary" />
            {media?.title ?? "This browser can’t show this file"}
          </div>
        ) : image && video ? (
          <video
            // A moment in, so it doesn't open on a black frame.
            src={`${image}#t=0.1`}
            aria-label={alt || "Video"}
            controls
            preload="metadata"
            onError={() => setBroken(true)}
            style={look}
            className={`w-full rounded-6 bg-bg-base ${arrival}`}
          />
        ) : image ? (
          // The file lives in this browser, so there's nothing for next/image to optimise.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={alt} onError={() => setBroken(true)} style={look} data-drag-handle className={`w-full rounded-6 ${arrival}`} />
        ) : (
          <div style={{ aspectRatio: look.aspectRatio ?? "16 / 9" }} className="rounded-6 bg-bg-secondary" />
        )}
        <span role="status" className="sr-only">
          {said}
        </span>
        {selected && <div className="pointer-events-none absolute inset-0 rounded-6 bg-blue-base/8" />}
        {image && (
          <>
            {(["left", "right"] as const).map((side) => (
              <ResizeHandle
                key={side}
                side={side}
                width={shown}
                shown={selected || dragging !== undefined}
                onDrag={setDragging}
                onDone={(next) => {
                  setDragging(undefined);
                  if (next !== width) updateAttributes({ width: next });
                }}
              />
            ))}
            {upload && upload.status !== "refused" && (
              <div className="absolute bottom-2 left-2 flex h-7 items-center gap-2 rounded-8 bg-bg-primary px-2 font-medium tabular-nums shadow-menu">
                {upload.status === "failed" ? (
                  <>
                    <Icon name="warning" className="text-red-base" />
                    <span aria-hidden>{upload.reason}</span>
                    <Button size="small" mode="tertiary" className="-mr-1.5" onClick={() => media && retry(media.id)}>
                      Try again
                    </Button>
                  </>
                ) : (
                  <span aria-hidden className="text-text-secondary">Uploading · {Math.round(upload.progress * 100)}%</span>
                )}
              </div>
            )}
            {!video && !upload && <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
              className={`absolute bottom-2 left-2 flex h-7 items-center gap-1.5 rounded-8 bg-bg-primary px-2 font-medium shadow-menu transition-opacity duration-150 hover:bg-bg-tertiary focus-visible:opacity-100 ${described && !selected && !open ? "opacity-0 group-hover:opacity-100" : ""}`}
            >
              {!described && <span className="size-1.5 rounded-full bg-amber-base" />}
              {described ? "Alt text" : "Add alt text"}
            </button>}
            <button
              type="button"
              aria-label={`Remove ${kind}`}
              data-tip={`Remove ${kind}`}
              onClick={deleteNode}
              className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-8 bg-bg-primary opacity-0 shadow-menu transition-opacity duration-150 group-hover:opacity-100 hover:bg-bg-tertiary focus-visible:opacity-100"
            >
              <Icon name="trash" />
            </button>
          </>
        )}
        {open && (
          <div className="absolute bottom-11 left-2 z-10 w-80 rounded-12 bg-bg-primary p-3 shadow-menu">
            <label htmlFor={`${id}-alt`} className="font-medium">
              Alt text
            </label>
            <textarea
              id={`${id}-alt`}
              autoFocus
              rows={3}
              value={alt}
              disabled={decorative}
              placeholder="What the image shows, for people who can’t see it"
              onChange={(event) => updateAttributes({ alt: event.target.value })}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                setOpen(false);
              }}
              className="mt-2 block w-full resize-none rounded-8 bg-control-bg px-2.5 py-2 shadow-ring outline-none placeholder:text-text-quaternary focus:shadow-[0_0_0_1px_var(--color-fill-tertiary)] disabled:opacity-50"
            />
            {suggestion && !alt && !decorative && (
              <div className="mt-2 flex items-start gap-2 rounded-8 bg-bg-secondary py-1.5 pr-1.5 pl-2.5">
                <p className="grow py-0.5">
                  <span className="text-text-secondary">Suggested: </span>
                  {suggestion}
                </p>
                <Button size="small" mode="tertiary" onClick={() => updateAttributes({ alt: suggestion })}>
                  Use
                </Button>
              </div>
            )}
            <div className="mt-2 flex items-center justify-between">
              <label className="flex items-center gap-2 text-text-secondary">
                <input
                  type="checkbox"
                  checked={decorative}
                  onChange={(event) => updateAttributes({ decorative: event.target.checked })}
                  className="accent-control-primary"
                />
                It’s only decoration
              </label>
              <Button mode="primary" size="small" onClick={() => setOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </div>
      <input
        aria-label="Caption"
        value={caption}
        placeholder="Add a caption"
        onChange={(event) => updateAttributes({ caption: event.target.value })}
        className={`mt-2 w-full bg-transparent text-center text-text-secondary outline-none placeholder:text-text-quaternary focus:opacity-100 ${caption || selected ? "" : "opacity-0 group-hover:opacity-100"}`}
      />
    </NodeViewWrapper>
  );
}

/** Follows the pointer exactly. The post only changes on release, so it's one undo. */
function ResizeHandle({
  side,
  width,
  shown,
  onDrag,
  onDone,
}: {
  side: "left" | "right";
  width: number;
  shown: boolean;
  onDrag: (width: number) => void;
  onDone: (width: number) => void;
}) {
  const from = useRef<{ x: number; width: number; column: number }>(undefined);
  const clamp = (value: number) => Math.round(Math.min(100, Math.max(narrowest, value)));

  function widthAt(event: PointerEvent) {
    if (!from.current) return width;
    // The image is centred, so each side moves by half of the change.
    const moved = (event.clientX - from.current.x) * (side === "right" ? 2 : -2);
    const next = from.current.width + (moved / from.current.column) * 100;
    return next > 98 ? 100 : clamp(next);
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={`Image width, ${side} edge`}
      aria-valuemin={narrowest}
      aria-valuemax={100}
      aria-valuenow={Math.round(width)}
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        const column = event.currentTarget.closest("figure")?.clientWidth ?? 720;
        from.current = { x: event.clientX, width, column };
        event.currentTarget.setPointerCapture(event.pointerId);
        onDrag(width);
      }}
      onPointerMove={(event) => from.current && onDrag(widthAt(event))}
      onPointerUp={(event) => {
        if (!from.current) return;
        const next = widthAt(event);
        from.current = undefined;
        onDone(next);
      }}
      onPointerCancel={() => {
        from.current = undefined;
        onDone(width);
      }}
      onKeyDown={(event) => {
        const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[event.key];
        if (!by) return;
        event.preventDefault();
        event.stopPropagation();
        onDone(clamp(width + by));
      }}
      className={`absolute top-1/2 flex h-12 w-5 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 ${side === "left" ? "left-0" : "right-0"} ${shown ? "" : "opacity-0"}`}
    >
      <span className="h-12 w-1.5 rounded-full bg-control-primary shadow-[0_0_0_1px_#00000066]" />
    </div>
  );
}

export const Image = Node.create({
  name: "image",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({
    src: { default: null },
    imageId: { default: null, parseHTML: (el) => el.getAttribute("data-image-id"), renderHTML: ({ imageId }) => (imageId ? { "data-image-id": imageId } : {}) },
    mediaId: { default: null, parseHTML: (el) => el.getAttribute("data-media-id"), renderHTML: ({ mediaId }) => (mediaId ? { "data-media-id": mediaId } : {}) },
    kind: { default: "image", parseHTML: (el) => el.getAttribute("data-kind") ?? "image", renderHTML: ({ kind }) => ({ "data-kind": kind }) },
    suggestion: { default: "", rendered: false },
    alt: { default: "", parseHTML: (el) => el.getAttribute("alt") ?? "" },
    decorative: { default: false, parseHTML: (el) => el.hasAttribute("data-decorative"), renderHTML: ({ decorative }) => (decorative ? { "data-decorative": "" } : {}) },
    width: { default: 100, parseHTML: (el) => Number(el.getAttribute("data-width")) || 100, renderHTML: ({ width }) => (width < 100 ? { "data-width": width } : {}) },
    caption: { default: "", parseHTML: (el) => el.getAttribute("data-caption") ?? "", renderHTML: ({ caption }) => (caption ? { "data-caption": caption } : {}) },
  }),
  parseHTML: () => [{ tag: "img[src]" }, { tag: "img[data-image-id]" }, { tag: "img[data-media-id]" }],
  renderHTML: ({ HTMLAttributes }) => ["img", mergeAttributes(HTMLAttributes)],
  addNodeView: () => ReactNodeViewRenderer(ImageBlock),
});
