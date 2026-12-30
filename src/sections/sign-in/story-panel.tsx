"use client";

import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icon";
import { FlickerField } from "./flicker-field";
import s from "./story.module.css";
import { body, story } from "./story-script";

/** The part of the editor's toolbar that fits. */
const tools: IconName[] = [
  "bold",
  "italic",
  "link",
  "bullet-list",
  "numbered-list",
  "blockquote",
  "image",
];

// The same sample photos Media uses, from Lorem Picsum.
const photo = (id: number, width: number, height: number) =>
  `https://picsum.photos/id/${id}/${width}/${height}`;
const cover = photo(637, 1176, 660);

/** From the real list, newest first. Ones with titles short enough to fit. */
const others = [
  { title: "What changed in December", by: "Priya Nair", when: "1h ago", image: photo(403, 132, 132), live: true },
  { title: "Meet the Lisbon team", by: "Jonas Weber", when: "2d ago", image: photo(164, 132, 132), live: true },
  { title: "Why we stopped counting seats", by: "Lena Fischer", when: "3d ago", image: photo(431, 132, 132), live: false },
  { title: "Writing for people who skim", by: "Amara Obi", when: "4d ago", image: photo(445, 132, 132), live: true },
];

function Status({ published }: { published: boolean }) {
  return (
    <span className="flex w-24 shrink-0 items-center gap-1.5 text-text-secondary">
      {/* The marks from the real posts list, split up so each part can draw itself. */}
      <svg aria-hidden viewBox="0 0 16 16" fill="none" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0">
        <circle cx={8} cy={8} r={6} strokeWidth={1.333} strokeDasharray="2 2.667" className={`stroke-text-secondary ${s.draftRing}`} data-gone={published} />
        <circle cx={8} cy={8} r={6} strokeWidth={1.5} pathLength={1} className={`stroke-green-base ${s.liveRing}`} data-drawn={published} />
        <circle cx={8} cy={8} r={6.75} className={`fill-green-base ${s.liveFill}`} data-drawn={published} />
        <path d="M4.8 8.25L7.05 10.5L11.2 5.7" strokeWidth={1.75} pathLength={1} className={`stroke-text-inverse ${s.liveCheck}`} data-drawn={published} />
      </svg>
      <span className="grid">
        <span className={`${s.word} col-start-1 row-start-1`} data-on={!published}>
          Draft
        </span>
        <span className={`${s.word} col-start-1 row-start-1`} data-on={published}>
          Published
        </span>
      </span>
    </span>
  );
}

/**
 * One page, one post. It's written, gets a picture, and folds up into the first
 * row of the posts list. Nothing changes size before that, the top edge never moves, and the picture and
 * title are the same ones throughout.
 *
 * Decorative, so it's hidden from screen readers. `quiet` lets it finish what
 * it's doing and then stop, so it doesn't pull the eye from a password.
 */
export function StoryPanel({ quiet }: { quiet: boolean }) {
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(false);
  const frame = story[at];
  const stopped = still || ((held || quiet) && !!frame.rest);

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setStill(query.matches);
      if (query.matches) setAt(story.length - 1);
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (stopped) return;
    const timer = setTimeout(() => setAt((at + 1) % story.length), frame.ms);
    return () => clearTimeout(timer);
  }, [at, frame.ms, stopped]);

  const { beat, title, body: typed, note, upload, listed, published } = frame;
  const writing = beat === "write" && note === "";

  return (
    <div
      aria-hidden
      className="sticky top-0 hidden h-[calc(100dvh-var(--footer))] overflow-hidden border-l border-fill-quaternary bg-bg-secondary select-none lg:block"
    >
      <FlickerField className={s.field} />
      <div className={`absolute top-1/2 left-1/2 -mt-50.5 h-101 w-110 -translate-x-1/2 ${s.stage}`}>
        <div
          data-story-card
          data-beat={beat}
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          className={`relative z-10 overflow-hidden rounded-12 bg-bg-base shadow-ring ${s.card}`}
        >
          <div className={`absolute inset-0 ${s.editor}`} data-on={!listed}>
            <div className="flex h-11 items-center border-b border-fill-quaternary pr-4 pl-2 text-text-secondary">
              {tools.map((tool) => (
                <span
                  key={tool}
                  data-on={tool === "image" && upload === 0}
                  className={`flex size-7 items-center justify-center rounded-8 ${s.tool} ${
                    tool === "bullet-list" || tool === "image" ? "ml-3" : ""
                  }`}
                >
                  <Icon name={tool} />
                </span>
              ))}
              <span className="ml-auto text-[12px] leading-4 text-text-tertiary tabular-nums">
                {note}
              </span>
            </div>
            <div className="px-6 pt-6">
              <p className="h-6 text-[18px] leading-6 font-semibold tracking-[-0.25px] whitespace-pre">
                {title || <span className="absolute text-[#676563]">Title</span>}
                {writing && !typed && <span className={s.caret} data-blink={!title} />}
              </p>
              <p className="mt-2 h-10 text-[14px] leading-5 text-text-secondary">
                {typed}
                {writing && typed && <span className={s.caret} />}
                {/* Holds the line breaks, so no word jumps to the next line mid-way. */}
                <span className="invisible">{body.slice(typed.length)}</span>
              </p>
            </div>
          </div>

          <div className={s.picture} data-state={upload === undefined ? "none" : listed ? "thumb" : "slot"}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              loading="lazy"
              src={cover}
              alt=""
              draggable={false}
              className={`size-full object-cover object-[72%_50%] ${s.photo}`}
              style={{
                filter: `blur(${Math.round((1 - (upload ?? 0)) * 14)}px)`,
                opacity: upload ? 0.25 + upload * 0.75 : 0,
              }}
            />
            <span className={`absolute inset-0 rounded-[inherit] border border-dashed border-fill-tertiary ${s.slot}`} data-filled={!!upload && upload > 0.15} />
          </div>

          <div className={`absolute inset-x-0 top-0 flex h-18 items-center gap-4 pr-4 pl-19 ${s.row}`} data-on={listed}>
            <div className="flex min-w-0 grow flex-col gap-1">
              <p className="truncate font-medium">How we price for teams</p>
              <p className="text-text-secondary">You · Just now</p>
            </div>
            <Status published={published} />
          </div>
        </div>

        {others.map((post, i) => (
          <div
            key={post.title}
            data-on={listed}
            style={{ "--i": i } as React.CSSProperties}
            // Solid underneath, so no dots show through the dimmed row.
            className={`bg-bg-secondary ${s.other}`}
          >
            <div
              className="flex h-18 items-center gap-4 px-4"
              style={{ opacity: [0.6, 0.4, 0.23, 0.1][i] }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" src={post.image} alt="" className="size-11 shrink-0 rounded-[10px] object-cover shadow-ring" />
              <div className="flex min-w-0 grow flex-col gap-1">
                <p className="truncate font-medium">{post.title}</p>
                <p className="text-text-secondary">
                  {post.by} · {post.when}
                </p>
              </div>
              <Status published={post.live} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
