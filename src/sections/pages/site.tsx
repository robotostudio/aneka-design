"use client";

import { createContext, use, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Icon, type IconName } from "@/components/icon";
import { useMediaItem } from "@/sections/media/store";
import { read, type Block, type Data, type Link, type Picture } from "./blocks";
import { changeList, edit } from "./store";
import s from "./site.module.css";
import b from "./builder.module.css";

/**
 * The website itself. The same components draw the page you edit, the block you're trying out and the view from far
 * away, so what you see is always the real thing.
 */
type Here = { block: Block; /** It's selected, so its words can be typed in. */ live: boolean; onPicture?: () => void };
const Here = createContext<Here | null>(null);
const useHere = () => use(Here)!;

/** Browsers put line breaks in as elements, which then go missing from the text. So they go in as plain characters. */
function putIn(element: HTMLElement, text: string) {
  const selection = getSelection();
  if (!selection?.rangeCount || !element.contains(selection.anchorNode)) return;
  const range = selection.getRangeAt(0);
  range.deleteContents();
  const node = new Text(text);
  range.insertNode(node);
  selection.collapse(node, text.length);
  // A line break at the very end doesn't show until something follows it.
  const after = new Range();
  after.setStart(node, text.length);
  after.setEnd(element, element.childNodes.length);
  if (text.endsWith("\n") && !after.toString()) node.after("\n");
  element.dispatchEvent(new InputEvent("input", { bubbles: true }));
}

