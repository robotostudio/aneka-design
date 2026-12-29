"use client";

import { useEffect, useState } from "react";
import { DotField } from "./dot-field";
import { MediaCard, PostsCard, WriteCard } from "./panel-cards";
import s from "./sign-in.module.css";

const cards = [WriteCard, MediaCard, PostsCard];
/** Two of each, so a card can go round to the back of the line out of sight. */
const slots = [...cards, ...cards];
const STAY_MS = 5500;

/** Decorative, so it's hidden from screen readers. It rests while hovered. */
export function BrandPanel() {
  const [turn, setTurn] = useState(0);
  const [resting, setResting] = useState(false);

  useEffect(() => {
    if (resting || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setTurn(turn + 1), STAY_MS);
    return () => clearTimeout(timer);
  }, [turn, resting]);

  return (
    <div
      aria-hidden
      onMouseEnter={() => setResting(true)}
      onMouseLeave={() => setResting(false)}
      className="sticky top-0 hidden h-[calc(100dvh-var(--footer))] overflow-hidden border-l border-fill-quaternary bg-bg-secondary select-none lg:block"
    >
      <DotField />
      {slots.map((Card, slot) => {
        // -1 is the card on the left, 0 the middle, 1 the right. The rest are out of sight.
        const place = ((slot - turn + 3) % 6 + 6) % 6 - 3;
        const playing = place === 0 || place === -1;
        return (
          <div
            key={slot}
            className={`absolute top-1/2 left-1/2 -mt-42.5 -ml-58.75 h-85 w-117.5 rounded-12 bg-bg-base p-6 ${s.card} ${
              place === 0
                ? "z-10 shadow-[0_24px_64px_#00000066,0_0_0_1px_#d6d5d41f]"
                : "shadow-ring"
            }`}
            data-playing={playing}
            style={{
              transform: `translateX(${place * 429}px) scale(${place === 0 ? 1 : 0.706})`,
              opacity: Math.abs(place) > 1 ? 0 : 1,
            }}
          >
            <div
              className={`flex h-full flex-col justify-between ${s.cardContent} ${place === 0 ? "" : "opacity-50"}`}
            >
              {/* A new key once it's out of sight rewinds the card for its next turn. */}
              <Card key={playing ? "playing" : "waiting"} playing={playing} />
            </div>
          </div>
        );
      })}
      <div className="absolute inset-y-0 left-0 z-20 w-[clamp(0px,calc(50%-255px),90px)] bg-linear-to-r from-bg-secondary to-transparent" />
      <div className="absolute inset-y-0 right-0 z-20 w-[clamp(0px,calc(50%-255px),90px)] bg-linear-to-l from-bg-secondary to-transparent" />
    </div>
  );
}
