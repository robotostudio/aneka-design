"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { workspace } from "@/lib/workspace";
import { useMediaItem } from "@/sections/media/store";
import { fieldsOf, kindOf, read, tones, type About, type Block, type Data, type Field, type Link, type Picture } from "./blocks";
import type { Spot } from "./builder";
import { frame } from "./panels";
import { countBlanks } from "./starts";
import { change, changeList, describe, edit, moveItem } from "./store";

const box = "w-full rounded-8 bg-control-bg px-2.5 py-1.75 shadow-ring outline-none placeholder:text-text-quaternary focus:shadow-[0_0_0_1px_var(--color-blue-base)] data-lit:shadow-[0_0_0_1px_var(--color-blue-base)]";

function Labelled({ label, note, children }: { label: string; note?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
      <div className="flex justify-between text-text-secondary">
        <label htmlFor={id}>{label}</label>
        {note}
      </div>
      {children(id)}
    </div>
  );
}

/** Scrolls only the panel. `scrollIntoView` would move everything around it too. `top` is what's stuck above. */
function bring(element: Element | null | undefined, list: HTMLElement | null, top = 0) {
  if (!element || !list) return;
  const view = list.getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  if (rect.top < view.top + top) list.scrollTop += rect.top - view.top - top;
  else if (rect.bottom > view.bottom - 12) list.scrollTop += Math.min(rect.bottom - view.bottom + 12, rect.top - view.top - top);
}

const stack = "grid grid-cols-[minmax(0,1fr)]";

/** What every field needs to know, passed down however deep it sits. */
type Ways = {
  block: Block;
  /** The words you're in on the page. */
  lit?: string;
  onSpot: (at?: string) => void;
  onPicture: () => void;
  /** While searching: the fields that match. The rest are left out. */
  only?: Set<string>;
};

const inside = (only: Set<string> | undefined, at: string) => !only || [...only].some((one) => one === at || one.startsWith(`${at}.`));

/** A block's fields, in the order they read on the page. Lists hold fields of their own, as deep as they go. */
function Fields({ fields, under = "", ...ways }: Ways & { fields: Field[]; under?: string }) {
  return fields.map((field) => {
    const at = under + field.at;
    if (!inside(ways.only, at)) return null;
    return field.kind === "items" ? <Items key={at} field={field} at={at} {...ways} /> : <FieldBox key={at} field={field} at={at} {...ways} />;
  });
}

function Looks({ block }: { block: Block }) {
  const kind = kindOf(block.type);
  return (
    <>
      {block.type === "plans" && (
        <Labelled label="Highlighted plan">
          {(id) => (
            <select id={id} value={String(block.data.featured)} onChange={(event) => edit(block.id, "featured", Number(event.target.value))} className={box}>
              {(block.data.items as Data[]).map((plan, index) => (
                <option key={index} value={index}>
                  {String(plan.name) || "Unnamed plan"}
                </option>
              ))}
              <option value={-1}>None</option>
            </select>
          )}
        </Labelled>
      )}
      {kind.layouts.length > 1 && (
        <Choices label="Layout">
          {kind.layouts.map(([key, label]) => (
            <Choice key={key} name={`${block.id}-layout`} on={block.layout === key} onPick={() => change(block.id, { layout: key })}>
              {label}
            </Choice>
          ))}
        </Choices>
      )}
      <Choices label="Background">
        {tones.map(([key, label]) => (
          <Choice key={key} name={`${block.id}-tone`} on={block.tone === key} onPick={() => change(block.id, { tone: key })}>
            {label}
          </Choice>
        ))}
      </Choices>
    </>
  );
}