/** Words you can click and change. It never re-renders its own text while you type. */
function Words({ at, as: Tag = "p", className = "", name, lines }: { at: string; as?: "p" | "h1" | "h2" | "h3" | "span"; className?: string; name: string; /** Enter starts a new line. */ lines?: boolean }) {
  const { block, live } = useHere();
  const value = String(read(block.data, at) ?? "");
  const element = useRef<HTMLElement>(null);
  const [first] = useState(value);
  useLayoutEffect(() => {
    const now = element.current;
    if (!now || now.textContent === value) return;
    now.textContent = value;
    // Undo changes the words under the cursor. Leave it at the end, not the start.
    if (document.activeElement === now) {
      getSelection()?.selectAllChildren(now);
      getSelection()?.collapseToEnd();
    }
  }, [value]);
  return (
    <Tag
      ref={element as never}
      data-words={at}
      data-lines={lines || undefined}
      data-empty={name}
      contentEditable={live ? "plaintext-only" : undefined}
      suppressContentEditableWarning
      role={live ? "textbox" : undefined}
      aria-label={live ? name : undefined}
      onPaste={(event) => {
        event.preventDefault();
        const text = event.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n").trim();
        putIn(event.currentTarget, lines ? text : text.replace(/\s*\n\s*/g, " "));
      }}
      onKeyDown={(event) => {
        if (!lines || event.key !== "Enter" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        putIn(event.currentTarget, "\n");
      }}
      // Text dragged in from elsewhere would bring its own elements.
      onDrop={(event) => event.preventDefault()}
      onInput={(event) => {
        const next = event.currentTarget.textContent ?? "";
        // A cleared field keeps a stray line break, which hides the placeholder.
        if (!next.trim()) event.currentTarget.textContent = "";
        edit(block.id, at, next.trim() ? next : "");
      }}
      className={`${b.words} ${className}`}
    >
      {first}
    </Tag>
  );
}

/** A button on the site. Clicking it edits it, and where it goes sits right under it while you do. */
function Press({ at, quiet }: { at: string; quiet?: boolean }) {
  const { block, live } = useHere();
  const link = read(block.data, at) as Link;
  return (
    <span className={b.press}>
      <span data-press className={`${s.press} ${quiet ? s.quiet : ""}`}>
        <Words at={`${at}.label`} as="span" name="Button" />
      </span>
      {live && (
        <span data-control className={b.goes}>
          <Icon name="link" size={14} />
          <input
            aria-label="Where the button goes"
            value={link.href}
            spellCheck={false}
            placeholder="/page or a full address"
            onChange={(event) => edit(block.id, `${at}.href`, event.target.value)}
          />
        </span>
      )}
    </span>
  );
}

function Photo({ at = "picture", className = "" }: { at?: string; className?: string }) {
  const { block, live, onPicture } = useHere();
  const picture = read(block.data, at) as Picture;
  // A file from this computer gets a new address after a refresh, so ask the library.
  const file = useMediaItem(picture.id ?? null);
  return (
    <div data-picture={at} className={`${b.photo} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={file?.src ?? picture.src} alt={picture.alt} draggable={false} />
      {live && (
        <button type="button" data-control onClick={onPicture} className={b.swap}>
          <Icon name="image" />
          Change picture
        </button>
      )}
    </div>
  );
}

/** One of several, such as a plan or a question. Its tools show on the one you're in. */
function Item({ index, down, className = "", children, label }: { index: number; /** They're stacked, not side by side. */ down?: boolean; className?: string; children: ReactNode; label: string }) {
  const { block, live } = useHere();
  const count = (block.data.items as Data[]).length;
  const element = useRef<HTMLDivElement>(null);
  /** The two trade places where you can see them, and the tools go along with the one you moved. */
  const swap = (to: number, name: string) => {
    const all = [...element.current!.parentElement!.querySelectorAll<HTMLElement>(":scope > [data-item]")];
    const [mine, other] = [all[index].getBoundingClientRect(), all[to].getBoundingClientRect()];
    const size = mine.width / all[index].offsetWidth;
    flushSync(() =>
      changeList(
        block.id,
        "items",
        (items) => items.map((item, at) => (at === index ? items[to] : at === to ? items[index] : item)),
        (now) => (now === index ? to : now === to ? index : now),
      ),
    );
    const tool = all[to].querySelector<HTMLButtonElement>(`button[aria-label^="${name}"]`);
    // Its words first: the tools are hidden until something in the item has the focus, and hidden buttons can't take it.
    all[to].querySelector<HTMLElement>("[data-words]")?.focus({ preventScroll: true });
    if (!tool?.disabled) tool?.focus({ preventScroll: true });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const [at, from] of [[to, mine], [index, other]] as const) {
      const now = all[at].getBoundingClientRect();
      const by = `translate(${(from.left - now.left) / size}px, ${(from.top - now.top) / size}px)`;
      all[at].animate([{ transform: by, zIndex: at === to ? 2 : 1 }, { transform: "none", zIndex: at === to ? 2 : 1 }], { duration: 240, easing: "cubic-bezier(.2, 0, 0, 1)" });
    }
  };
  const tool = (icon: IconName, name: string, run: () => void, off = false) => (
    <button type="button" aria-label={`${name} ${label}`} data-tip={name} disabled={off} onClick={run}>
      <Icon name={icon} size={14} />
    </button>
  );
  return (
    <div ref={element} data-item={index} className={`${b.item} ${className}`}>
      {children}
      {live && (
        <span data-control data-down={down || undefined} className={b.itemTools}>
          {tool(down ? "arrow-up" : "chevron-left", down ? "Move up" : "Move left", () => swap(index - 1, down ? "Move up" : "Move left"), index === 0)}
          {tool(down ? "arrow-down" : "chevron-right", down ? "Move down" : "Move right", () => swap(index + 1, down ? "Move down" : "Move right"), index === count - 1)}
          {tool("plus", "Add another", () =>
            changeList(block.id, "items", (items) => [...items.slice(0, index + 1), { ...items[index] }, ...items.slice(index + 1)], (now) => (now > index ? now + 1 : now)),
          )}
          {tool("trash", "Remove", () => changeList(block.id, "items", (items) => items.filter((_, at) => at !== index), (now) => (now > index ? now - 1 : now)), count === 1)}
        </span>
      )}
    </div>
  );
}

const itemsOf = (block: Block) => block.data.items as Data[];

function Hero() {
  const { block } = useHere();
  return (
    <div className={`${s.wrap} ${s.hero}`} data-layout={block.layout}>
      <div className={s.heroWords}>
        <Words at="heading" as="h1" name="Heading" className={s.h1} />
        <Words at="text" name="Text" className={s.lead} lines />
        <div className={s.presses}>
          <Press at="primary" />
          <Press at="secondary" quiet />
        </div>
      </div>
      {block.layout !== "words" && <Photo className={s.heroPhoto} />}
    </div>
  );
}

function Logos() {
  const { block } = useHere();
  return (
    <div className={`${s.wrap} ${s.logos}`} data-layout={block.layout}>
      <Words at="heading" name="Heading" className={s.small} />
      <div className={s.names}>
        {itemsOf(block).map((_, index) => (
          <Item key={index} index={index} label="customer" className={s.name}>
            <Words at={`items.${index}.name`} as="span" name="Name" />
          </Item>
        ))}
      </div>
    </div>
  );
}

function Plans() {
  const { block } = useHere();
  return (
    <div className={`${s.wrap} ${s.plans}`} data-layout={block.layout}>
      <Words at="heading" as="h2" name="Heading" className={s.h2} />
      <div className={s.cards}>
        {itemsOf(block).map((_, index) => (
          <Item key={index} index={index} label="plan" down={block.layout === "rows"} className={`${s.card} ${block.data.featured === index ? s.featured : ""}`}>
            <Words at={`items.${index}.name`} as="h3" name="Plan" className={s.planName} />
            <div className={s.cost}>
              <Words at={`items.${index}.price`} as="span" name="Price" className={s.price} />
              <Words at={`items.${index}.per`} as="span" name="per month" className={s.per} />
            </div>
            <div className={s.offer}>
              <Words at={`items.${index}.text`} name="Text" lines />
              <ul>
                {((itemsOf(block)[index].points as Data[] | undefined) ?? []).map((_, line) => (
                  <li key={line}>
                    <Words at={`items.${index}.points.${line}.text`} as="span" name="What’s included" />
                  </li>
                ))}
              </ul>
            </div>
            <Press at={`items.${index}.action`} quiet={block.data.featured !== index} />
          </Item>
        ))}
      </div>
    </div>
  );
}

function Features() {
  const { block } = useHere();
  return (
    <div className={`${s.wrap} ${s.features}`} data-layout={block.layout}>
      <Words at="heading" as="h2" name="Heading" className={s.h2} />
      <div className={s.points}>
        {itemsOf(block).map((_, index) => (
          <Item key={index} index={index} label="point" down={block.layout === "list"} className={s.point}>
            <Words at={`items.${index}.title`} as="h3" name="Title" className={s.h3} />
            <Words at={`items.${index}.text`} name="Text" lines />
          </Item>
        ))}
      </div>
    </div>
  );
}

function Story() {
  const { block } = useHere();
  return (
    <div className={`${s.wrap} ${s.story}`} data-layout={block.layout}>
      <Photo className={s.storyPhoto} />
      <div className={s.storyWords}>
        <Words at="heading" as="h2" name="Heading" className={s.h2} />
        <Words at="text" name="Text" className={s.lead} lines />
        <Press at="action" quiet />
      </div>
    </div>
  );
}

function Quote() {
  const { block } = useHere();
  return (
    <div className={`${s.wrap} ${s.quote}`} data-layout={block.layout}>
      {block.layout === "photo" && <Photo className={s.face} />}
      <div className={s.said}>
        <Words at="quote" name="Quote" className={s.words} lines />
        <div>
          <Words at="name" name="Name" className={s.who} />
          <Words at="role" name="Role" className={s.role} />
        </div>
      </div>
    </div>
  );
}

function Compare() {
  const { block } = useHere();
  return (
    <div className={`${s.wrap} ${s.compare}`}>
      <Words at="heading" as="h2" name="Heading" className={s.h2} />
      <div>
        <div className={`${s.line} ${s.top}`}>
          <span />
          <Words at="first" as="span" name="Plan" />
          <Words at="second" as="span" name="Plan" />
          <Words at="third" as="span" name="Plan" />
        </div>
        {itemsOf(block).map((_, index) => (
          <Item key={index} index={index} label="row" down className={s.line}>
            <Words at={`items.${index}.label`} as="span" name="Detail" />
            <Words at={`items.${index}.a`} as="span" name="–" />
            <Words at={`items.${index}.b`} as="span" name="–" />
            <Words at={`items.${index}.c`} as="span" name="–" />
          </Item>
        ))}
      </div>
    </div>
  );
}

function Faq() {
  const { block } = useHere();
  return (
    <div className={`${s.wrap} ${s.faq}`} data-layout={block.layout}>
      <Words at="heading" as="h2" name="Heading" className={s.h2} />
      <div>
        {itemsOf(block).map((_, index) => (
          <Item key={index} index={index} label="question" down className={s.question}>
            <Words at={`items.${index}.title`} as="h3" name="Question" className={s.h3} />
            <Words at={`items.${index}.text`} name="Answer" lines />
          </Item>
        ))}
      </div>
    </div>
  );
}

function Cta() {
  const { block } = useHere();
  return (
    <div className={`${s.wrap} ${s.cta}`} data-layout={block.layout}>
      <div>
        <Words at="heading" as="h2" name="Heading" className={s.h1} />
        <Words at="text" name="Text" className={s.lead} lines />
      </div>
      <Press at="primary" />
    </div>
  );
}

const drawn = { hero: Hero, logos: Logos, plans: Plans, features: Features, story: Story, quote: Quote, compare: Compare, faq: Faq, cta: Cta };

export function BlockOnSite({ block, live = false, onPicture }: { block: Block; live?: boolean; onPicture?: () => void }) {
  const Drawn = drawn[block.type];
  return (
    <Here value={{ block, live, onPicture }}>
      <div className={s.block} data-tone={block.tone}>
        <Drawn />
      </div>
    </Here>
  );
}

/** The header and footer belong to every page, so they say why they can't be changed here. */
export function SiteHeader() {
  return (
    <div className={`${s.wrap} ${s.header}`}>
      <strong>Roboto Studio</strong>
      <span className={s.links}>
        <span>Product</span>
        <span>Customers</span>
        <span>Pricing</span>
        <span>Blog</span>
      </span>
      <span className={s.small}>Log in</span>
    </div>
  );
}
export function SiteFooter() {
  return (
    <div className={`${s.wrap} ${s.footer}`}>
      <strong>Roboto Studio</strong>
      <span className={s.small}>© 2027 Roboto Studio</span>
    </div>
  );
}
