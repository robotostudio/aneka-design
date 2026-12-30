"use client";

import type { Editor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { safeLink } from "./url";

export type Linking = { href: string; left: number; top: number };

/** Selects the whole link when the cursor is inside one, then says where to open. */
export function startLink(editor: Editor): Linking {
  if (editor.isActive("link")) editor.commands.extendMarkRange("link");
  const { from, to } = editor.state.selection;
  const { left } = editor.view.coordsAtPos(from);
  const { bottom } = editor.view.coordsAtPos(to);
  return {
    href: editor.getAttributes("link").href ?? "",
    left: Math.min(left, innerWidth - 380),
    top: Math.min(bottom + 8, innerHeight - 100),
  };
}

export function LinkPopover({
  editor,
  linking,
  onClose,
}: {
  editor: Editor;
  linking: Linking;
  onClose: () => void;
}) {
  const [href, setHref] = useState(linking.href);
  const [wrong, setWrong] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!form.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [onClose]);

  function apply() {
    const link = safeLink(href);
    if (!link) return setWrong(true);
    const chain = editor.chain().focus();
    if (editor.state.selection.empty)
      chain.insertContent({ type: "text", text: href.trim(), marks: [{ type: "link", attrs: { href: link } }] });
    else chain.setLink({ href: link });
    chain.run();
    onClose();
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onClose();
        editor.commands.focus();
      }}
      style={{ left: linking.left, top: linking.top }}
      className="fixed z-30 w-90 rounded-12 bg-bg-primary p-1.5 shadow-menu"
    >
      <div className="flex items-center gap-1">
        <input
          autoFocus
          aria-label="Link address"
          autoComplete="off"
          data-1p-ignore
          aria-invalid={wrong}
          aria-describedby="link-problem"
          value={href}
          placeholder="Paste or type a link"
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            setHref(event.target.value);
            setWrong(false);
          }}
          className="h-7 min-w-0 grow bg-transparent px-2 outline-none placeholder:text-text-quaternary"
        />
        {linking.href && (
          <>
            <a
              href={linking.href}
              target="_blank"
              rel="noreferrer"
              aria-label="Open link"
              data-tip="Open link"
              className="flex size-7 items-center justify-center rounded-8 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
            >
              <Icon name="external-link" />
            </a>
            <button
              type="button"
              aria-label="Remove link"
              data-tip="Remove link"
              onClick={() => {
                editor.chain().focus().unsetLink().run();
                onClose();
              }}
              className="flex size-7 items-center justify-center rounded-8 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
            >
              <Icon name="trash" />
            </button>
          </>
        )}
        <Button type="submit" mode="primary" disabled={!href.trim()}>
          {linking.href ? "Save" : "Add link"}
        </Button>
      </div>
      <p id="link-problem" role="status" className={wrong ? "px-2 pt-1 pb-1 text-red-base" : "sr-only"}>
        {wrong && "Use a web address, an email or a phone number."}
      </p>
    </form>
  );
}