function FieldBox({ block, field, at, lit, onSpot, onPicture }: { block: Block; field: Field; at: string; lit?: string; onSpot: (at?: string) => void; onPicture: () => void }) {
  const value = read(block.data, at);
  const picture = field.kind === "picture" ? (value as Picture) : undefined;
  const file = useMediaItem(picture?.id ?? null);
  const watch = (where: string) => ({
    "data-field": where,
    "data-lit": lit === where || undefined,
    onFocus: () => onSpot(where),
    onBlur: () => onSpot(undefined),
  });

  if (picture)
    return (
      <Labelled label={field.label}>
        {(id) => (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
            <button id={id} type="button" {...watch(at)} onClick={onPicture} className="flex items-center gap-2.5 rounded-8 bg-control-bg p-1.5 text-left shadow-ring hover:bg-bg-quaternary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={file?.thumb || file?.src || picture.src} alt="" className="h-9 w-12 rounded-4 object-cover" />
              <span className="min-w-0 grow truncate">{file?.title ?? "Sample picture"}</span>
              <span className="pr-1.5 font-medium text-text-secondary">Change</span>
            </button>
            <textarea aria-label="Alt text" placeholder="Alt text, for people who can’t see it" rows={1} value={picture.alt} onChange={(event) => edit(block.id, `${at}.alt`, event.target.value)} {...watch(at)} className={`${box} field-sizing-content resize-none`} />
          </div>
        )}
      </Labelled>
    );

  if (field.kind === "link") {
    const link = value as Link;
    return (
      <Labelled label={field.label}>
        {(id) => (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
            <input id={id} value={link.label} placeholder="Label" onChange={(event) => edit(block.id, `${at}.label`, event.target.value)} {...watch(`${at}.label`)} className={box} />
            <div className="relative">
              <Icon name="link" size={14} className="absolute top-2.5 left-2.5 text-text-tertiary" />
              <input
                aria-label={`Where ${field.label.toLowerCase()} goes`}
                value={link.href}
                spellCheck={false}
                placeholder="/page or a full address"
                onChange={(event) => edit(block.id, `${at}.href`, event.target.value)}
                onFocus={() => onSpot(`${at}.label`)}
                onBlur={() => onSpot(undefined)}
                className={`${box} pl-8`}
              />
            </div>
          </div>
        )}
      </Labelled>
    );
  }

  return (
    <Labelled label={field.label}>
      {(id) => (
        // It grows with the words, so nothing is ever cut off. A one-line field just doesn't take Enter.
        <textarea
          id={id}
          rows={1}
          value={String(value ?? "")}
          onKeyDown={(event) => field.kind === "line" && event.key === "Enter" && event.preventDefault()}
          onChange={(event) => edit(block.id, at, field.kind === "line" ? event.target.value.replace(/\s*\n\s*/g, " ") : event.target.value)}
          {...watch(at)}
          className={`${box} block field-sizing-content resize-none`}
        />
      )}
    </Labelled>
  );
}

const rowHeight = 36;

/** Dragging rows of one height. `onLift` runs once, when a press turns into a drag. */
function useRows(count: number, onMove: (from: number, to: number) => void, onLift?: () => void) {
  const [held, setHeld] = useState<{ from: number; to: number; by: number }>();
  const dragged = useRef(false);
  function press(event: PointerEvent, from: number) {
    dragged.current = false;
    if (event.button !== 0 || event.pointerType === "touch") return;
    const start = event.clientY;
    let to = from;
    const move = (now: globalThis.PointerEvent) => {
      const by = now.clientY - start;
      if (!dragged.current && Math.abs(by) < 5) return;
      if (!dragged.current) onLift?.();
      dragged.current = true;
      to = Math.min(count - 1, Math.max(0, from + Math.round(by / rowHeight)));
      setHeld({ from, to, by: Math.min((count - 1 - from) * rowHeight, Math.max(-from * rowHeight, by)) });
    };
    const stop = () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", stop);
      removeEventListener("keydown", escape, true);
      setHeld(undefined);
    };
    const up = () => {
      stop();
      if (dragged.current && to !== from) onMove(from, to);
    };
    const escape = (now: globalThis.KeyboardEvent) => {
      if (now.key !== "Escape" || !dragged.current) return;
      now.preventDefault();
      now.stopPropagation();
      stop();
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", stop);
    addEventListener("keydown", escape, true);
  }
  /** Where a row sits while one is being moved. */
  const row = (index: number) => {
    const mine = held?.from === index;
    const shift = !held || mine ? 0 : index > held.from && index <= held.to ? -rowHeight : index < held.from && index >= held.to ? rowHeight : 0;
    return {
      style: { transform: held ? `translateY(${mine ? held.by : shift}px)` : undefined },
      className: mine ? "relative z-1 cursor-grabbing bg-bg-quaternary shadow-ring" : held ? "transition-transform duration-200 motion-reduce:transition-none" : "",
    };
  };
  return { press, row, dragged };
}

