"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import s from "./write.module.css";

/** Quiet lines at the side that open into the post's headings. */
export function Outline({ editor }: { editor: Editor }) {
  const headings = useEditorState({
    editor,
    selector: ({ editor }) => {
      const found: { pos: number; level: number; text: string }[] = [];
      editor.state.doc.forEach((node, pos) => {
        if (node.type.name === "heading" && node.textContent.trim())
          found.push({ pos, level: node.attrs.level, text: node.textContent });
      });
      return found;
    },
  });
  if (headings.length < 2) return null;
  return (
    <nav aria-label="Outline" className={`absolute top-1/2 left-6 z-10 -translate-y-1/2 ${s.outline}`}>
      <div aria-hidden className={`flex flex-col gap-1.5 p-2 ${s.lines}`}>
        {headings.map(({ pos, level }) => (
          <span key={pos} className={`h-0.5 rounded-full bg-fill-tertiary ${level === 2 ? "w-5" : "ml-1.5 w-3.5"}`} />
        ))}
      </div>
      <div className={`absolute top-1/2 left-0 w-58 rounded-12 bg-bg-primary p-1.5 shadow-menu ${s.panel}`}>
        {headings.map(({ pos, level, text }) => (
          <button
            key={pos}
            type="button"
            onClick={() => {
              editor.commands.focus(pos + 1, { scrollIntoView: false });
              (editor.view.nodeDOM(pos) as HTMLElement | null)?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
            }}
            className={`block h-8 w-full truncate rounded-8 pr-2 text-left hover:bg-bg-tertiary focus-visible:bg-bg-tertiary ${level === 2 ? "pl-2 font-medium" : "pl-5 text-text-secondary"}`}
          >
            {text}
          </button>
        ))}
      </div>
    </nav>
  );
}
