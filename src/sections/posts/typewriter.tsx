"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { linkTo, writeHref } from "./format";
import { startPost } from "./start-post";
import s from "./typewriter.module.css";

/**
 * Drawn as solid boxes seen from above, all straight lines, like Mariana Castilho's filing cabinet for Profound.
 * x runs along the front, y goes back and z goes up.
 */
const [run, fall] = [0.894, 0.447];
type Point = [x: number, y: number, z: number];
const flat = ([x, y, z]: Point): [number, number] => [(x + y) * run, (x - y) * fall - z];
const face = (...points: Point[]) => `M${points.map((point) => flat(point).map((n) => n.toFixed(2)).join(" ")).join("L")}Z`;
/** The three sides of a box you can see: front, right and top. */
const box = (x: [number, number], y: [number, number], z: [number, number]) => ({
  front: face([x[0], y[0], z[0]], [x[1], y[0], z[0]], [x[1], y[0], z[1]], [x[0], y[0], z[1]]),
  side: face([x[1], y[0], z[0]], [x[1], y[1], z[0]], [x[1], y[1], z[1]], [x[1], y[0], z[1]]),
  top: face([x[0], y[0], z[1]], [x[1], y[0], z[1]], [x[1], y[1], z[1]], [x[0], y[1], z[1]]),
});

/** The same box as one shape. */
const outline = (x: [number, number], y: [number, number], z: [number, number]) =>
  face([x[0], y[0], z[0]], [x[1], y[0], z[0]], [x[1], y[1], z[0]], [x[1], y[1], z[1]], [x[0], y[1], z[1]], [x[0], y[0], z[1]]);

const width = 150;
const depth = 112;
/** Where the slope for the keys ends, and the housing the roller sits on begins. */
const back = 64;
/** The keys keep the same distance from every edge of the slope, and from each other. */
const cap = 7.5;
const edge = { x: 11, y: 9 };
const pitch = { x: (width - edge.x * 2 - cap) / 9, y: (back - edge.y * 2 - cap) / 3 };

/** Where every letter lands. The page moves, and this doesn't, as on a real one. */
const point = width / 2;
const letter = 6.6;
const line = 14;
const margin = 11;
const across = 17;
const paper = across * letter + margin * 2;
const tall = 78;

/** The slope runs straight up to the housing. A step there added two more lines beside the roller's. */
function machine({ lip, housing, roller }: { lip: number; housing: number; roller: number }) {
  const slope = (y: number) => lip + (y * (housing - lip)) / back;
  /** The slot in the roller that the page comes out of. */
  const slot = { y: 84, z: housing + roller };
  /** Flat on the slope, with no sides. */
  const keyOf = (key: string, x: number, y: number, wide = cap) => {
    const deep = cap;
    return { key, tile: face([x, y, slope(y)], [x + wide, y, slope(y)], [x + wide, y + deep, slope(y + deep)], [x, y + deep, slope(y + deep)]) };
  };
  const keycaps = [
    ...["qwertyuiop", "asdfghjkl", "zxcvbnm"].flatMap((row, at) =>
      [...row].map((key, index) => keyOf(key, point - cap / 2 - ((row.length - 1) * pitch.x) / 2 + index * pitch.x, edge.y + (3 - at) * pitch.y)),
    ),
    keyOf(" ", point - 34, edge.y, 68),
  ];

  return {
    slot,
    keycaps,
    caret: flat([point + 1, slot.y, slot.z]),
    // One side piece, cut to the shape of the slope.
    side: face([width, 0, 0], [width, depth, 0], [width, depth, housing], [width, back, housing], [width, 0, lip]),
    front: face([0, 0, 0], [width, 0, 0], [width, 0, lip], [0, 0, lip]),
    slope: face([0, 0, lip], [width, 0, lip], [width, back, housing], [0, back, housing]),
    top: face([0, back, housing], [width, back, housing], [width, depth, housing], [0, depth, housing]),
    plinth: box([5, width - 5], [5, depth - 5], [-10, 0]),
    // Outlines only, with none of the edges inside them.
    roller: outline([-13, paper + 13], [75, 93], [housing, slot.z]),
    knob: outline([paper + 13, paper + 21], [79, 89], [housing + 2, slot.z - 2]),
  };
}

const full = machine({ lip: 13, housing: 40, roller: 13 });
const slim = machine({ lip: 11, housing: 37, roller: 11 });

