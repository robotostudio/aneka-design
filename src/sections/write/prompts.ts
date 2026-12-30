import { Extension } from "@tiptap/react";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { promptAfter } from "./insight";

/** What to write under a question we added. It stays until there's an answer, wherever the cursor is. */
export const Prompts = Extension.create({
  name: "prompts",
  addProseMirrorPlugins: () => [
    new Plugin({
      props: {
        decorations({ doc }) {
          const found: Decoration[] = [];
          let above: string | undefined;
          doc.forEach((node, pos) => {
            const prompt = promptAfter(above);
            if (prompt && node.type.name === "paragraph" && !node.content.size)
              found.push(Decoration.node(pos, pos + node.nodeSize, { class: "has-prompt", "data-prompt": prompt }));
            above = node.type.name === "heading" ? node.textContent : undefined;
          });
          return DecorationSet.create(doc, found);
        },
      },
    }),
  ],
});
