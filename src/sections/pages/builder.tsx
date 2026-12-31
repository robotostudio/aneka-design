"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/button";
import { Icon, type IconName } from "@/components/icon";
import { MediaPicker } from "@/sections/media/media-picker";
import { PostStatus } from "@/sections/write/post-status";
import { workspace } from "@/lib/workspace";
import { kindOf, make, type Block, type BlockType } from "./blocks";
import { PageBar, type PageBarHandle } from "./ai-bar";
import { SidePanel } from "./fields";
import { AddPanel, StartPanel } from "./panels";
import { BlockOnSite, SiteFooter, SiteHeader } from "./site";
import { blankIn, countBlanks, starts } from "./starts";
import { begin, clock, duplicate, edit, getPage, insert, isLive, move, publish, redo, remove, startAgain, undo, usePage, type PageKey } from "./store";
import b from "./builder.module.css";
import s from "./site.module.css";

const widths = [
  ["desktop", "Desktop", 1280],
  ["tablet", "Tablet", 820],
  ["phone", "Phone", 390],
] as const;
type Width = (typeof widths)[number][0];
export type Spot = { at: string; from: "page" | "panel" };
type Box = { id: string; top: number; height: number };

const ghost = "ghost";
const panelSizes = { least: 272, usual: 288, most: 520 };
const panelKey = "aneka-page-panel";
const fieldsKey = "aneka-page-fields";
const glide = "cubic-bezier(.2, 0, 0, 1)";
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The page is the editor. It's drawn at its true width and scaled to fit, so everything here works at any window size.
 * `--s` on the frame is that scale, and it animates. Tools sit in a layer above, placed with it, so they stay full size.
 */
