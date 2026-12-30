"use client";

import { Extension, ReactRenderer, type Editor, type Range } from "@tiptap/react";
import { PluginKey } from "@tiptap/pm/state";
import { Suggestion, type SuggestionProps } from "@tiptap/suggestion";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Icon, type IconName } from "@/components/icon";

type Command = {
  label: string;
  words: string;
  icon: IconName;
  hint?: string;
  run: (editor: Editor, range: Range) => void;
};

const commands: Command[] = [
  { label: "Heading", words: "title h2 section", icon: "heading-2", hint: "##", run: (e, r) => e.chain().focus().deleteRange(r).setHeading({ level: 2 }).run() },
  { label: "Subheading", words: "title h3", icon: "heading-3", hint: "###", run: (e, r) => e.chain().focus().deleteRange(r).setHeading({ level: 3 }).run() },
  { label: "Regular text", words: "paragraph plain body", icon: "text", run: (e, r) => e.chain().focus().deleteRange(r).setParagraph().run() },
  { label: "Image", words: "picture photo media upload", icon: "image", run: (e, r) => { e.chain().focus().deleteRange(r).run(); e.storage.slash.onMedia("image"); } },
  { label: "Video", words: "film clip media upload mp4", icon: "video", run: (e, r) => { e.chain().focus().deleteRange(r).run(); e.storage.slash.onMedia("video"); } },
  { label: "Bullet list", words: "unordered points ul", icon: "bullet-list", hint: "-", run: (e, r) => e.chain().focus().deleteRange(r).toggleBulletList().run() },
  { label: "Numbered list", words: "ordered steps ol", icon: "numbered-list", hint: "1.", run: (e, r) => e.chain().focus().deleteRange(r).toggleOrderedList().run() },
  { label: "Quote", words: "blockquote citation", icon: "blockquote", hint: ">", run: (e, r) => e.chain().focus().deleteRange(r).toggleBlockquote().run() },
  { label: "Table", words: "grid rows columns", icon: "table", run: (e, r) => e.chain().focus().deleteRange(r).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { label: "Code block", words: "snippet pre", icon: "code-block", hint: "```", run: (e, r) => e.chain().focus().deleteRange(r).toggleCodeBlock().run() },
];

type Handle = { onKeyDown: (event: KeyboardEvent) => boolean };

function List({ items, command, ref }: SuggestionProps<Command, Command> & { ref?: Ref<Handle> }) {
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(items);
  const row = useRef<HTMLButtonElement>(null);
  // Back to the best match whenever the results change.
  if (shown !== items) {
    setShown(items);
    setAt(0);
  }
  useEffect(() => {
    row.current?.scrollIntoView({ block: "nearest" });
  }, [at]);

  useImperativeHandle(ref, () => ({
    onKeyDown(event) {
      if (!items.length) return false;
      if (event.key === "ArrowDown") setAt((at + 1) % items.length);
      else if (event.key === "ArrowUp") setAt((at - 1 + items.length) % items.length);
      else if (event.key === "Enter" || event.key === "Tab") command(items[at]);
      else return false;
      return true;
    },
  }));

  if (!items.length) return null;
  return (
    <div
      role="listbox"
      aria-label="Add to the post"
      className="max-h-80 w-60 overflow-y-auto rounded-12 bg-bg-primary p-1 text-[13px] leading-4.5 text-text-primary shadow-menu"
    >
      {items.map((item, index) => (
        <button
          key={item.label}
          ref={index === at ? row : undefined}
          type="button"
          role="option"
          aria-selected={index === at}
          onMouseMove={() => setAt(index)}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => command(item)}
          className="flex h-8.5 w-full items-center gap-2 rounded-8 px-2 text-left font-medium aria-selected:bg-bg-tertiary"
        >
          <Icon name={item.icon} />
          <span className="grow">{item.label}</span>
          {item.hint && <span className="text-text-tertiary">{item.hint}</span>}
        </button>
      ))}
    </div>
  );
}

declare module "@tiptap/core" {
  interface Storage {
    slash: { onMedia: (kind: "image" | "video") => void };
  }
}

export const SlashMenu = Extension.create<object, { onMedia: (kind: "image" | "video") => void }>({
  name: "slash",
  addStorage: () => ({ onMedia: () => {} }),
  addProseMirrorPlugins() {
    return [
      Suggestion<Command, Command>({
        editor: this.editor,
        pluginKey: new PluginKey("slash"),
        char: "/",
        offset: { mainAxis: 8 },
        allow: ({ editor }) => !editor.isActive("codeBlock") && !editor.isActive("code"),
        command: ({ editor, range, props }) => props.run(editor, range),
        items: ({ query, editor }) => {
          const find = query.toLowerCase();
          return commands.filter(
            ({ label, words }) =>
              (label !== "Table" || !editor.isActive("table")) &&
              `${label} ${words}`.toLowerCase().split(" ").some((word) => word.startsWith(find)),
          );
        },
        render: () => {
          let list: ReactRenderer<Handle, SuggestionProps<Command, Command>> | undefined;
          let unmount: (() => void) | undefined;
          return {
            onStart(props) {
              list = new ReactRenderer(List, { props, editor: props.editor });
              (list.element as HTMLElement).style.zIndex = "30";
              unmount = props.mount(list.element as HTMLElement);
            },
            onUpdate: (props) => list?.updateProps(props),
            onKeyDown: ({ event }) => list?.ref?.onKeyDown(event) ?? false,
            onExit() {
              unmount?.();
              list?.destroy();
            },
          };
        },
      }),
    ];
  },
});
