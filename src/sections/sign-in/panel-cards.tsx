"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/components/icon";
import s from "./sign-in.module.css";

type CardProps = { playing: boolean };

function Caption({ children }: { children: ReactNode }) {
  return <p className="text-[15px] leading-5">{children}</p>;
}

/** Counts up through the text, one letter at a time. */
function useTyped(text: string, playing: boolean, delay: number) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!playing || count >= text.length) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const skip = setTimeout(() => setCount(text.length));
      return () => clearTimeout(skip);
    }
    const pause = count === 0 ? delay : text[count - 1] === " " ? 50 : 28;
    const timer = setTimeout(() => setCount(count + 1), pause);
    return () => clearTimeout(timer);
  }, [text, playing, delay, count]);
  return count;
}

export function WriteCard({ playing }: CardProps) {
  const title = "How we price for teams";
  const body = "Every plan has unlimited editors. You pay for sites, not people.";
  const titleCount = useTyped(title, playing, 900);
  const titleDone = titleCount === title.length;
  const bodyCount = useTyped(body, playing && titleDone, 200);
  const done = bodyCount === body.length;
  const caret = <span className={`-mr-0.5 inline-block h-[1.1em] w-0.5 bg-blue-base align-text-bottom ${done ? s.caret : ""}`} />;
  return (
    <>
      <div className="flex h-6 items-center gap-2 font-medium">
        <Icon name="content" className="text-blue-base" />
        {titleDone ? title : "Untitled post"}
        <span className={`ml-auto flex items-center gap-1.5 font-normal text-text-secondary transition-opacity duration-300 ${done ? "" : "opacity-0"}`}>
          <Icon name="check" className="text-green-base" />
          Saved
        </span>
      </div>
      <div className="flex flex-col gap-3">
        <p className="text-[28px] leading-9 font-semibold tracking-[-0.02em]">
          {title.slice(0, titleCount)}
          {!titleDone && caret}
          <span className="invisible">{title.slice(titleCount)}</span>
        </p>
        <p className="text-[15px] leading-6.5 text-text-secondary">
          {body.slice(0, bodyCount)}
          {titleDone && caret}
          <span className="invisible">{body.slice(bodyCount)}</span>
        </p>
      </div>
      <Caption>Write it, and it saves itself</Caption>
    </>
  );
}

const thumb = "absolute inset-0 size-full";

function Hills() {
  return (
    <svg viewBox="0 0 132 96" preserveAspectRatio="xMidYMid slice" className={thumb}>
      <rect width="132" height="96" fill="#2b3a52" />
      <circle cx="94" cy="36" r="13" fill="#f0b775" />
      <path d="M0 66C24 44 44 44 66 60S108 72 132 50V96H0Z" fill="#1e2b40" />
      <path d="M0 82C32 62 62 74 84 80S118 82 132 74V96H0Z" fill="#141d2c" />
    </svg>
  );
}

function PricingShot() {
  return (
    <svg viewBox="0 0 132 96" preserveAspectRatio="xMidYMid slice" className={thumb}>
      <rect width="132" height="96" fill="#e9e6e1" />
      <rect x="16" y="28" width="30" height="42" rx="3" fill="#fff" />
      <rect x="51" y="22" width="30" height="54" rx="3" fill="#1e1d1c" />
      <rect x="86" y="28" width="30" height="42" rx="3" fill="#fff" />
      <path d="M21 36H35M56 31H70M91 36H105" stroke="#898784" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Rooftops() {
  return (
    <svg viewBox="0 0 132 96" preserveAspectRatio="xMidYMid slice" className={thumb}>
      <rect width="132" height="96" fill="#b9745a" />
      <path d="M0 58L22 40L44 58V96H0Z" fill="#e8d3bd" />
      <path d="M38 66L66 44L94 66V96H38Z" fill="#6d3b31" />
      <path d="M86 56L110 36L134 56V96H86Z" fill="#f1e3d2" />
      <path d="M60 76H72V96H60ZM12 68H20V78H12ZM104 66H114V78H104Z" fill="#2f1b1a" />
    </svg>
  );
}

function File({ name, detail, children }: { name: string; detail: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 grow basis-0">
      <div className="relative h-24 overflow-hidden rounded-8 bg-bg-tertiary">{children}</div>
      <p className="mt-2 truncate text-[12px] leading-4">{name}</p>
      <p className="text-[12px] leading-4 text-text-secondary">{detail}</p>
    </div>
  );
}

export function MediaCard() {
  return (
    <>
      <div className="flex h-6 items-center gap-2 font-medium">
        <Icon name="image" className="text-amber-base" />
        Media
      </div>
      <div className="flex gap-3">
        <File
          name="office-lisbon.jpg"
          detail={
            <span className="grid">
              <span className={`col-start-1 row-start-1 ${s.uploading}`}>Uploading</span>
              <span className={`col-start-1 row-start-1 ${s.uploaded}`}>3000 × 2000</span>
            </span>
          }
        >
          <div className={`absolute inset-x-4 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-bg-quaternary ${s.uploading}`}>
            <div className={`size-full rounded-full bg-control-primary ${s.progress}`} />
          </div>
          <div className={`absolute inset-0 ${s.uploaded}`}>
            <Rooftops />
          </div>
        </File>
        <File name="pricing-hero.png" detail="2400 × 1260">
          <PricingShot />
        </File>
        <File name="team-offsite.jpg" detail="4000 × 3000">
          <Hills />
        </File>
      </div>
      <Caption>Drop in photos and video</Caption>
    </>
  );
}

const rows = [
  { title: "What changed in December", who: "PN", when: "1h ago" },
  { title: "A guide to onboarding", who: "JW", when: "3h ago" },
  { title: "Meet the Lisbon team", who: "AO", when: "1d ago" },
];

function PostRow({ title, who, when }: (typeof rows)[number]) {
  return (
    <div className="flex h-11 items-center gap-3 border-t border-border-gray">
      <span className="min-w-0 grow truncate font-medium">{title}</span>
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-bg-quaternary text-[9px] font-medium text-text-secondary">
        {who}
      </span>
      <span className="w-14 shrink-0 text-right text-text-secondary">{when}</span>
    </div>
  );
}

export function PostsCard() {
  return (
    <>
      <div className="flex h-6 items-center gap-2 font-medium">
        <Icon name="list" className="text-green-base" />
        Posts
      </div>
      <div className="h-44 overflow-hidden">
        <div className={`h-11 overflow-hidden ${s.newRow}`}>
          <PostRow title="How we price for teams" who="MC" when="Just now" />
        </div>
        {rows.map((row) => (
          <PostRow key={row.title} {...row} />
        ))}
      </div>
      <Caption>See what everyone is working on</Caption>
    </>
  );
}