export function Builder({ font, page = "pricing" }: { font: string; page?: PageKey }) {
  const state = usePage(page);
  const { blocks, about } = state;
  const live = isLive(state);

  const [selected, setSelected] = useState<string>();
  const [fields, setFields] = useState(true);
  /** The words you're in, on the page or in the panel. Each side lights the other. */
  const [spot, setSpot] = useState<Spot>();
  const [far, setFar] = useState(false);
  const [adding, setAdding] = useState<{ at: number; type: BlockType }>();
  const [width, setWidth] = useState<Width>("desktop");
  const [dragging, setDragging] = useState<string>();
  /** Carried at full size: where it would land. */
  const [carrying, setCarrying] = useState<{ id: string; to: number }>();
  /** The block in the middle of the view, for the outline. */
  const [around, setAround] = useState<string>();
  const [picking, setPicking] = useState<string>();
  const [notice, setNotice] = useState<{ id: number; text: string; /** The page right after. Once it changes again, Undo here would undo something else. */ blocks: Block[] }>();
  /** A starting point standing on an empty page, before it's kept. */
  const [trying, setTrying] = useState<string>();
  /** AI Marketer is writing the page. */
  const [writing, setWriting] = useState(false);
  const [room, setRoom] = useState({ width: 1180, height: 760 });
  const [boxes, setBoxes] = useState<Box[]>([]);
  /** The whole sheet, header and footer included. */
  const [tall, setTall] = useState(6000);
  const [ready, setReady] = useState(false);

  const scroller = useRef<HTMLDivElement>(null);
  const site = useRef<HTMLDivElement>(null);
  const elements = useRef(new Map<string, HTMLElement>());
  const following = useRef(0);
  const bar = useRef<PageBarHandle>(null);
  const copy = useRef<HTMLDivElement>(null);

  const [panelWidth, setPanelWidth] = useState(panelSizes.usual);
  const panelRoom = panelWidth + 24;

  const chosen = blocks.find((block) => block.id === selected);
  const empty = !blocks.length && !writing;
  const blanks = countBlanks(blocks);
  const panel = Boolean(adding || fields || empty);
  const pageWidth = widths.find(([key]) => key === width)![2];
  const near = Math.min(1, (room.width - (panel ? panelRoom : 0) - 48) / pageWidth);
  // Far enough to see most of the page, and never so far that you can't tell the blocks apart.
  const away = Math.min(near, Math.max(300 / pageWidth, (room.height - 72) / tall));
  // While it's being written you stand back a little, so each block arrives with the ones before it still in view.
  const scale = far || dragging ? away : writing ? Math.min(near, 0.5) : near;

  const shown = [...blocks];
  if (adding) shown.splice(adding.at, 0, make(adding.type, ghost));
  if (empty && trying) shown.push(...starts.find((start) => start.key === trying)!.plan().blocks.map((block, index) => ({ ...block, id: `try-${trying}-${index}` })));
  const order = shown.map((block) => block.id).join();

  useLayoutEffect(() => {
    const element = scroller.current!;
    const watch = new ResizeObserver(() => setRoom({ width: element.clientWidth, height: element.clientHeight }));
    watch.observe(element);
    const timer = setTimeout(() => setReady(true), 120);
    return () => {
      watch.disconnect();
      clearTimeout(timer);
    };
  }, []);

  useLayoutEffect(() => {
    const measure = () => {
      const next = order.split(",").flatMap((id) => {
        const element = elements.current.get(id);
        return element && !id.startsWith("try-") ? [{ id, top: element.offsetTop, height: element.offsetHeight }] : [];
      });
      setBoxes((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
    };
    const watch = new ResizeObserver(() => {
      measure();
      setTall(site.current!.offsetHeight);
    });
    for (const id of order.split(",")) {
      const element = elements.current.get(id);
      if (element) watch.observe(element);
    }
    // With no blocks there's still a sheet to measure.
    watch.observe(site.current!);
    return () => watch.disconnect();
  }, [order]);

  useEffect(() => {
    if (localStorage.getItem(fieldsKey) === "closed") setFields(false);
    const kept = Number(localStorage.getItem(panelKey));
    if (kept >= panelSizes.least && kept <= panelSizes.most) setPanelWidth(kept);
  }, []);


  // Blanks are marked over the text, not in it, so they can't end up on the site.
  useEffect(() => {
    if (!("highlights" in CSS)) return;
    const ranges: Range[] = [];
    for (const words of site.current!.querySelectorAll("[data-words]"))
      for (const node of words.childNodes) {
        if (!(node instanceof Text)) continue;
        for (const found of node.data.matchAll(blankIn)) {
          const range = new Range();
          range.setStart(node, found.index);
          range.setEnd(node, found.index + found[0].length);
          ranges.push(range);
        }
      }
    CSS.highlights.set("aneka-blank", new Highlight(...ranges));
    return () => void CSS.highlights.delete("aneka-blank");
  }, [blocks, order]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  /**
   * Keeps a block where it is, or brings it into view with as little movement as it takes. The page never re-centres
   * something you can already see, and a long way is cut short: it jumps most of it and only the last bit moves.
   */
  const hold = useCallback((id: string | HTMLElement, goal: "stay" | "show", finalScale?: number) => {
    const view = scroller.current;
    const element = typeof id === "string" ? elements.current.get(id) : id;
    if (!view || !element) return;
    const turn = ++following.current;
    const edge = view.getBoundingClientRect().top;
    const place = () => element.getBoundingClientRect().top - edge;
    let from = place();
    const height = element.offsetHeight * (finalScale ?? element.getBoundingClientRect().height / element.offsetHeight);
    // The bar covers the bottom.
    const seen = view.clientHeight - 120;
    let to = from;
    if (goal === "show") {
      if (from < 16) to = from + height > seen * 0.6 && height > seen ? from : 24;
      else if (from + height > seen) to = Math.min(from, Math.max(24, seen - height));
    }
    if (Math.abs(to - from) > 160 && !finalScale) {
      view.scrollTop += from - to - Math.sign(from - to) * 90;
      from = place();
    }
    const start = performance.now();
    const length = calm() ? 0 : finalScale || goal === "stay" ? 300 : 200;
    const tick = (now: number) => {
      if (following.current !== turn) return;
      const part = length ? Math.min(1, (now - start) / length) : 1;
      const eased = 1 - (1 - part) ** 3;
      view.scrollTop += place() - (from + (to - from) * eased);
      // A little longer than the scale takes, so the last frame counts too.
      if (now - start < length + 40) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, []);

  // The field you're in lights its words on the page, and brings them into view if they're not.
  useEffect(() => {
    if (spot?.from !== "panel" || !selected) return;
    const block = elements.current.get(selected);
    const words = block?.querySelector<HTMLElement>(`[data-words="${spot.at}"]`) ?? block?.querySelector<HTMLElement>(`[data-picture="${spot.at}"]`);
    if (!words) return;
    words.dataset.lit = "";
    hold(words, "show");
    return () => {
      delete words.dataset.lit;
    };
  }, [spot, selected, hold]);

  /** Changes the page. `keep` stays put on the screen, and whatever changed around it fades in instead of flying past. */
  function rearrange(act: () => void, keep?: string) {
    const before = new Map([...elements.current].map(([id, element]) => [id, element.getBoundingClientRect().top]));
    following.current++;
    flushSync(act);
    const view = scroller.current!;
    const kept = keep && elements.current.get(keep);
    const frame = view.getBoundingClientRect();
    const was = keep ? before.get(keep) : undefined;
    // Only something you can see is worth keeping in place.
    if (kept && was !== undefined && was < frame.bottom && was + kept.offsetHeight * 0.3 > frame.top) view.scrollTop += kept.getBoundingClientRect().top - before.get(keep)!;
    if (calm()) return;
    const { top, bottom } = view.getBoundingClientRect();
    for (const [id, element] of elements.current) {
      const now = element.getBoundingClientRect();
      if (now.bottom < top || now.top > bottom || id === keep) continue;
      const was = before.get(id);
      if (was === undefined || Math.abs(was - now.top) > 1) element.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
    }
  }

  const focusBlock = (id?: string) => id && elements.current.get(id)?.focus({ preventScroll: true });

  function select(id?: string, goal?: "show" | "stay") {
    flushSync(() => setSelected(id));
    if (id) focusBlock(id);
    else (document.activeElement as HTMLElement | null)?.blur();
    if (id && goal) hold(id, goal);
  }

  function shift(id: string, by: -1 | 1) {
    const at = blocks.findIndex((block) => block.id === id);
    if (at + by < 0 || at + by >= blocks.length) return;
    // The block you're moving stays under your pointer, and its neighbour goes past.
    rearrange(() => move(id, at + by), id);
  }

  /** Undo and redo. A block that comes back is picked and brought into view, so you see what happened. */
  function travel(step: () => void) {
    const before = new Set(blocks.map((block) => block.id));
    rearrange(step, selected);
    const now = getPage().blocks;
    const back = now.filter((block) => !before.has(block.id));
    if (back.length === 1) select(back[0].id, "show");
    else if (selected && !now.some((block) => block.id === selected)) select(undefined);
  }

  function removeBlock(id: string, keys = false) {
    const at = blocks.findIndex((block) => block.id === id);
    const next = blocks[at + 1] ?? blocks[at - 1];
    rearrange(() => {
      remove(id);
      // With the mouse nothing is selected next, or a second click would remove that too.
      setSelected(keys ? next?.id : undefined);
    });
    if (keys) focusBlock(next?.id);
    setNotice({ id: Date.now(), text: `${kindOf(blocks[at].type).name} removed`, blocks: getPage().blocks });
  }

  function copyBlock(id: string) {
    let copy: string | undefined;
    rearrange(() => {
      copy = duplicate(id);
      setSelected(copy);
    });
    if (copy) {
      focusBlock(copy);
      hold(copy, "show");
    }
  }

  /** A new block takes its space, then its words and pictures come into focus. */
  function arrive(act: () => string) {
    let id = "";
    rearrange(() => {
      id = act();
      setSelected(undefined);
      setFar(false);
    });
    const element = elements.current.get(id);
    if (!element) return;
    hold(id, "show");
    if (calm()) return;
    element.getAnimations().forEach((animation) => animation.cancel());
    element.animate([{ height: 0, overflow: "clip" }, { height: `${element.offsetHeight}px`, overflow: "clip" }], { duration: 380, easing: glide });
    element.querySelectorAll("[data-words], [data-press], [data-picture] img").forEach((part, index) =>
      part.animate([{ opacity: 0, filter: `blur(${part.tagName === "IMG" ? 24 : 8}px)` }, { opacity: 1, filter: "blur(0)" }], {
        duration: part.tagName === "IMG" ? 900 : 420,
        delay: 160 + Math.min(index, 9) * 55,
        easing: "ease-out",
        fill: "backwards",
      }),
    );
  }

  /** Writing starts far enough back to watch. At the end it cuts to the top at full size, instead of travelling there. */
  function setWritingTo(next: boolean) {
    setTrying(undefined);
    setAdding(undefined);
    if (next || !getPage().blocks.length) return setWriting(next);
    const land = () => {
      flushSync(() => {
        setReady(false);
        setWriting(false);
      });
      scroller.current!.scrollTop = 0;
      setTimeout(() => setReady(true), 60);
    };
    if (calm()) return land();
    const out = site.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" });
    out.onfinish = () => {
      land();
      out.cancel();
      site.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out" });
    };
  }

  /** Picks the next blank, ready to type over. After the one you're in, then round again. */
  function nextBlank() {
    const all = [...site.current!.querySelectorAll<HTMLElement>("[data-block] [data-words]")].filter((words) => words.textContent!.match(blankIn));
    const here = document.activeElement;
    const words = all.find((one) => here && one !== here && here.compareDocumentPosition(one) & Node.DOCUMENT_POSITION_FOLLOWING && site.current!.contains(here)) ?? all[0];
    if (!words) return;
    flushSync(() => {
      setSelected(words.closest<HTMLElement>("[data-block]")!.dataset.block);
      setFar(false);
    });
    words.focus({ preventScroll: true });
    words.normalize();
    const text = words.firstChild as Text;
    const found = [...text.data.matchAll(blankIn)][0];
    getSelection()?.setBaseAndExtent(text, found.index, text, found.index + found[0].length);
    hold(words, "show");
  }

  function tryStart(key?: string) {
    setTrying(key);
    if (scroller.current) scroller.current.scrollTop = 0;
  }
  function keepStart(key: string) {
    const plan = starts.find((start) => start.key === key)!.plan();
    // The page is already standing there. It only becomes yours.
    flushSync(() => {
      begin(plan.about, plan.blocks);
      setTrying(undefined);
    });
    if (!countBlanks(plan.blocks)) return;
    nextBlank();
    bar.current?.say(`${plan.about.title} is ready to edit`);
  }

  function startAdding(at: number) {
    const last = blocks[at - 1]?.type;
    const missing = (["quote", "faq", "features", "story", "cta", "hero"] as const).find((type) => !blocks.some((block) => block.type === type));
    rearrange(() => {
      setFar(false);
      setSelected(undefined);
      setAdding({ at, type: missing ?? (last === "story" ? "quote" : "story") });
    });
    hold(ghost, "show");
  }
  function keepAdded(type = adding?.type) {
    if (!adding || !type) return;
    let id = "";
    // It's already standing there, so nothing moves. It only becomes real.
    flushSync(() => {
      id = insert(type, make(type, "").layout, adding.at);
      setAdding(undefined);
      setSelected(id);
    });
    const words = elements.current.get(id)?.querySelector<HTMLElement>("[data-words]");
    words?.focus({ preventScroll: true });
    if (words) getSelection()?.selectAllChildren(words);
    hold(id, "stay");
  }
  function stopAdding() {
    const at = adding?.at ?? 0;
    rearrange(() => setAdding(undefined), blocks[at - 1]?.id ?? blocks[at]?.id);
  }

  /** Deep structure needs room for its words. The page gives way, and what you're looking at stays level. */
  function sizePanel(next: number) {
    const wide = Math.round(Math.min(panelSizes.most, room.width - 420, Math.max(panelSizes.least, next)));
    const about = elements.current.get(selected ?? around ?? blocks[0]?.id);
    const from = about?.getBoundingClientRect().top ?? 0;
    following.current++;
    flushSync(() => setPanelWidth(wide));
    if (about) scroller.current!.scrollTop += about.getBoundingClientRect().top - from;
    localStorage.setItem(panelKey, String(wide));
  }
  function dragPanel(event: ReactPointerEvent) {
    event.preventDefault();
    const start = event.clientX;
    const from = panelWidth;
    // It follows the pointer exactly, so nothing eases until you let go.
    setReady(false);
    const onMove = (now: PointerEvent) => sizePanel(from + start - now.clientX);
    const stop = () => {
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", stop);
      removeEventListener("pointercancel", stop);
      setReady(true);
    };
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", stop);
    addEventListener("pointercancel", stop);
  }

  function showFields(next: boolean) {
    const middle = scroller.current!.getBoundingClientRect().top + room.height / 2;
    const about = selected ?? [...elements.current].find(([, element]) => element.getBoundingClientRect().bottom > middle)?.[0];
    setFields(next);
    try {
      localStorage.setItem(fieldsKey, next ? "open" : "closed");
    } catch {
      // Lasts until the tab closes.
    }
    if (about) hold(about, "stay");
  }

  function look(next: boolean, id = selected) {
    const middle = scroller.current!.getBoundingClientRect().top + room.height / 2;
    const centre = [...elements.current].find(([, element]) => element.getBoundingClientRect().bottom > middle)?.[0];
    setFar(next);
    setAdding(undefined);
    const about = id ?? centre;
    if (about) hold(about, "show", next ? away : near);
  }

  function resize(next: Width) {
    const edge = scroller.current!.getBoundingClientRect().top;
    const about = selected ?? [...elements.current].find(([, element]) => element.getBoundingClientRect().bottom > edge + 80)?.[0];
    const from = about ? elements.current.get(about)!.getBoundingClientRect().top : 0;
    flushSync(() => setWidth(next));
    if (!about) return;
    scroller.current!.scrollTop += elements.current.get(about)!.getBoundingClientRect().top - from;
    hold(about, "stay");
  }

  /** One press can mean three things. It's a drag once it moves, typing if it was on words, and picking the block if not. */
  function onPress(event: ReactPointerEvent) {
    const target = event.target as HTMLElement;
    if (event.button !== 0 || target.closest("[data-control]") || !target.closest("[data-canvas]")) return;
    following.current++;
    if (writing) return;
    const element = target.closest<HTMLElement>("[data-block]");
    if (empty) return void (element && trying && keepStart(trying));
    if (!element) return void (adding ? stopAdding() : select(undefined));
    const id = element.dataset.block!;
    if (id === ghost) return;
    // While a new block is being tried, a press elsewhere only puts it away. It doesn't also pick what's underneath.
    if (adding) return stopAdding();
    const words = far ? null : (target.closest<HTMLElement>("[data-words]") ?? target.closest("[data-press]")?.querySelector<HTMLElement>("[data-words]"));
    // Already typing here, so the mouse belongs to the text.
    if (words && words === document.activeElement) return;
    const { clientX: x, clientY: y } = event;
    const touch = event.pointerType === "touch";
    let moved = false;

    const onMove = (now: PointerEvent) => {
      if (moved || touch || Math.hypot(now.clientX - x, now.clientY - y) < 5) return;
      moved = true;
      stop();
      if (far) drag(id, x, y, now);
      else carry(id, now);
    };
    const onUp = () => {
      stop();
      if (moved) return;
      if (far) {
        select(id);
        return look(false, id);
      }
      flushSync(() => setSelected(id));
      if (!words) return focusBlock(id);
      words.focus({ preventScroll: true });
      const spot = document.caretPositionFromPoint?.(x, y);
      if (spot && words.contains(spot.offsetNode)) getSelection()?.collapse(spot.offsetNode, spot.offset);
      else {
        getSelection()?.selectAllChildren(words);
        getSelection()?.collapseToEnd();
      }
    };
    function stop() {
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", stop);
    }
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", stop);
  }

  /** Full size, the page stays exactly as it is. A small copy goes with you, and a line shows where it would land. */
  function carry(id: string, now: PointerEvent) {
    const view = scroller.current!;
    const from = blocks.findIndex((block) => block.id === id);
    const ids = blocks.map((block) => block.id);
    const pointer = { x: now.clientX, y: now.clientY };
    let to = from;
    let going = true;
    flushSync(() => {
      setAdding(undefined);
      setSelected(id);
      setCarrying({ id, to: from });
    });
    (document.activeElement as HTMLElement | null)?.blur();

    const frame = () => {
      if (!going) return;
      const edge = view.getBoundingClientRect();
      const up = edge.top + 80 - pointer.y;
      const down = pointer.y - (edge.bottom - 80);
      if (up > 0) view.scrollTop -= Math.min(20, up / 4);
      else if (down > 0) view.scrollTop += Math.min(20, down / 4);
      if (copy.current) copy.current.style.transform = `translate(${pointer.x + 14}px, ${pointer.y + 14}px)`;
      // Going a little way into a block is enough to pass it, or a tall one would take forever.
      const next = ids.filter((_, index) => {
        if (index === from) return false;
        const rect = elements.current.get(ids[index])!.getBoundingClientRect();
        const deep = Math.min(rect.height * 0.3, 120);
        return pointer.y > (index > from ? rect.top + deep : rect.bottom - deep);
      }).length;
      if (next !== to) {
        to = next;
        setCarrying({ id, to });
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);

    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    };
    const drop = (cancelled: boolean) => {
      going = false;
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onCancel);
      removeEventListener("blur", onCancel);
      removeEventListener("keydown", onKey, true);
      if (cancelled || to === from) {
        flushSync(() => setCarrying(undefined));
        return focusBlock(id);
      }
      // The block above the line stays put, so it lands right where the line was.
      const rest = ids.filter((one) => one !== id);
      rearrange(() => {
        setCarrying(undefined);
        move(id, to);
      }, rest[to - 1] ?? rest[to]);
      focusBlock(id);
      hold(id, "show");
    };
    const onUp = () => drop(false);
    const onCancel = () => drop(true);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      drop(true);
    };
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", onCancel);
    addEventListener("blur", onCancel);
    addEventListener("keydown", onKey, true);
  }

  /** From far away the blocks themselves move, because there's room to see all of it. The page steps back while you carry a block, so a tall one is small enough to place. */
  function drag(id: string, x: number, y: number, now: PointerEvent) {
    const view = scroller.current!;
    const sheet = site.current!;
    const element = elements.current.get(id)!;
    const ids = blocks.map((block) => block.id);
    const from = ids.indexOf(id);
    const tops = ids.map((one) => elements.current.get(one)!.offsetTop);
    const heights = ids.map((one) => elements.current.get(one)!.offsetHeight);
    const size = () => sheet.getBoundingClientRect().width / sheet.offsetWidth;
    const first = element.getBoundingClientRect();
    const grab = { x: (x - first.left) / size(), y: (y - first.top) / size() };
    const pointer = { x: now.clientX, y: now.clientY };
    const start = performance.now();
    let to = from;
    let going = true;

    flushSync(() => {
      setAdding(undefined);
      setSelected(id);
      setDragging(id);
    });
    (document.activeElement as HTMLElement | null)?.blur();

    const frame = (time: number) => {
      if (!going) return;
      const scaled = size();
      const edge = view.getBoundingClientRect();
      if (time - start < 320) {
        view.scrollTop += sheet.getBoundingClientRect().top + (tops[from] + grab.y) * scaled - pointer.y;
      } else {
        const up = edge.top + 72 - pointer.y;
        const down = pointer.y - (edge.bottom - 72);
        if (up > 0) view.scrollTop -= Math.min(16, up / 4);
        else if (down > 0) view.scrollTop += Math.min(16, down / 4);
      }
      const rect = sheet.getBoundingClientRect();
      const left = (pointer.x - rect.left) / scaled - grab.x;
      const top = (pointer.y - rect.top) / scaled - grab.y;
      element.style.transform = `translate(${left}px, ${top - tops[from]}px)`;

      // Where it would land, counted as if it had already left the page.
      let packed = tops[0];
      let next = 0;
      ids.forEach((_, index) => {
        if (index === from) return;
        if (packed + heights[index] / 2 < top) next++;
        packed += heights[index];
      });
      if (next !== to) {
        to = next;
        ids.forEach((one, index) => {
          if (index === from) return;
          const by = index > from && index <= to ? -heights[from] : index < from && index >= to ? heights[from] : 0;
          elements.current.get(one)!.style.transform = by ? `translateY(${by}px)` : "";
        });
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);

    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    };
    const drop = (cancelled: boolean) => {
      going = false;
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onCancel);
      removeEventListener("keydown", onKey, true);
      if (cancelled) {
        to = from;
        for (const one of ids) if (one !== id) elements.current.get(one)?.style.removeProperty("transform");
      }
      const others = heights.filter((_, index) => index !== from).slice(0, to);
      const landing = tops[0] + others.reduce((sum, height) => sum + height, 0) - tops[from];
      const settle = element.animate([{ transform: element.style.transform }, { transform: `translateY(${landing}px)` }], {
        duration: calm() ? 0 : 180,
        easing: glide,
        fill: "forwards",
      });
      settle.onfinish = () => {
        flushSync(() => {
          move(id, to);
          setDragging(undefined);
        });
        for (const one of ids) elements.current.get(one)?.style.removeProperty("transform");
        settle.cancel();
        focusBlock(id);
        hold(id, "show", far ? away : near);
      };
    };
    const onUp = () => drop(false);
    const onCancel = () => drop(true);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      drop(true);
    };
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", onCancel);
    addEventListener("keydown", onKey, true);
  }

  function onKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    if (event.defaultPrevented || event.isComposing || dragging || carrying || writing || target.closest?.("dialog, [aria-label='AI Marketer']")) return;
    const mod = event.metaKey || event.ctrlKey;
    const done = () => event.preventDefault();
    if (mod && event.key.toLowerCase() === "z") {
      done();
      travel(event.shiftKey ? redo : undo);
      return;
    }
    if (target.closest?.("[data-panel]") && event.key !== "Escape") return;
    if (event.key === "Escape") {
      if (adding) return done(), stopAdding();
      if (empty && trying) return done(), tryStart(undefined);
      // Out of the words, then out of the block.
      if (target.closest?.("[data-block], [data-panel]") && selected && target !== elements.current.get(selected)) return done(), focusBlock(selected);
      if (selected) return done(), select(undefined);
      if (far) return done(), look(false);
      return;
    }
    const words = target.closest?.<HTMLElement>("[data-words]");
    if (words) {
      if (event.key === "Enter" && !words.dataset.lines) {
        done();
        const all = [...words.closest("[data-block]")!.querySelectorAll<HTMLElement>("[data-words]")];
        const next = all[all.indexOf(words) + 1];
        if (!next) return focusBlock(selected);
        next.focus();
        getSelection()?.selectAllChildren(next);
        getSelection()?.collapseToEnd();
      }
      return;
    }
    const id = target.dataset?.block;
    const at = blocks.findIndex((block) => block.id === id);
    if (!id || at < 0) return;
    if (event.key === "Enter") {
      done();
      if (far) return select(id), look(false, id);
      flushSync(() => setSelected(id));
      const first = target.querySelector<HTMLElement>("[data-words]");
      first?.focus();
      if (first) getSelection()?.selectAllChildren(first);
      getSelection()?.collapseToEnd();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      done();
      const by = event.key === "ArrowUp" ? -1 : 1;
      if (event.altKey) shift(id, by);
      else if (blocks[at + by]) {
        select(blocks[at + by].id);
        hold(blocks[at + by].id, "show");
      }
    } else if (event.key === "Backspace" || event.key === "Delete") {
      done();
      removeBlock(id, true);
    } else if (mod && event.key.toLowerCase() === "d") {
      done();
      copyBlock(id);
    }
  }
  const latest = useRef(onKeyDown);
  useEffect(() => {
    latest.current = onKeyDown;
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => latest.current(event);
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, []);

  const quiet = Boolean(dragging || carrying || adding || writing || empty);
  const box = boxes.find((one) => one.id === selected);
  const at = blocks.findIndex((block) => block.id === selected);
  const edges = boxes.length === blocks.length && boxes.length ? [...boxes.map((one) => one.top), boxes.at(-1)!.top + boxes.at(-1)!.height] : [];

  const from = carrying ? blocks.findIndex((block) => block.id === carrying.id) : -1;
  const lands = carrying && carrying.to !== from ? (carrying.to > from ? carrying.to + 1 : carrying.to) : undefined;
  const line = lands === undefined ? undefined : edges[lands];
  const held = blocks[from];

  return (
    <AppShell>
      {/* Not in the stylesheet, because CSS modules rename it and then it matches nothing. */}
      <style>{"::highlight(aneka-blank) { background-color: #ffd23f73; }"}</style>
      <div className="relative flex min-h-0 grow flex-col overflow-clip">
        <header className="grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-fill-quaternary pr-2 pl-4">
          <div className="flex min-w-0 items-center gap-2 font-medium">
            <span className="text-text-secondary">Pages</span>
            <Icon name="chevron-right" size={14} className="text-text-tertiary" />
            <Icon name="document" className="text-blue-base" />
            <span>{about.title || (blocks.length ? "Untitled page" : "New page")}</span>
            <span className="truncate font-normal text-text-tertiary">
              {(about.title || blocks.length > 0) && workspace.domain + about.path}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Tool icon="undo" name="Undo" keys="⌘Z" off={!state.past.length} run={() => travel(undo)} />
            <Tool icon="redo" name="Redo" keys="⇧⌘Z" off={!state.future.length} run={() => travel(redo)} />
            <span aria-hidden className="mx-1.5 h-3 w-px bg-border-gray" />
            {widths.map(([key, label]) => (
              <Button key={key} mode={width === key ? "tertiary" : "ghost"} aria-pressed={width === key} onClick={() => resize(key)}>
                {label}
              </Button>
            ))}
          </div>
          <div className="flex items-center justify-end gap-2">
            <span aria-live="polite" className="mr-1 truncate text-text-tertiary tabular-nums">
              {state.saving ? "Saving" : state.savedAt ? `Saved ${clock(state.savedAt)}` : ""}
            </span>
            <Button mode={far ? "tertiary" : "ghost"} aria-pressed={far} disabled={!blocks.length || writing} start={<Icon name="layout-grid" />} onClick={() => look(!far)}>
              Arrange
            </Button>
            <Button mode={fields && !empty ? "tertiary" : "ghost"} aria-pressed={fields} disabled={empty} start={<Icon name="sliders" />} onClick={() => showFields(!fields)}>
              Fields
            </Button>
            <Button
              mode={live && !state.publishing ? "secondary" : "primary"}
              disabled={!blocks.length || writing}
              aria-disabled={live || state.publishing}
              onClick={() => {
                if (live) return;
                // A blank on the live site is the one mistake this page could make for you.
                if (blanks) return bar.current?.say("Not published yet");
                publish();
              }}
            >
              {state.publishing ? "Publishing" : live ? <PostStatus status="published" /> : state.live ? "Publish changes" : "Publish"}
            </Button>
          </div>
        </header>

        <div className="relative min-h-0 grow bg-bg-base" style={{ "--panel": `${panelWidth}px` } as CSSProperties}>
          <div
            ref={scroller}
            data-canvas
            data-ready={ready || undefined}
            onPointerDown={onPress}
            onWheel={() => following.current++}
            onScroll={(event) => {
              const { top, height } = event.currentTarget.getBoundingClientRect();
              const middle = top + height * 0.4;
              setAround([...elements.current].filter(([id]) => !id.startsWith("try-")).sort(([, a], [, z]) => a.offsetTop - z.offsetTop).findLast(([, element]) => element.getBoundingClientRect().top <= middle)?.[0]);
            }}
            onFocus={(event) => {
              const at = (event.target as HTMLElement).dataset.words;
              setSpot(at ? { at, from: "page" } : undefined);
            }}
            onBlur={() => setSpot((now) => (now?.from === "page" ? undefined : now))}
            // Stops the browser from picking up text, unless you're typing in it.
            onMouseDown={(event) => {
              const target = event.target as HTMLElement;
              if (target.closest("[data-control]") || target.closest("[data-words]") === document.activeElement) return;
              event.preventDefault();
            }}
            className={b.canvas}
            style={{ paddingRight: panel ? panelRoom : 0 }}
          >
            <div
              className={b.frame}
              data-far={far || Boolean(dragging) || undefined}
              data-dragging={Boolean(dragging) || undefined}
              data-trying={quiet || undefined}
              data-adding={Boolean(adding) || undefined}
              data-carrying={Boolean(carrying) || undefined}
              style={{ "--s": scale, "--w": pageWidth, "--h": tall } as CSSProperties}
            >
              <div ref={site} className={`${b.page} ${s.site} ${font}`}>
                <Fixed name="Header">
                  <SiteHeader />
                </Fixed>
                {empty && !trying && (
                  <div data-control className={b.empty}>
                    <div>
                      <p>This page is empty</p>
                      <p>Describe it below, or start from a page on the right.</p>
                      <Button start={<Icon name="plus" />} onClick={() => startAdding(0)}>
                        Add a block
                      </Button>
                    </div>
                  </div>
                )}
                {writing && !blocks.length && <div className={b.empty} />}
                {shown.map((block) => (
                  <section
                    key={block.id}
                    ref={(element) => {
                      if (element) elements.current.set(block.id, element);
                      else elements.current.delete(block.id);
                    }}
                    data-block={block.id}
                    data-on={block.id === selected || undefined}
                    data-held={block.id === dragging || undefined}
                    data-away={block.id === carrying?.id || undefined}
                    data-trial={block.id.startsWith("try-") || undefined}
                    tabIndex={block.id === ghost || block.id.startsWith("try-") ? -1 : 0}
                    aria-label={kindOf(block.type).name}
                    onFocus={(event) => {
                      if (event.target === event.currentTarget && event.target.matches(":focus-visible") && block.id !== selected) setSelected(block.id);
                    }}
                    onClick={block.id === ghost ? () => keepAdded() : undefined}
                    className={b.block}
                  >
                    <BlockOnSite block={block} live={block.id === selected && !far && !dragging && !carrying} onPicture={() => setPicking(block.id)} />
                  </section>
                ))}
                <Fixed name="Footer">
                  <SiteFooter />
                </Fixed>
              </div>

              <div className={b.layer}>
                {line !== undefined && <div className={b.line} style={{ "--top": line } as CSSProperties} />}
                {!quiet &&
                  edges.map((top, index) => (
                    <div key={index} data-control data-near={(at >= 0 && !far && index === at + 1) || undefined} className={b.edge} style={{ "--top": top } as CSSProperties}>
                      <button type="button" aria-label="Add a block here" onClick={() => startAdding(index)}>
                        <Icon name="plus" size={14} />
                        <span>Add block</span>
                      </button>
                    </div>
                  ))}
                {far &&
                  boxes.map((one) => {
                    const block = blocks.find(({ id }) => id === one.id);
                    return (
                      block && (
                        <span key={one.id} className={b.label} data-on={one.id === selected || undefined} style={{ "--top": one.top, "--tall": one.height } as CSSProperties}>
                          {kindOf(block.type).name}
                        </span>
                      )
                    );
                  })}
                {box && chosen && !quiet && !far && (
                  <div className={b.around} style={{ "--top": box.top, "--tall": box.height } as CSSProperties}>
                    <div role="toolbar" aria-label={kindOf(chosen.type).name} data-control className={b.pill}>
                      <span className="px-2 font-medium">{kindOf(chosen.type).name}</span>
                      <Tool icon="arrow-up" name="Move up" keys="⌥↑" off={at === 0} run={() => shift(chosen.id, -1)} />
                      <Tool icon="arrow-down" name="Move down" keys="⌥↓" off={at === blocks.length - 1} run={() => shift(chosen.id, 1)} />
                      <span aria-hidden className="mx-1 h-3 w-px bg-border-gray" />
                      <Tool icon="copy" name="Duplicate" keys="⌘D" run={() => copyBlock(chosen.id)} />
                      <Tool icon="trash" name="Remove" keys="⌫" off={blocks.length === 1} run={() => removeBlock(chosen.id)} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {blocks.length > 1 && !far && !writing && !adding && (
            <Outline blocks={blocks} here={selected ?? around ?? blocks[0].id} onGo={(id) => select(id, "show")} />
          )}

          {adding && (
            <AddPanel
              type={adding.type}
              after={blocks[adding.at - 1] && kindOf(blocks[adding.at - 1].type).name}
              onLook={(type) => {
                flushSync(() => setAdding({ ...adding, type }));
                // Its top edge stays where it is. Only move if hardly any of it can be seen.
                const rect = elements.current.get(ghost)!.getBoundingClientRect();
                const { bottom } = scroller.current!.getBoundingClientRect();
                if (bottom - rect.top < Math.min(rect.height, 260)) hold(ghost, "show");
              }}
              onAdd={keepAdded}
              onClose={stopAdding}
            />
          )}
          {empty && !adding && (
            <StartPanel trying={trying} onLook={tryStart} onKeep={keepStart} onDescribe={() => (tryStart(undefined), bar.current?.focus())} onClose={() => tryStart(undefined)} />
          )}
          {!adding && !empty && fields && (
            <SidePanel
              blocks={blocks}
              about={about}
              selected={chosen}
              spot={spot}
              writing={writing}
              onSpot={(id, at) => {
                if (at) setSelected(id);
                setSpot(at ? { at, from: "panel" } : undefined);
              }}
              onPicture={setPicking}
              onPick={(id) => {
                flushSync(() => setSelected(id));
                hold(id, "show");
              }}
              onMove={(id, to) => {
                rearrange(() => {
                  move(id, to);
                  setSelected(id);
                }, id);
                hold(id, "show");
              }}
              onAdd={() => startAdding(blocks.length)}
              onClose={() => showFields(false)}
            />
          )}
          {panel && (
            <div
              role="separator"
              aria-label="Panel width"
              aria-orientation="vertical"
              aria-valuemin={panelSizes.least}
              aria-valuemax={panelSizes.most}
              aria-valuenow={panelWidth}
              tabIndex={0}
              onPointerDown={dragPanel}
              onDoubleClick={() => sizePanel(panelSizes.usual)}
              onKeyDown={(event) => {
                const by = event.key === "ArrowLeft" ? 1 : event.key === "ArrowRight" ? -1 : 0;
                if (!by) return;
                event.preventDefault();
                sizePanel(panelWidth + by * (event.shiftKey ? 40 : 10));
              }}
              className={b.sizer}
            />
          )}

          <div className={`pointer-events-none absolute inset-x-0 bottom-5 z-20 flex flex-col items-center gap-2 px-6 ${b.dock}`} style={{ paddingRight: panel ? panelRoom + 24 : 24 }}>
            <div aria-live="polite">
              {notice?.blocks === blocks && (
                <div key={notice.id} className={`pointer-events-auto flex min-h-12 items-center gap-3 rounded-16 bg-bg-secondary py-2.5 pr-2.5 pl-4 shadow-menu ${b.arrive}`}>
                  {notice.text}
                  <Button
                    onClick={() => {
                      setNotice(undefined);
                      travel(undo);
                    }}
                  >
                    Undo
                  </Button>
                </div>
              )}
            </div>
            {!adding && (
              <PageBar
                ref={bar}
                // The examples keep still while you're working on something else.
                still={Boolean(selected)}
                blocks={blocks}
                blanks={blanks}
                onWriting={setWritingTo}
                onArrive={arrive}
                onChange={(act, id) => {
                  rearrange(() => {
                    act();
                    setSelected(id);
                  });
                  if (id) hold(id, "show");
                }}
                onUndo={() => travel(undo)}
                onBlank={nextBlank}
              />
            )}
          </div>

          {/* Not part of the design. */}
          <Button
            size="small"
            mode="dashed"
            className="absolute bottom-4 left-4 z-20 bg-bg-base"
            onClick={() => {
              setSelected(undefined);
              setAdding(undefined);
              setNotice(undefined);
              setTrying(undefined);
              bar.current?.clear();
              startAgain();
            }}
          >
            Start again
          </Button>
        </div>
      </div>

      {held && (
        <div ref={copy} aria-hidden className={b.copy} style={{ "--s": 240 / pageWidth, "--w": pageWidth } as CSSProperties}>
          <div className={b.copyFrame}>
            <div className={`${s.site} ${font}`}>
              <BlockOnSite block={held} />
            </div>
          </div>
          <p>{lands === undefined ? "Stays here" : carrying!.to === 0 ? "To the top" : `After ${kindOf(blocks.filter((block) => block !== held)[carrying!.to - 1].type).name.toLowerCase()}`}</p>
        </div>
      )}
      {picking && (
        <MediaPicker
          kind="image"
          onClose={() => setPicking(undefined)}
          onPick={([file]) => {
            if (file && getPage().blocks.some((block) => block.id === picking)) edit(picking, "picture", { id: file.id, src: file.src, alt: file.alt });
            setPicking(undefined);
          }}
        />
      )}
    </AppShell>
  );
}

function Tool({ icon, name, keys, off, on, run }: { icon: IconName; name: string; keys?: string; off?: boolean; on?: boolean; run: () => void }) {
  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={on}
      data-tip={name}
      data-keys={keys}
      // Not `disabled`: that would drop the focus when the last step is undone.
      aria-disabled={off || undefined}
      onClick={() => !off && run()}
      className="flex size-7 items-center justify-center rounded-8 text-text-primary hover:bg-bg-tertiary aria-disabled:pointer-events-none aria-disabled:text-text-quaternary aria-pressed:bg-control-selected"
    >
      <Icon name={icon} />
    </button>
  );
}

/** Part of the page, but not of this page. */
function Fixed({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className={b.fixed}>
      {children}
      <span>{name} · on every page</span>
    </div>
  );
}

/** Where you are on the page: a line for each block, and their names when you point at it. The same idea as Write's. */
function Outline({ blocks, here, onGo }: { blocks: Block[]; here: string; onGo: (id: string) => void }) {
  return (
    <nav aria-label="Blocks on this page" className={b.outline}>
      <div aria-hidden className={b.lines}>
        {blocks.map((block) => (
          <span key={block.id} data-here={block.id === here || undefined} />
        ))}
      </div>
      <div className={b.names}>
        {blocks.map((block) => (
          <button key={block.id} type="button" aria-current={block.id === here || undefined} onClick={() => onGo(block.id)}>
            {kindOf(block.type).name}
          </button>
        ))}
      </div>
    </nav>
  );
}
