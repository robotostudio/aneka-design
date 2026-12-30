"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { useRef } from "react";
import type { IconName } from "@/components/icon";
import { Divider, Menu, Tool } from "./menu";

function useFormatting(editor: Editor) {
  return useEditorState({
    editor,
    selector: ({ editor }) => ({
      h2: editor.isActive("heading", { level: 2 }),
      h3: editor.isActive("heading", { level: 3 }),
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      strike: editor.isActive("strike"),
      code: editor.isActive("code"),
      link: editor.isActive("link"),
      bullets: editor.isActive("bulletList"),
      numbers: editor.isActive("orderedList"),
      quote: editor.isActive("blockquote"),
      codeBlock: editor.isActive("codeBlock"),
      table: editor.isActive("table"),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });
}
type Formatting = ReturnType<typeof useFormatting>;

function StyleMenu({ editor, on }: { editor: Editor; on: Formatting }) {
  const icon: IconName = on.h2 ? "heading-2" : on.h3 ? "heading-3" : "text";
  const heading = (level: 2 | 3) => () => editor.chain().focus().setHeading({ level }).run();
  return (
    <Menu
      label={on.h2 ? "Heading" : on.h3 ? "Subheading" : "Regular text"}
      icon={icon}
      items={[
        { label: "Heading", icon: "heading-2", active: on.h2, run: heading(2) },
        { label: "Subheading", icon: "heading-3", active: on.h3, run: heading(3) },
        {
          label: "Regular text",
          icon: "text",
          active: !on.h2 && !on.h3,
          run: () => editor.chain().focus().setParagraph().run(),
        },
      ]}
    />
  );
}

function Marks({ editor, on, onLink }: { editor: Editor; on: Formatting; onLink: () => void }) {
  const run = () => editor.chain().focus();
  return (
    <>
      <Tool label="Bold" keys="⌘B" icon="bold" active={on.bold} onClick={() => run().toggleBold().run()} />
      <Tool label="Italic" keys="⌘I" icon="italic" active={on.italic} onClick={() => run().toggleItalic().run()} />
      <Tool label="Strikethrough" keys="⌘⇧S" icon="strikethrough" active={on.strike} onClick={() => run().toggleStrike().run()} />
      <Tool label="Link" keys="⌘K" icon="link" active={on.link} onClick={onLink} />
    </>
  );
}

function Lists({ editor, on }: { editor: Editor; on: Formatting }) {
  const run = () => editor.chain().focus();
  return (
    <>
      <Tool label="Bullet list" keys="⌘⇧8" icon="bullet-list" active={on.bullets} onClick={() => run().toggleBulletList().run()} />
      <Tool label="Numbered list" keys="⌘⇧7" icon="numbered-list" active={on.numbers} onClick={() => run().toggleOrderedList().run()} />
      <Tool label="Quote" keys="⌘⇧B" icon="blockquote" active={on.quote} onClick={() => run().toggleBlockquote().run()} />
    </>
  );
}

export function Toolbar({
  editor,
  onStep,
  onLink,
  onMedia,
}: {
  editor: Editor;
  onStep: (direction: "undo" | "redo") => void;
  onLink: () => void;
  onMedia: () => void;
}) {
  const on = useFormatting(editor);
  const run = () => editor.chain().focus();
  return (
    <div role="toolbar" aria-label="Formatting" className="flex items-center gap-1">
      <Tool label="Undo" keys="⌘Z" icon="undo" disabled={!on.canUndo} onClick={() => onStep("undo")} />
      <Tool label="Redo" keys="⌘⇧Z" icon="redo" disabled={!on.canRedo} onClick={() => onStep("redo")} />
      <Divider />
      <StyleMenu editor={editor} on={on} />
      <Divider />
      <Marks editor={editor} on={on} onLink={onLink} />
      <Divider />
      <Lists editor={editor} on={on} />
      <Divider />
      <Tool
        label="Insert table"
        icon="table"
        disabled={on.table}
        onClick={() => run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
      />
      <Tool label="Code block" keys="⌘⌥C" icon="code-block" active={on.codeBlock} onClick={() => run().toggleCodeBlock().run()} />
      <Tool label="Insert media" icon="image" onClick={onMedia} />
    </div>
  );
}

const bar = "flex items-center gap-0.5 rounded-12 bg-bg-primary p-1 shadow-menu";

export function SelectionMenu({
  editor,
  hidden,
  onLink,
  onAsk,
}: {
  editor: Editor;
  hidden: boolean;
  onLink: () => void;
  /** Left out where there is no AI bar. */
  onAsk?: () => void;
}) {
  const on = useFormatting(editor);
  return (
    <BubbleMenu
      editor={editor}
      pluginKey="textMenu"
      updateDelay={120}
      options={{ placement: "bottom", offset: 8 }}
      shouldShow={({ editor, state }) =>
        !state.selection.empty &&
        editor.isEditable &&
        // A [blank] the AI left is there to be typed over.
        !/^\[[^\]]+\]$/.test(state.doc.textBetween(state.selection.from, state.selection.to)) &&
        !editor.isActive("codeBlock") &&
        !editor.isActive("image") &&
        !("$anchorCell" in state.selection)
      }
      className="z-20"
    >
      {!hidden && (
        <div role="toolbar" aria-label="Selected text" className={bar}>
          <StyleMenu editor={editor} on={on} />
          <Divider />
          <Marks editor={editor} on={on} onLink={onLink} />
          <Tool label="Code" keys="⌘E" icon="code-block" active={on.code} onClick={() => editor.chain().focus().toggleCode().run()} />
          <Divider />
          <Lists editor={editor} on={on} />
          {onAsk && (
            <>
              <Divider />
              <Tool label="Ask AI Marketer about this" icon="assistant" onClick={onAsk}>
                AI Marketer
              </Tool>
            </>
          )}
        </div>
      )}
    </BubbleMenu>
  );
}

function currentTable(editor: Editor) {
  const { node } = editor.view.domAtPos(editor.state.selection.from);
  return (node instanceof Element ? node : node.parentElement)?.closest("table");
}

export function TableMenu({ editor }: { editor: Editor }) {
  // Kept so the menu can fade from where it was after the table goes.
  const table = useRef<Element | null>(null);
  const run = () => editor.chain().focus();
  return (
    <BubbleMenu
      editor={editor}
      pluginKey="tableMenu"
      updateDelay={0}
      options={{ placement: "top-start", offset: 8 }}
      getReferencedVirtualElement={() => {
        table.current = currentTable(editor) ?? table.current;
        const rect = table.current?.getBoundingClientRect() ?? new DOMRect();
        return { getBoundingClientRect: () => rect };
      }}
      shouldShow={({ editor, state }) =>
        editor.isActive("table") && (state.selection.empty || "$anchorCell" in state.selection)
      }
      className="z-10"
    >
      <div role="toolbar" aria-label="Table" className={bar}>
        <Tool label="Add a row below" icon="plus" onClick={() => run().addRowAfter().run()}>
          Row
        </Tool>
        <Tool label="Add a column after" icon="plus" onClick={() => run().addColumnAfter().run()}>
          Column
        </Tool>
        <Divider />
        <Tool label="Delete this row" onClick={() => run().deleteRow().run()}>
          Delete row
        </Tool>
        <Tool label="Delete this column" onClick={() => run().deleteColumn().run()}>
          Delete column
        </Tool>
        <Tool label="Delete table" icon="trash" onClick={() => run().deleteTable().run()} />
      </div>
    </BubbleMenu>
  );
}
