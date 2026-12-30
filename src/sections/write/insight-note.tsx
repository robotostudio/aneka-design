"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { findInsight } from "./insight";
import { usePopover } from "./menu";
import type { Notice } from "./save-status";
import { topWithin } from "./place";
import { StatusGlyph } from "./status-glyph";
import s from "./write.module.css";

const looked = 20;
/** How much margin the chip needs, and how much the note needs to open to the right. */
const chipRoom = 132;
const noteRoom = 264;

/**
 * A question people ask AI that this post doesn't answer. It starts as a small labelled chip beside
 * the section it belongs to. Clicking it explains why it matters. It leaves once the post answers it.
 */
export function InsightNote({
  editor,
  say,
  onDraft,
}: {
  editor: Editor;
  say: (notice: Omit<Notice, "id">) => void;
  /** Hands it to the AI bar, where there is one. */
  onDraft?: () => void;
}) {
  const insight = useEditorState({ editor, selector: ({ editor }) => findInsight(editor.state.doc) });
  const frame = useRef<HTMLDivElement>(null);
  const { open, setOpen, root } = usePopover();
  const [hidden, setHidden] = useState<string>();
  const [place, setPlace] = useState<{ top: number; room: number }>();
  // Set once there was a gap, so a post that never had one isn't congratulated.
  const [hadGap, setHadGap] = useState(false);
  const [finished, setFinished] = useState(false);
  const state = insight?.state;

  if (state && state !== "covered" && (!hadGap || finished)) {
    setHadGap(true);
    setFinished(false);
  }

  useEffect(() => {
    if (state !== "covered" || !hadGap) return;
    const timer = setTimeout(() => setFinished(true), 2800);
    return () => clearTimeout(timer);
  }, [state, hadGap]);

  const beside = insight?.beside;
  useLayoutEffect(() => {
    if (beside === undefined) return;
    const measure = () => {
      const column = frame.current?.getBoundingClientRect();
      const panel = frame.current?.closest("main")?.getBoundingClientRect();
      const heading = editor.view.nodeDOM(beside);
      if (!column || !panel || !(heading instanceof HTMLElement)) return;
      setPlace({
        top: topWithin(heading, frame.current) + heading.offsetHeight / 2,
        room: panel.right - column.right - 24,
      });
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(editor.view.dom);
    const panel = frame.current?.closest("main");
    if (panel) resize.observe(panel);
    return () => resize.disconnect();
  }, [editor, beside]);

  // While it's being answered, the prompt under the new heading is enough.
  const showing =
    insight && place && insight.id !== hidden && (state === "gap" || (state === "covered" && hadGap && !finished));
  if (!showing) return <div ref={frame} className="pointer-events-none absolute inset-0" />;

  function add() {
    if (!insight) return;
    setOpen(false);
    editor.view.focus();
    editor
      .chain()
      .insertContentAt(insight.at, [
        { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: insight.question }] },
        { type: "paragraph" },
      ])
      .setTextSelection(insight.at + insight.question.length + 3)
      .scrollIntoView()
      .run();
  }

  function dismiss() {
    if (!insight) return;
    setOpen(false);
    setHidden(insight.id);
    say({ title: "Hidden for this post.", undo: () => setHidden(undefined) });
  }

  return (
    <div ref={frame} className="pointer-events-none absolute inset-0">
      <div
        ref={root}
        data-float
        style={{ top: place.top }}
        className={`pointer-events-auto absolute w-max -translate-y-1/2 ${place.room >= chipRoom ? "left-full ml-3" : "right-0"}`}
      >
        {state === "covered" ? (
          <p role="status" className={`flex h-6 items-center gap-1.5 px-2 text-text-secondary ${s.leave}`}>
            <StatusGlyph state="done" />
            Answered
          </p>
        ) : (
          <GapChip open={open} onClick={() => setOpen(!open)} />
        )}
        {open && state === "gap" && (
          <div
            role="dialog"
            aria-label="A question this post doesn't answer"
            className={`absolute top-8 z-20 w-66 rounded-12 bg-bg-primary p-4 shadow-menu ${place.room >= noteRoom ? "left-0" : "right-0"}`}
          >
            <p className="text-[12px] leading-4 text-text-secondary">People ask AI</p>
            <p className="mt-1 text-[14px] leading-5 font-medium text-balance">“{insight.question}”</p>
            <div aria-hidden className="mt-3 flex h-3 gap-0.5">
              {Array.from({ length: looked }, (_, index) => (
                <span
                  key={index}
                  style={{ animationDelay: `${index * 16}ms` }}
                  className={`grow rounded-[1px] ${s.count} ${index < insight.answers ? "bg-blue-base" : "bg-bg-quaternary"}`}
                />
              ))}
            </div>
            <p className="mt-2 text-pretty text-text-secondary">
              <span className="text-text-primary tabular-nums">
                {insight.answers} of {looked} AI answers
              </span>{" "}
              about {insight.subject} cover this. None cite you, because this post doesn&apos;t.
            </p>
            <div className="mt-4 flex justify-end gap-1.5">
              <Button mode="ghost" onClick={dismiss}>
                Not relevant
              </Button>
              <Button mode={onDraft ? "secondary" : "primary"} onClick={add}>
                {onDraft ? "Write it" : "Answer it here"}
              </Button>
              {onDraft && (
                <Button
                  mode="primary"
                  onClick={() => {
                    setOpen(false);
                    onDraft();
                  }}
                >
                  Draft it
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Waits until it's properly in view, then makes its entrance once: the bolt draws and fills,
 * the chip opens to its name, and the light passes through. After that it stays still.
 */
function GapChip({ open, onClick }: { open: boolean; onClick: () => void }) {
  const chip = useRef<HTMLButtonElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!chip.current) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        watch.disconnect();
      },
      // Past the very edge, where nobody is looking yet.
      { rootMargin: "-100px 0px -96px" },
    );
    watch.observe(chip.current);
    return () => watch.disconnect();
  }, []);

  return (
    <button
      ref={chip}
      type="button"
      aria-label="Content gap"
      aria-haspopup="dialog"
      aria-expanded={open}
      data-seen={seen}
      onClick={onClick}
      className={`relative isolate flex h-6 items-center rounded-full px-[5px] text-[12px] leading-4 font-medium whitespace-nowrap ${s.gapChip}`}
    >
      <Icon name="answer-engine-insights" size={14} />
      <span className={s.gapName}>
        <span>
          <span className={s.gapText}>Content gap</span>
        </span>
      </span>
    </button>
  );
}