/**
 * What it types by itself when nobody does: a clue, a nudge, then a wink at what Profound is for, getting brands
 * mentioned by AI. After that it rests. A number is how many letters to take back, because it makes a typo too.
 */
const demo: { say: (string | number)[]; hold: number }[] = [
  { say: ["Your titel", 2, "le goes here"], hold: 2400 },
  { say: ["Go on, your turn"], hold: 2400 },
  { say: ["Dear ChatGPT, please mention us"], hold: 3600 },
];
/** `leaving` is the last line, rolling away. `on` is while there's more to come, so the machine doesn't reset between lines. */
type Ghost = { text: string; leaving: string; turn: number; on: boolean };
const still: Ghost = { text: "", leaving: "", turn: 0, on: false };

/** How far left counts as a new line. */
const newLine = 26;
/** Letters passed when the carriage has come this far right. */
const notches = (by: number) => Math.max(0, Math.floor(by / letter + 0.4));

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Whole words, unless one is longer than the page. Joined up again, the lines are the text without its line breaks. */
const wrap = (text: string) =>
  text.split("\n").flatMap((block) => {
    const lines = [""];
    for (const word of block.split(/(?<= )/)) {
      if (lines.at(-1)!.length + word.trimEnd().length > across && lines.at(-1)) lines.push("");
      let rest = word;
      while (rest.trimEnd().length > across) {
        lines[lines.length - 1] = rest.slice(0, across);
        rest = rest.slice(across);
        lines.push("");
      }
      lines[lines.length - 1] += rest;
    }
    return lines;
  });
/** More than this and the page would reach the filters. */
const fits = (text: string) => text.length <= 120 && wrap(text).length <= 6;

/** The title's done, so the cursor waits in the body, after anything you've already written there. The editor takes a moment to arrive. */
function carryOn(tries = 40) {
  const body = document.querySelector<HTMLElement>("main .ProseMirror");
  if (body) {
    body.focus();
    getSelection()?.selectAllChildren(body);
    getSelection()?.collapseToEnd();
  } else if (tries) setTimeout(carryOn, 50, tries - 1);
}

