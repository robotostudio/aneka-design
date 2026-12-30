"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { flushSync } from "react-dom";
import { Icon, type IconName } from "@/components/icon";
import { Rest, Suggestions, Try, useTries, type Row } from "./suggestions";
import s from "./ask-bar.module.css";
import c from "./suggestions.module.css";
import g from "./glow.module.css";

/** How much text fits beside the buttons before it needs its own line. */
const oneLine = { plain: 370, suggest: 450 };

export type MenuKind = "/" | "@" | "+";
/** What an option can do to the field once it's picked. */
export type Field = {
  text: string;
  /** Where the "/" or "@" is. */
  at: number;
  write: (next: string) => void;
  open: (kind: MenuKind, at: number) => void;
};
export type Option = { key: string; label: string; about?: string; icon: ReactNode; pick: (field: Field) => void };
export type Group = { title?: string; options: Option[] };
export type ComposerHandle = {
  /** The whole bar, for measuring and moving things in it. */
  bar: HTMLElement | null;
  /** Fills the field and puts the cursor at the end. */
  write: (next: string) => void;
  focus: () => void;
  /** Sends as if it had been typed. */
  send: (ask: string) => void;
};

let pen: CanvasRenderingContext2D | null | undefined;
function widthOf(text: string, field: HTMLElement) {
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return 0;
  pen.font = getComputedStyle(field).font;
  return pen.measureText(text).width;
}

/**
 * The AI Marketer bar, the same one on every page. It's Profound's in size and place, with suggestions after Cosmos's
 * search: examples that shimmer in the field, a panel of things to ask, and the rest of your sentence with Tab.
 *
 * Each page says what can be asked and what happens then. What it shows above the field goes in `children`.
 */
