"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { topWithin } from "../place";
import { choose, editsIn } from "./suggestions";
import s from "./ai.module.css";

/** Keep or discard, beside each suggestion. */
export function Review({ editor }: { editor: Editor }) {
  const ids = useEditorState({ editor, selector: ({ editor }) => editsIn(editor.state).map((edit) => edit.id) });
  const frame = useRef<HTMLDivElement>(null);
  const [places, setPlaces] = useState<Record<string, { top: number; room: number }>>({});
  const list = ids.join();

  useLayoutEffect(() => {
    const measure = () => {
      const column = frame.current?.getBoundingClientRect();
      const panel = frame.current?.closest("main")?.getBoundingClientRect();
      if (!column || !panel) return;
      setPlaces(
        Object.fromEntries(
          list.split(",").flatMap((id) => {
            const box = id && editor.view.dom.querySelector<HTMLElement>(`[data-edit="${id}"]`);
            return box ? [[id, { top: topWithin(box, frame.current), room: panel.right - column.right }]] : [];
          }),
        ),
      );
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(editor.view.dom);
    return () => resize.disconnect();
  }, [editor, list]);

  return (
    <div ref={frame} className="pointer-events-none absolute inset-0">
      {ids.map((id) => {
        const place = places[id];
        if (!place) return null;
        return (
          <div
            key={id}
            data-float
            role="group"
            aria-label="Suggestion"
            style={{ top: place.top }}
            className={`pointer-events-auto absolute flex gap-0.5 rounded-8 bg-bg-secondary p-0.5 ${place.room >= 80 ? "left-full ml-3" : "right-0 -translate-y-full"} ${s.arrive}`}
          >
            <button type="button" aria-label="Keep" data-tip="Keep" onMouseDown={(event) => event.preventDefault()} onClick={() => choose(editor, [id], "keep")} className={button}>
              <Icon name="check" size={14} />
            </button>
            <button type="button" aria-label="Discard" data-tip="Discard" onMouseDown={(event) => event.preventDefault()} onClick={() => choose(editor, [id], "discard")} className={button}>
              <Icon name="close" size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
const button = "flex size-6 items-center justify-center rounded-6 text-text-secondary hover:bg-bg-quaternary hover:text-text-primary";