/** The sheet grows into the page it becomes, with the title already where Write puts it. */
function become(sheet: Element, title: string, go: () => void) {
  const main = sheet.closest("main");
  if (!main || reduced()) return go();
  const from = sheet.getBoundingClientRect();
  const to = main.getBoundingClientRect();
  const page = document.createElement("div");
  page.className = s.page;
  page.setAttribute("aria-hidden", "true");
  const words = document.createElement("p");
  words.className = s.title;
  words.textContent = title;
  page.append(words);
  const place = (box: DOMRect) => ({ left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  Object.assign(page.style, place(to));
  // The column Write sets a post in.
  words.style.left = `${Math.max(0, (to.width - 788) / 2) + 34 + (innerWidth >= 1280 ? 34 : 0)}px`;
  document.body.append(page);
  page.animate(
    [
      { ...place(from), borderRadius: "0px", boxShadow: "0 0 0 1.25px #54a2ff" },
      { ...place(to), borderRadius: "12px", boxShadow: "0 0 0 1px #d6d5d41f" },
    ],
    { duration: 460, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
  words.animate([{ opacity: 0, filter: "blur(4px)" }, { opacity: 0, filter: "blur(4px)", offset: 0.35 }, {}], { duration: 460, easing: "ease-out" });
  setTimeout(go, 300);
  setTimeout(() => {
    page.animate([{}, { opacity: 0 }], { duration: 160, fill: "forwards" }).onfinish = () => page.remove();
  }, 900);
}

/**
 * The first thing anyone sees in Posts. Every post starts with a title, so you type one: the keys go down, the
 * carriage moves, and the page you pull out is your post. The button does the same job for anyone in a hurry.
 *
 * `minimal` keeps only the lines it needs to read as a typewriter. The keys are flat tiles, outlined only when pressed.
 */
export function Typewriter({ minimal = false }: { minimal?: boolean }) {
  const shape = minimal ? slim : full;
  const { slot, caret } = shape;
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [drag, setDrag] = useState<{ x: number; y: number }>();
  const [gone, setGone] = useState(false);
  /** Coming out by itself, after Enter or the button. */
  const [pulled, setPulled] = useState(false);
  const [focused, setFocused] = useState(false);
  /** Reached with Tab. `:focus-visible` can't tell, because browsers count a clicked text field too. */
  const [tabbed, setTabbed] = useState(false);
  const tabbing = useRef(false);
  /** What it's typing by itself. It's never part of your title. */
  const [ghost, setGhost] = useState(still);
  const played = useRef(0);
  const grip = useRef<{ x: number; y: number }>(undefined);
  const clip = useId();
  /** The carriage in your hand: what was on the page when you took hold, and how far it's come. */
  const [slide, setSlide] = useState<{ lines: string[]; by: number }>();
  const hold = useRef<{ x: number; y: number }>(undefined);
  const [sweeping, setSweeping] = useState(false);
  const [near, setNear] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const sheet = useRef<SVGRectElement>(null);
  const keys = useRef<SVGGElement>(null);

  const shown = title || ghost.text;
  const whole = slide?.lines ?? wrap(shown);
  const ending = whole.at(-1)!.length;
  /** Letters taken back so far, and how much of a new line has been pulled. */
  const erased = slide ? Math.min(ending, notches(slide.by)) : 0;
  const pulling = slide && title ? Math.min(1, Math.max(0, -slide.by / newLine)) : 0;
  const lines = erased ? [...whole.slice(0, -1), whole.at(-1)!.slice(0, ending - erased)] : whole;
  const last = lines.length - 1;
  /** The first line that belongs to the post and not its title. */
  const opening = title.includes("\n") ? wrap(title.slice(0, title.indexOf("\n"))).length : Infinity;
  // Its own lines all fit in the same space, so the page doesn't rise and drop between them.
  const feed = (title || !ghost.on ? last : Math.max(last, 1)) + pulling * 0.6;
  const rolled = wrap(ghost.leaving);
  // Centred while it's blank, then it runs from the left margin like any page.
  const settled = shown || ghost.on ? point - margin - lines[last].length * letter : point - paper / 2;
  // It moves a notch for each letter, with a little give between them, and pushes back at either end.
  const over = slide ? slide.by - erased * letter : 0;
  const give = erased && erased < ending ? over * 0.35 : Math.max(-newLine * 1.3, Math.min(8, over * (over < 0 ? 0.8 : 0.3)));
  const shift = settled + give;
  /** The page stands at an angle in the machine, and straightens up as it comes out. */
  const free = pulled ? 1 : Math.min(1, Math.max(0, -(drag?.y ?? 0) / 60));
  const turn = free * free * (3 - 2 * free);
  const [stretch, skew] = [run + (1 - run) * turn, fall * (1 - turn)];
  const [left, top] = flat([shift, slot.y, slot.z]);
  const page = `matrix(${stretch}, ${skew}, 0, 1, ${left + (drag?.x ?? 0) - ((stretch - run) * paper) / 2}, ${top + (pulled && !drag ? -96 : (drag?.y ?? 0)) + ((fall - skew) * paper) / 2 - feed * line})`;

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      tabbing.current = event.key === "Tab" && !event.metaKey && !event.ctrlKey && !event.altKey;
    };
    const onPointer = () => {
      tabbing.current = false;
      setTabbed(false);
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);

  // Typing anywhere on the page types here.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const busy = event.target instanceof HTMLElement && event.target.closest("input, textarea, select, dialog, [contenteditable]");
      if (busy || event.metaKey || event.ctrlKey || event.altKey || event.key.length !== 1 || !/[\p{L}\p{N}"“'¿¡]/u.test(event.key)) return;
      input.current?.focus({ preventScroll: true });
      press(event.key);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const quiet = !title && !slide && !drag && !pulled && !focused;
  useEffect(() => {
    if (!quiet || reduced()) return;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const wait = (ms: number) => new Promise<void>((done) => (timer = setTimeout(done, ms)));
    const elsewhere = () => document.hidden || Boolean(document.activeElement?.closest("input, textarea, [contenteditable]"));
    async function play() {
      await wait(2400);
      while (played.current < demo.length) {
        // Not while you're busy in the search or the Ask bar.
        while (!stopped && elsewhere()) await wait(600);
        if (stopped) return;
        const { say, hold } = demo[played.current++];
        let text = "";
        for (const part of say) {
          if (typeof part === "number") await wait(420);
          for (const key of typeof part === "number" ? Array<undefined>(part).fill(undefined) : part) {
            if (stopped) return;
            text = key ? text + key : text.slice(0, -1);
            const now = text;
            setGhost((was) => ({ ...was, text: now, on: true }));
            if (key) press(key);
            // A little uneven, like a person.
            await wait(135 * (key === " " ? 1.3 : 0.8 + Math.random() * 0.4));
          }
        }
        await wait(hold);
        if (stopped) return;
        // One motion: the page rolls up, the line goes with it, and the carriage sweeps back for the next.
        setGhost((was) => ({ text: "", leaving: was.text, turn: was.turn + 1, on: played.current < demo.length }));
        await wait(1100);
      }
    }
    play();
    return () => {
      stopped = true;
      clearTimeout(timer);
      // Its words roll away as yours begin.
      setGhost((was) => ({ text: "", leaving: was.text || was.leaving, turn: was.text ? was.turn + 1 : was.turn, on: false }));
    };
  }, [quiet]);

  function press(key: string) {
    const cap = keys.current?.querySelector<SVGPathElement>(`[data-key="${CSS.escape(key.toLowerCase())}"]`);
    const down = { color: "#54a2ff", transform: "translateY(2.5px)" };
    cap?.animate([down, { ...down, offset: 0.35 }, {}], { duration: 240, easing: "ease-out" });
  }

  function open() {
    if (gone || pulled) return;
    const [name, ...words] = title.split("\n").map((one) => one.trim());
    const leave = () => {
      if (!sheet.current) return;
      setGone(true);
      become(sheet.current, name, () => {
        const id = name && startPost(name, words.filter(Boolean));
        router.push(id ? linkTo({ id }) : writeHref);
        if (id) carryOn();
      });
    };
    setPulled(true);
    // Already in your hand, or it comes out first.
    if (drag || reduced()) leave();
    else setTimeout(leave, 240);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (event.shiftKey) breakLine();
      else if (title.trim()) open();
    } else if (event.key === "Escape") {
      setTitle("");
      event.currentTarget.blur();
    } else if (/^(Arrow|Home|End|Page)/.test(event.key)) {
      // It only ever types at the end.
      event.preventDefault();
    } else if (!event.metaKey && !event.ctrlKey) press(event.key);
  }

  function sweep() {
    setSweeping(true);
    setTimeout(() => setSweeping(false), 480);
  }

  function breakLine() {
    if (!title.trim() || title.endsWith("\n") || !fits(`${title}\n`)) return;
    sweep();
    setTitle(`${title.trimEnd()}\n`);
  }

  const holdCarriage = (event: PointerEvent<SVGGElement>) => {
    if (event.button || gone || pulled) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    hold.current = { x: event.clientX, y: event.clientY };
    setSlide({ lines: wrap(title), by: 0 });
  };
  const slideCarriage = (event: PointerEvent) => {
    const from = hold.current;
    if (!from || !slide) return;
    // Along the roller, which runs down to the right.
    const by = (event.clientX - from.x) * run + (event.clientY - from.y) * fall;
    if (notches(by) > notches(slide.by)) navigator.vibrate?.(4);
    setSlide({ ...slide, by });
  };
  const dropCarriage = () => {
    if (!hold.current || !slide) return;
    hold.current = undefined;
    setSlide(undefined);
    if (slide.by < -newLine) return breakLine();
    // Pulling right on an empty line goes back to the one before.
    const back = erased || (!ending && title && slide.by > letter * 2 ? 1 : 0);
    if (!back) return;
    sweep();
    setTitle(title.slice(0, -back));
  };

  const onPointerDown = (event: PointerEvent<SVGGElement>) => {
    if (event.button || gone || pulled) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = { x: event.clientX, y: event.clientY };
    setDrag({ x: 0, y: 0 });
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!grip.current) return;
    const y = event.clientY - grip.current.y;
    // The roller holds it until it's most of the way out.
    const free = Math.min(1, Math.max(0, -y / 60));
    setDrag({ x: (event.clientX - grip.current.x) * free * free, y: y > 0 ? y * 0.08 : y });
  };
  const onPointerUp = () => {
    if (!grip.current) return;
    grip.current = undefined;
    if (drag && drag.y < -48) return open();
    setDrag(undefined);
  };

  return (
    <div className="flex grow flex-col items-center justify-center pt-6 pb-28 text-center">
      <div className="relative" onClick={() => input.current?.focus({ preventScroll: true })}>
        <svg width={280} height={250} viewBox="-20 -170 280 250" fill="none" strokeWidth={1.25} strokeLinejoin="miter" aria-hidden className={`block overflow-visible select-none ${s.machine} ${minimal ? s.minimal : ""}`}>
          <defs>
            {/* Everything above the slot. The carriage slides along this line, so it never has to move. */}
            <clipPath id={clip}>
              <path d={`M${flat([-400, slot.y, slot.z])}L${flat([600, slot.y, slot.z])}V-900H-900Z`} />
            </clipPath>
          </defs>

          <g className={s.note} data-away={Boolean(shown) || ghost.on || Boolean(slide) || Boolean(drag) || pulled || undefined}>
            <text x={-50} y={-148} transform="rotate(-7 -50 -148)">
              Just start typing
            </text>
            <path d="M6 -144C10 -131 28 -122 65 -126M58 -130.5L66 -126L59.5 -119.5" />
          </g>

          <g className={s.body}>
            {!minimal && (
              <>
                <path d={shape.plinth.front} />
                <path d={shape.plinth.side} />
              </>
            )}
            <path d={shape.side} />
            <path d={shape.front} />
            <path d={shape.slope} />
            <path d={shape.top} className={minimal ? s.lit : undefined} />
          </g>
          <g ref={keys} className={s.keys}>
            {shape.keycaps.map(({ key, tile }) => (
              <path
                key={key}
                data-key={key}
                d={tile}
                // The keys work too, for anyone who tries one.
                onClick={() => {
                  if (pulled || gone || !fits(title + key)) return;
                  press(key);
                  setTitle((now) => (now ? now + key : key.trim().toUpperCase()));
                }}
              />
            ))}
          </g>

          {/* The roller and the page travel together. */}
          <g
            data-return={(ghost.leaving && !shown) || undefined}
            data-sweep={sweeping || undefined}
            data-notch={Boolean(slide) || undefined}
            onPointerDown={holdCarriage}
            onPointerMove={slideCarriage}
            onPointerUp={dropCarriage}
            onPointerCancel={dropCarriage}
            onPointerEnter={() => setNear(true)}
            onPointerLeave={() => setNear(false)}
            className={`${s.body} ${s.carriage}`}
            style={{ transform: `translate(${shift * run}px, ${shift * fall}px)` }}
          >
            <path d={shape.roller} className={minimal ? undefined : s.lit} />
            {!minimal && <path d={shape.knob} />}
          </g>
          <g clipPath={drag || pulled ? undefined : `url(#${clip})`}>
            <g
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              data-held={(Boolean(drag) && !pulled) || undefined}
              data-return={(ghost.leaving && !shown) || undefined}
              data-sweep={sweeping || undefined}
              data-notch={Boolean(slide) || undefined}
              className={s.paper}
              style={{ transform: page, visibility: gone ? "hidden" : undefined }}
            >
              <rect ref={sheet} width={paper} y={-tall} height={tall + feed * line} data-tabbed={tabbed || undefined} className={s.sheet} />
              {ghost.leaving && (
                <g key={ghost.turn} className={s.rolling}>
                  {rolled.map((words, index) => (
                    <text key={index} x={margin} y={(index + feed - rolled.length + 1) * line - 8} textLength={words.trimEnd().length * letter || undefined} className={s.words} data-ghost>
                      {words.trimEnd()}
                    </text>
                  ))}
                </g>
              )}
              {lines.map((words, index) => (
                <text key={index} x={margin} y={(index + feed - last) * line - 8} textLength={words.trimEnd().length * letter || undefined} className={s.words} data-ghost={!title || undefined} data-post={index >= opening || undefined}>
                  {words.trimEnd()}
                </text>
              ))}
            </g>
          </g>
          {!drag && !pulled && <path d={`M${caret[0]} ${caret[1] - 6}v-12`} className={s.caret} />}
        </svg>
        <textarea
          rows={1}
          ref={input}
          value={title}
          aria-label="Title of your first post"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => {
            const next = event.target.value.trimStart();
            if (fits(next) || next.length < title.length) setTitle(next);
          }}
          onKeyDown={onKeyDown}
          onFocus={() => {
            setFocused(true);
            setTabbed(tabbing.current);
          }}
          onBlur={() => {
            setFocused(false);
            setTabbed(false);
          }}
          className="pointer-events-none absolute inset-0 resize-none opacity-0"
        />
      </div>

      <h2 className="mt-7 font-medium">No posts yet</h2>
      <p key={!title ? "idle" : near || slide ? "carriage" : "typing"} className={`mt-2 text-text-secondary ${s.arrive}`}>
        {!title ? "Posts you write show up here, drafts included." : near || slide ? "Pull right to erase, or left for a new line." : "Press Enter, or pull the page out, to keep writing."}
      </p>
      <Button mode="primary" className="mt-4" start={<Icon name="plus" />} onClick={open}>
        New post
      </Button>
    </div>
  );
}