export function Composer({
  ref,
  label = "Message",
  open = false,
  working = false,
  done,
  ideas,
  complete,
  iconFor = () => "search",
  menus = {},
  none = () => "Nothing found",
  shelf,
  chip,
  say,
  hears,
  quiet = false,
  plain,
  onSend,
  onStop,
  onClose,
  onKey,
  onFocus,
  children,
}: {
  ref?: Ref<ComposerHandle>;
  /** Names the field for screen readers. */
  label?: string;
  /** `children` is showing. Ideas wait until it's closed. */
  open?: boolean;
  /** The light drifts along the top, and Send becomes Stop. */
  working?: boolean;
  /** Changes when something finishes, and the light goes round once. */
  done?: string | number;
  /** Things to ask, best first. They take turns in the field, and the first three are in the panel. */
  ideas: string[];
  /** What could finish the words so far. `match` is the part that was typed. */
  complete: (text: string) => { text: string; match?: [number, number] }[];
  iconFor?: (ask: string) => IconName;
  /** What "/", "@" and the + button offer. Leave one out and it does nothing. `query` is what follows the sign. */
  menus?: Partial<Record<MenuKind, (query: string, before: string) => Group[]>>;
  none?: (kind: MenuKind, query: string, before: string) => string;
  /** Shown above the ideas while the field is empty. It gets a way to fill the field. */
  shelf?: (write: (next: string) => void) => ReactNode;
  /** What the request is about, such as the selected words. It sits above the text. */
  chip?: ReactNode;
  /** Shown in the empty field in place of the examples. */
  say?: string;
  /** Faked: what dictation hears. Without it there's no microphone. */
  hears?: string;
  /** Send steps back, for when there's a more important button above. */
  quiet?: boolean;
  /** Profound's bar as it is, with these hints and none of the suggestions. Only for comparing. */
  plain?: string[];
  /** Return false to keep what's typed. `from` is where the words were, so they can travel. */
  onSend: (ask: string, from?: DOMRect) => void | false;
  onStop?: () => void;
  /** Escape, with nothing typed, while `open`. */
  onClose?: () => void;
  /** Gets every key first. Return true if you've dealt with it. */
  onKey?: (event: KeyboardEvent, now: { text: string; menu: boolean }) => boolean | void;
  onFocus?: () => void;
  children?: ReactNode;
}) {
  const id = useId();
  const suggest = !plain;
  const hints = plain ?? [];
  const [text, setText] = useState("");
  const [long, setLong] = useState(false);
  const [hint, setHint] = useState(0);
  const [menu, setMenu] = useState<{ kind: MenuKind; at: number }>();
  const [active, setActive] = useState(0);
  const [offered, setOffered] = useState(-1);
  const [listening, setListening] = useState(false);
  const [focused, setFocused] = useState(false);
  const fits = oneLine[suggest ? "suggest" : "plain"];
  const wrapped = long || Boolean(chip);
  const showing = useTries(ideas, focused);

  const bar = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const count = hints.length;
  useEffect(() => {
    if (!count) return;
    const timer = setInterval(() => setHint((now) => (now + 1) % count), 5600);
    return () => clearInterval(timer);
  }, [count]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Clicking away closes the menu, and leaves the conversation where it is.
  useEffect(() => {
    if (!menu) return;
    const away = (event: PointerEvent) => !bar.current?.contains(event.target as Node) && setMenu(undefined);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [menu]);

  function write(next: string, caret = next.length) {
    flushSync(() => {
      setText(next);
      setLong(next.includes("\n") || (field.current ? widthOf(next, field.current) > fits : false));
    });
    field.current?.focus();
    field.current?.setSelectionRange(caret, caret);
  }

  /** "/" at the start, or "@" at the start of a word, opens a menu that filters as you type. */
  function onType(value: string, caret: number) {
    setText(value);
    setOffered(-1);
    setLong(value.includes("\n") || (field.current ? widthOf(value, field.current) > fits : false));
    setActive(0);
    const before = value.slice(0, caret);
    const slash = /^\/\S*$/.exec(before);
    const at = /(?:^|\s)@([^@\n]{0,40})$/.exec(before);
    if (slash && menus["/"]) setMenu({ kind: "/", at: 0 });
    else if (at && menus["@"]) setMenu({ kind: "@", at: before.lastIndexOf("@") });
    else setMenu(undefined);
  }

  const before = menu ? text.slice(0, menu.at) : "";
  const query = menu && menu.kind !== "+" ? text.slice(menu.at + 1).toLowerCase() : "";
  const groups = menu ? (menus[menu.kind]?.(query.trim(), before) ?? []) : [];
  const options = groups.flatMap((group) => group.options);

  function choose(option?: Option) {
    if (!option) return;
    const at = menu?.at ?? 0;
    setMenu(undefined);
    setActive(0);
    setOffered(-1);
    option.pick({ text, at, write, open: (kind, where) => setMenu({ kind, at: where }) });
  }

  function send(ask = text.trim(), from = field.current?.getBoundingClientRect()) {
    if (!ask || working) return;
    // Sent before dictation finished, so the rest of its words don't land in the empty field.
    timers.current.forEach(clearTimeout);
    setListening(false);
    setMenu(undefined);
    setOffered(-1);
    if (onSend(ask, from) !== false) write("");
  }

  useImperativeHandle(ref, () => ({
    get bar() {
      return bar.current;
    },
    write,
    focus: () => field.current?.focus(),
    send: (ask) => send(ask),
  }));

  /** Faked: it always hears the same thing. */
  function dictate(heard: string) {
    if (listening) return;
    setListening(true);
    field.current?.focus();
    const words = heard.split(" ");
    timers.current = words.map((_, index) =>
      setTimeout(
        () => {
          write(words.slice(0, index + 1).join(" "));
          if (index === words.length - 1) setListening(false);
        },
        1100 + index * 190,
      ),
    );
  }

  // One panel offers everything: ideas, completions, and what the menus hold.
  const found = suggest && !menu ? complete(text) : [];
  const rows: Row[] = !suggest
    ? []
    : menu
      ? options.map((option) => {
          const at = query.trim() ? option.label.toLowerCase().indexOf(query.trim()) : -1;
          return { ...option, text: option.label, match: at < 0 ? undefined : [at, at + query.trim().length], pick: () => choose(option) };
        })
      : found.map((one) => ({
          key: one.text,
          icon: <Icon name={iconFor(one.text)} />,
          text: one.text,
          match: one.match,
          pick: (from) => send(one.text, from),
        }));
  const offering = suggest && focused && !listening && (Boolean(menu) || (!open && rows.length > 0));
  // A menu's best match is ready for Enter. An idea isn't, so Enter sends what you typed.
  const chosen = menu ? Math.max(0, offered) : offered;
  const best = found[0];
  const rest = best?.match?.[0] === 0 && !wrapped && !/\s$/.test(text.replace(/ $/, "")) && text === text.trimStart() ? best.text.slice(text.length) : "";

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (onKey?.(event, { text, menu: Boolean(menu) })) return;
    if (suggest && !menu && !working && event.key === "Tab" && !event.shiftKey && (rest || (!text && showing.ask))) {
      event.preventDefault();
      setOffered(-1);
      return write(rest ? best.text : showing.ask);
    }
    if (offering && rows.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      // The panel is above the field with its best match nearest, so up is further down the list.
      const next = chosen + (event.key === "ArrowUp" ? 1 : -1);
      return setOffered(!menu && (next < 0 || next >= rows.length) ? -1 : (next + rows.length) % rows.length);
    }
    if (offering && rows[chosen] && (event.key === "Enter" || (menu && event.key === "Tab")) && !event.shiftKey) {
      event.preventDefault();
      const row = document.getElementById(`${id}-row-${chosen}`)?.querySelector("[data-text]");
      return rows[chosen].pick(row?.getBoundingClientRect());
    }
    if (offering && !menu && event.key === "Escape") {
      event.preventDefault();
      if (text) return write("");
      return field.current?.blur();
    }
    if (menu && options.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      return setActive((active + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
    }
    if (menu && options.length && (event.key === "Enter" || event.key === "Tab")) {
      event.preventDefault();
      return choose(options[active]);
    }
    if (event.key === "Escape") {
      event.preventDefault();
      if (menu) return setMenu(undefined);
      if (open && !text && onClose) return onClose();
      return field.current?.blur();
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  }

  const round = "flex size-7 items-center justify-center rounded-full text-control-primary hover:bg-[#d6d5d412] aria-expanded:bg-[#d6d5d412]";
  const ghost = menu && menu.kind !== "+" && !query && text.endsWith(menu.kind) ? (menu.kind === "/" ? "Type to search" : "Reference a post") : "";
  let index = -1;

  return (
    <>
    {suggest && <div aria-hidden data-open={offering || undefined} className={`fixed inset-0 -z-10 ${c.scrim}`} />}
    <section
      ref={bar}
      aria-label="AI Marketer"
      data-open={open || undefined}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setFocused(false);
        setOffered(-1);
      }}
      // The whole bar is the target, as on Profound.
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest("button, a, textarea, [role=log], [role=listbox]")) return;
        event.preventDefault();
        field.current?.focus();
      }}
      className={`pointer-events-auto relative max-w-full cursor-text rounded-16 bg-bg-secondary ${s.bar} ${suggest ? `isolate ${c.wide}` : ""}`}
    >
      {suggest && (
        <div aria-hidden className="contents rounded-[inherit]">
          <div data-on={working || undefined} className={g.glow}>
            <span className={g.beam} />
            <span className={g.beam} />
            <span className={g.beam} />
          </div>
          {done !== undefined && !working && <div key={done} className={g.success} />}
          <div className={g.face} />
        </div>
      )}
      <div data-thread className={s.thread}>
        <div className="min-h-0 overflow-hidden">
          {children}
        </div>
      </div>

      {/* The panel hangs off the field, so it stays by the cursor when there's a conversation above. */}
      <div className="relative">
      {suggest && (
        <Suggestions
          id={id}
          open={offering}
          over={open}
          rows={rows}
          none={menu && none(menu.kind, query.trim(), before)}
          shelf={shelf?.(write)}
          recent={!text && !menu && Boolean(shelf)}
          active={chosen}
          onActive={setOffered}
        />
      )}
      <div className={`grid ${hears ? "grid-cols-[28px_1fr_60px]" : "grid-cols-[28px_1fr_28px]"} items-center gap-x-2 p-2.5 ${wrapped ? "gap-y-3" : ""}`}>
        <button
          type="button"
          aria-label="Add something"
          aria-expanded={menu?.kind === "+"}
          onClick={() => {
            setActive(0);
            setMenu(menu?.kind === "+" ? undefined : { kind: "+", at: 0 });
            field.current?.focus();
          }}
          className={`${round} ${wrapped ? "row-start-2" : "row-start-1"}`}
        >
          <Icon name="plus" />
        </button>
        <div className={`row-start-1 min-w-0 text-[14px] leading-5.5 ${wrapped ? "col-span-3 col-start-1 mt-0.5 px-2 py-1" : "col-start-2"}`}>
          {chip}
          <div className="relative">
          {!text && suggest && !listening && !working && !say && <Try ask={showing.ask} leaving={showing.leaving} hint={focused} onPassed={showing.onPassed} />}
          {text && rest && focused && !menu && <Rest text={text} rest={rest} />}
          {!text && (plain || listening || working || say) && (
            <span key={listening ? "listening" : working ? "working" : (say ?? hint)} aria-hidden className={`pointer-events-none absolute inset-0 truncate text-text-tertiary ${s.placeholder}`}>
              {listening ? "Listening…" : working ? "Ask something else…" : (say ?? hints[hint])}
            </span>
          )}
          {ghost && (
            <span aria-hidden className={`pointer-events-none absolute truncate whitespace-pre text-text-tertiary ${wrapped ? "hidden" : "inset-0"}`}>
              <span className="invisible">{text}</span>
              {ghost}
            </span>
          )}
          <textarea
            ref={field}
            rows={1}
            aria-label={label}
            role="combobox"
            aria-expanded={Boolean(menu) || offering}
            aria-controls={offering ? `${id}-rows` : `${id}-menu`}
            aria-activedescendant={!suggest && menu && options[active] ? `${id}-${active}` : offering && chosen >= 0 ? `${id}-row-${chosen}` : undefined}
            value={text}
            onChange={(event) => onType(event.target.value, event.target.selectionStart)}
            onKeyDown={onKeyDown}
            onFocus={onFocus}
            className="relative block max-h-44 w-full resize-none bg-transparent field-sizing-content outline-none"
          />
          </div>
        </div>
        <div className={`col-start-3 flex gap-1 ${wrapped ? "row-start-2" : "row-start-1"}`}>
          {hears && (
            <button type="button" aria-label="Dictate" data-tip="Dictate" aria-pressed={listening} onClick={() => dictate(hears)} className={`${round} ${listening ? s.listening : ""}`}>
              <Icon name="microphone" />
            </button>
          )}
          <button
            type="button"
            aria-label={working ? "Stop" : "Send"}
            data-tip={working ? "Stop" : "Send"}
            data-keys={working ? undefined : "↵"}
            aria-disabled={!working && !text.trim()}
            onClick={() => (working ? onStop?.() : text.trim() ? send() : field.current?.focus())}
            className={`flex size-7 items-center justify-center rounded-full hover:opacity-90 ${quiet && !text ? "bg-bg-quaternary text-text-secondary" : "bg-control-primary text-text-inverse"}`}
          >
            {working ? <span className="size-2.5 rounded-[2px] bg-current" /> : <Icon name="arrow-up" />}
          </button>
        </div>
      </div>

      </div>

      {menu && !suggest && (
        <div
          id={`${id}-menu`}
          role="listbox"
          aria-label={menu.kind === "@" ? "Posts" : "Skills"}
          onPointerDown={(event) => event.preventDefault()}
          className={`absolute z-10 cursor-default rounded-12 bg-bg-primary p-1 shadow-menu ${menu.kind === "+" ? "bottom-[calc(100%+8px)] left-2.5 w-[300px]" : "left-[46px] w-[290px]"}`}
          style={menu.kind === "+" ? undefined : { bottom: "calc(100% - 10px)", ...(open || wrapped ? { bottom: field.current ? bar.current!.getBoundingClientRect().bottom - field.current.getBoundingClientRect().top + 4 : undefined } : {}) }}
        >
          {groups.map((group, at) => (
            <div key={group.title ?? at}>
              {at > 0 && <div role="separator" className="-mx-1 my-1 h-px bg-fill-quaternary" />}
              {group.title && <p className="flex h-8 items-center px-2 text-[12px] leading-4 text-text-tertiary">{group.title}</p>}
              {group.options.map((option) => {
                index += 1;
                const here = index;
                return (
                  <div
                    key={option.key}
                    id={`${id}-${here}`}
                    role="option"
                    aria-selected={here === active}
                    onPointerMove={() => here !== active && setActive(here)}
                    onClick={() => choose(option)}
                    className={`flex h-8.5 cursor-pointer items-center gap-2 rounded-8 px-2 font-medium ${here === active ? "bg-bg-tertiary" : ""}`}
                  >
                    <span className="text-[#75736f]">{option.icon}</span>
                    <span className={option.about ? "shrink-0" : "truncate"}>{option.label}</span>
                    {option.about && <span className="ml-auto truncate font-normal text-text-tertiary">{option.about}</span>}
                  </div>
                );
              })}
              {!group.options.length && <p className="flex h-8.5 items-center px-2 text-text-tertiary">{menu.kind === "@" ? "No posts found" : "No skills found"}</p>}
            </div>
          ))}
          {menu.kind !== "+" && (
            <button type="button" tabIndex={-1} onClick={() => setMenu(undefined)} className="-mx-1 mt-1 flex h-10 w-[calc(100%+8px)] items-center justify-between border-t border-fill-quaternary pr-3 pl-3 text-text-secondary hover:text-text-primary">
              Close menu
              <kbd className="rounded-4 border border-fill-quaternary bg-bg-base px-1 font-sans leading-5">esc</kbd>
            </button>
          )}
        </div>
      )}
    </section>
    </>
  );
}