/** One row each. Drag to reorder, or open one right where it is, so everything around it stays in view. */
function Items({ field, at, ...ways }: Ways & { field: Extract<Field, { kind: "items" }>; at: string }) {
  const { block, lit, only, onSpot } = ways;
  const items = (read(block.data, at) as Data[] | undefined) ?? [];
  const [open, setOpen] = useState<number>();
  // Clicking a plan's words on the page opens that plan here.
  const [seen, setSeen] = useState<string>();
  if (lit !== seen) {
    setSeen(lit);
    if (lit?.startsWith(`${at}.`)) setOpen(Number(lit.slice(at.length + 1).split(".")[0]));
  }
  const rows = useRows(items.length, (from, to) => moveItem(block.id, at, from, to), () => setOpen(undefined));
  /** With one field each there's nothing to open, so the words are right in the row. */
  const single = field.fields.length === 1 ? field.fields[0].at : undefined;
  const removeAt = (index: number) =>
    changeList(block.id, at, (now) => now.filter((_, one) => one !== index), (now) => (now === index ? -1 : now > index ? now - 1 : now));

  function keys(event: KeyboardEvent<HTMLElement>, index: number) {
    const by = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
    const row = event.currentTarget.closest("[data-row]")!.parentElement!.children[index + by]?.querySelector<HTMLElement>("[data-step]");
    if (!by || !row) return;
    event.preventDefault();
    if (event.altKey) moveItem(block.id, at, index, index + by);
    row.focus();
  }

  return (
    <div className={`${stack} gap-1.5`}>
      <span className="flex justify-between text-text-secondary">
        {field.label}
        <span className="text-text-tertiary tabular-nums">{items.length}</span>
      </span>
      <div className="overflow-hidden rounded-8 bg-control-bg shadow-ring">
        {items.map((item, index) => {
          const here = `${at}.${index}`;
          if (!inside(only, here)) return null;
          const { style, className } = rows.row(index);
          const name = String(item[field.name] ?? "");
          if (single)
            return (
              <div key={index} data-row style={{ height: rowHeight, ...style }} className={`group flex items-center gap-1.5 pr-1.5 pl-2 focus-within:bg-bg-quaternary hover:bg-bg-quaternary ${className}`}>
                <span aria-hidden onPointerDown={(event) => rows.press(event, index)} className="cursor-grab py-2 text-text-quaternary">
                  <Icon name="drag-handle" size={14} />
                </span>
                <input
                  data-step
                  aria-label={`${field.one} ${index + 1}`}
                  value={name}
                  placeholder={`Unnamed ${field.one}`}
                  data-field={`${here}.${single}`}
                  onFocus={() => onSpot(`${here}.${single}`)}
                  onBlur={() => onSpot(undefined)}
                  onKeyDown={(event) => keys(event, index)}
                  onChange={(event) => edit(block.id, `${here}.${single}`, event.target.value)}
                  className={`min-w-0 grow bg-transparent outline-none placeholder:text-text-quaternary ${lit === `${here}.${single}` ? "text-text-link" : ""}`}
                />
                <button type="button" aria-label={`Remove ${name || field.one}`} disabled={items.length === 1} onClick={() => removeAt(index)} className="flex size-6 items-center justify-center rounded-6 text-text-tertiary opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:text-text-primary disabled:invisible">
                  <Icon name="close" size={12} />
                </button>
              </div>
            );
          const isOpen = only ? true : open === index;
          return (
            <div key={index} data-row>
              <button
                type="button"
                data-step
                aria-expanded={isOpen}
                onPointerDown={(event) => !only && rows.press(event, index)}
                onClick={() => !rows.dragged.current && setOpen(isOpen ? undefined : index)}
                onKeyDown={(event) => keys(event, index)}
                style={{ height: rowHeight, ...style }}
                className={`flex w-full items-center gap-2 px-2 text-left hover:bg-bg-quaternary ${className}`}
              >
                <Icon name="drag-handle" size={14} className="text-text-quaternary" />
                <span className={`grow truncate font-medium ${name ? "" : "text-text-tertiary"}`}>{name || `Unnamed ${field.one}`}</span>
                {field.note && <span className="shrink-0 text-text-tertiary">{String(item[field.note])}</span>}
                <Icon name={isOpen ? "chevron-down" : "chevron-right"} size={14} className="text-text-tertiary" />
              </button>
              {isOpen && (
                <div className={`${stack} gap-3 bg-bg-primary px-2.5 pt-2.5 pb-3 shadow-[inset_0_1px_0_var(--color-fill-quaternary),inset_0_-1px_0_var(--color-fill-quaternary)]`}>
                  <Fields {...ways} fields={field.fields} under={`${here}.`} />
                  {!only && (
                    <Button
                      size="small"
                      disabled={items.length === 1}
                      start={<Icon name="trash" size={14} />}
                      className="justify-self-start"
                      onClick={() => {
                        setOpen(undefined);
                        removeAt(index);
                      }}
                    >
                      Remove {field.one}
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!only && (
        <Button
          mode="ghost"
          size="small"
          start={<Icon name="plus" size={14} />}
          className="justify-self-start"
          onClick={() => {
            changeList(block.id, at, (now) => [...now, { ...now[now.length - 1], [field.name]: `New ${field.one}` }]);
            setOpen(items.length);
          }}
        >
          Add {field.one}
        </Button>
      )}
    </div>
  );
}

function PageFields({ about }: { about: About }) {
  const long = about.summary.length - 160;
  return (
    <>
        <Labelled label="Title">{(id) => <input id={id} value={about.title} placeholder="Untitled page" onChange={(event) => describe({ title: event.target.value })} className={box} />}</Labelled>
        <Labelled label="URL">
          {(id) => (
            <div className={`flex ${box} focus-within:shadow-[0_0_0_1px_var(--color-blue-base)]`}>
              <span className="shrink-0 text-text-tertiary">{workspace.domain}/</span>
              <input
                id={id}
                value={about.path.slice(1)}
                spellCheck={false}
                onChange={(event) => describe({ path: `/${event.target.value.toLowerCase().replace(/^\/+/, "").replace(/[^\p{L}\p{N}/]+/gu, "-").replace(/-*\/[-/]*/g, "/").replace(/^[-/]+/, "")}` })}
                className="min-w-0 grow bg-transparent outline-none"
              />
            </div>
          )}
        </Labelled>
        <Labelled label="Summary" note={<span className={`tabular-nums ${long > 0 ? "text-amber-base" : "text-text-tertiary"}`}>{about.summary.length} / 160</span>}>
          {(id) => <textarea id={id} rows={3} value={about.summary} placeholder="What search results and shared links say" onChange={(event) => describe({ summary: event.target.value })} className={`${box} field-sizing-content resize-none`} />}
        </Labelled>
    </>
  );
}

/** Every field with something in it, as text to search. Matches a label, the words in it, or the block's own name. */
function matches(block: Block, query: string) {
  const all = new Set<string>();
  const whole = kindOf(block.type).name.toLowerCase().includes(query);
  const walk = (fields: Field[], under: string) => {
    for (const field of fields) {
      const at = under + field.at;
      const value = read(block.data, at);
      if (field.kind === "items") ((value as Data[] | undefined) ?? []).forEach((_, index) => walk(field.fields, `${at}.${index}.`));
      else if (whole || field.label.toLowerCase().includes(query) || JSON.stringify(value ?? "").toLowerCase().includes(query)) all.add(at);
    }
  };
  walk(fieldsOf(block), "");
  return all;
}

const sideKey = "aneka-page-side";
type View = "block" | "structure";

/**
 * The field panel. "Block" is the one you've picked. "Structure" is the whole page as a tree: its own fields, then
 * every block, what's inside it, and every field, all edited where they are. It's for people who work from the
 * structure, and for long pages. Whichever you use is remembered.
 */
export function SidePanel({
  blocks,
  about,
  selected,
  spot,
  writing,
  onSpot,
  onPicture,
  onPick,
  onMove,
  onAdd,
  onClose,
}: {
  blocks: Block[];
  about: About;
  selected?: Block;
  spot?: Spot;
  writing: boolean;
  onSpot: (id: string, at?: string) => void;
  onPicture: (id: string) => void;
  /** Picks a block and shows it on the page, and leaves the focus here. */
  onPick: (id: string) => void;
  onMove: (id: string, to: number) => void;
  onAdd: () => void;
  onClose: () => void;
}) {
  const [wanted, setWanted] = useState<View>("block");
  const [open, setOpen] = useState<string[]>([]);
  const [pageOpen, setPageOpen] = useState(true);
  const [query, setQuery] = useState("");
  /** Opened because it was picked on the page. It closes again when another one is. */
  const [auto, setAuto] = useState<string>();
  /** Picked in here, so nothing should open, close or scroll in response. */
  const [mine, setMine] = useState<string>();
  const [seen, setSeen] = useState<string>();
  const body = useRef<HTMLDivElement>(null);
  const before = useRef<string[]>([]);

  useEffect(() => {
    if (localStorage.getItem(sideKey) === "structure") setWanted("structure");
  }, []);

  const view: View = selected ? wanted : "structure";
  if (selected?.id !== seen) {
    setSeen(selected?.id);
    if (selected && selected.id !== mine) {
      setOpen([...open.filter((id) => id !== auto && id !== selected.id), selected.id]);
      setAuto(open.includes(selected.id) && auto !== selected.id ? undefined : selected.id);
      setQuery("");
    }
    if (selected?.id !== mine) setMine(undefined);
  }

  const lit = spot?.from === "page" ? spot.at : undefined;
  const picked = selected?.id;
  const quiet = picked === mine;
  useEffect(() => {
    if (!picked || quiet) return;
    bring(body.current?.querySelector(`[data-tree="${picked}"]`), body.current);
  }, [picked, quiet, view]);
  useEffect(() => {
    if (lit) bring(body.current?.querySelector(`${view === "structure" ? `[data-tree="${picked}"] ` : ""}[data-field="${lit}"]`), body.current, view === "structure" ? 64 : 28);
  }, [lit, picked, view]);

  function show(next: View) {
    setWanted(next);
    try {
      localStorage.setItem(sideKey, next);
    } catch {
      // Lasts until the tab closes.
    }
  }
  const toggle = (id: string) => {
    setAuto(auto === id ? undefined : auto);
    setOpen(open.includes(id) ? open.filter((one) => one !== id) : [...open, id]);
  };
  /** Working in the tree keeps you in the tree. */
  const stay = (id: string) => {
    setMine(id);
    if (wanted !== "structure") show("structure");
  };
  const pick = (id: string) => {
    stay(id);
    onPick(id);
  };

  const rows = useRows(
    blocks.length,
    (from, to) => {
      stay(blocks[from].id);
      onMove(blocks[from].id, to);
      setOpen(before.current);
    },
    () => {
      before.current = open;
      setOpen([]);
    },
  );
  const words = query.trim().toLowerCase();
  const found = words ? blocks.map((block) => ({ block, only: matches(block, words) })).filter(({ only }) => only.size) : [];
  const total = found.reduce((sum, { only }) => sum + only.size, 0);
  const listed: { block: Block; only?: Set<string> }[] = words ? found : blocks.map((block) => ({ block }));

  function keys(event: KeyboardEvent<HTMLButtonElement>, block: Block) {
    const at = blocks.indexOf(block);
    const by = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
    if (by && event.altKey && !words) {
      event.preventDefault();
      if (!blocks[at + by]) return;
      setMine(block.id);
      return onMove(block.id, at + by);
    }
    if (by) {
      event.preventDefault();
      const all = [...body.current!.querySelectorAll<HTMLElement>("[data-name]")];
      return all[all.indexOf(event.currentTarget) + by]?.focus();
    }
    if ((event.key === "ArrowRight" && !open.includes(block.id)) || (event.key === "ArrowLeft" && open.includes(block.id))) {
      event.preventDefault();
      toggle(block.id);
    }
  }

  const tab = (key: View, label: string, off = false) => (
    <button
      type="button"
      role="tab"
      aria-selected={view === key}
      disabled={off}
      onClick={() => show(key)}
      className="h-7 rounded-8 px-2 text-text-secondary hover:text-text-primary disabled:text-text-quaternary aria-selected:bg-control-selected aria-selected:text-text-primary"
    >
      {label}
    </button>
  );
  const at = selected ? blocks.indexOf(selected) : -1;

  return (
    <div data-panel role="complementary" aria-label="Fields" className={frame}>
      <div className="flex h-11 shrink-0 items-center gap-1 px-2 font-medium">
        <div role="tablist" className="flex grow gap-1">
          {tab("block", "Block", !selected)}
          {tab("structure", "Structure")}
        </div>
        <Button mode="ghost" aria-label="Close" onClick={onClose} start={<Icon name="close" />} />
      </div>

      {view === "block" && selected ? (
        <div ref={body} key="block" className={`${stack} gap-4 overflow-y-auto px-3 pt-1 pb-3`}>
          <p className="flex justify-between font-medium">
            {kindOf(selected.type).name}
            <span className="font-normal text-text-tertiary tabular-nums">
              {at + 1} of {blocks.length}
            </span>
          </p>
          <Fields key={selected.id} block={selected} fields={fieldsOf(selected)} lit={lit} onSpot={(where) => onSpot(selected.id, where)} onPicture={() => onPicture(selected.id)} />
          <div aria-hidden className="h-px bg-fill-quaternary" />
          <Looks block={selected} />
        </div>
      ) : (
        <>
          <div className="relative shrink-0 px-3 pt-1 pb-2">
            <Icon name="search" size={14} className="absolute top-3.5 left-5.5 text-text-tertiary" />
            <input
              type="text"
              aria-label="Find on this page"
              placeholder="Find a field or words"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Escape" || !query) return;
                event.preventDefault();
                setQuery("");
              }}
              className={`${box} pl-7.5`}
            />
          </div>
          <div ref={body} key="structure" className="min-h-0 grow overflow-y-auto pb-3">
            {!words && (
              <section>
                <button type="button" data-name aria-expanded={pageOpen} onClick={() => setPageOpen(!pageOpen)} className="flex h-9 w-full items-center gap-1.5 px-3 text-left font-medium hover:bg-bg-secondary">
                  <Icon name={pageOpen ? "chevron-down" : "chevron-right"} size={14} className="text-text-tertiary" />
                  Page
                  <span className="min-w-0 grow truncate font-normal text-text-tertiary">{!pageOpen && about.title}</span>
                </button>
                {pageOpen && <div className={`${stack} gap-3 px-3 pt-1 pb-4 pl-8`}>
                  <PageFields about={about} />
                </div>}
              </section>
            )}
            <div className="flex h-9 items-center border-t border-fill-quaternary pr-2 pl-3 text-text-secondary">
              <span className="grow" aria-live="polite">
                {words ? (total ? `${total} ${total === 1 ? "field" : "fields"} in ${found.length} ${found.length === 1 ? "block" : "blocks"}` : `Nothing matches “${query.trim()}”`) : `Blocks · ${blocks.length}`}
              </span>
              {!words && blocks.length > 0 && (
                <Button
                  mode="ghost"
                  size="small"
                  onClick={() => {
                    setAuto(undefined);
                    setOpen(open.length ? [] : blocks.map((block) => block.id));
                  }}
                >
                  {open.length ? "Close all" : "Open all"}
                </Button>
              )}
            </div>
            {listed.map(({ block, only }) => {
              const index = blocks.indexOf(block);
              const isOpen = Boolean(only) || open.includes(block.id);
              const blanks = countBlanks([block]);
              const { style, className } = rows.row(index);
              const ways = { block, only, lit: block.id === picked ? lit : undefined, onPicture: () => onPicture(block.id), onSpot: (where?: string) => (where && stay(block.id), onSpot(block.id, where)) };
              return (
                <section key={block.id} data-tree={block.id} style={style} className={className}>
                  <div data-on={block.id === picked || undefined} className="sticky top-0 z-1 flex h-9 items-center bg-bg-primary pr-3 pl-2 hover:bg-bg-secondary data-on:bg-control-selected">
                    <button type="button" tabIndex={-1} aria-label={`${isOpen ? "Close" : "Open"} ${kindOf(block.type).name}`} onClick={() => !only && toggle(block.id)} className="flex size-6 shrink-0 items-center justify-center text-text-tertiary hover:text-text-primary">
                      <Icon name={isOpen ? "chevron-down" : "chevron-right"} size={14} />
                    </button>
                    <button
                      type="button"
                      data-name
                      aria-expanded={isOpen}
                      onPointerDown={(event) => !words && rows.press(event, index)}
                      onClick={() => {
                        if (rows.dragged.current) return;
                        // The first click shows it on the page and opens it. Once it's the one you're on, it opens and closes.
                        if (block.id !== picked) pick(block.id);
                        if (!only && (block.id === picked || !isOpen)) toggle(block.id);
                      }}
                      onKeyDown={(event) => keys(event, block)}
                      className="flex h-full min-w-0 grow items-center gap-2 text-left"
                    >
                      <span className="shrink-0 font-medium">{kindOf(block.type).name}</span>
                      <span className="min-w-0 grow truncate text-text-tertiary">{!isOpen && String(block.data.heading ?? block.data.quote ?? "")}</span>
                      {blanks > 0 && <span className="shrink-0 text-amber-base tabular-nums">{blanks} blank</span>}
                    </button>
                  </div>
                  {isOpen && (
                    <div className={`${stack} gap-3 px-3 pt-2 pb-4 pl-8`}>
                      <Fields {...ways} fields={fieldsOf(block)} />
                      {!only && <Looks block={block} />}
                    </div>
                  )}
                </section>
              );
            })}
            {!words && !writing && (
              <Button mode="ghost" start={<Icon name="plus" />} className="mt-1 ml-2" onClick={onAdd}>
                Add block
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Choices({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-text-secondary">{label}</legend>
      <div className="flex rounded-8 bg-control-bg p-0.5 shadow-ring">{children}</div>
    </fieldset>
  );
}
function Choice({ name, on, onPick, children }: { name: string; on: boolean; onPick: () => void; children: ReactNode }) {
  return (
    <label className="relative flex h-7 min-w-0 flex-auto cursor-pointer items-center justify-center rounded-6 px-1.5 font-medium whitespace-nowrap text-text-secondary hover:text-text-primary has-checked:bg-control-selected has-checked:text-text-primary has-focus-visible:outline-2 has-focus-visible:outline-text-tertiary">
      <input type="radio" name={name} checked={on} onChange={onPick} className="sr-only" />
      {children}
    </label>
  );
}
