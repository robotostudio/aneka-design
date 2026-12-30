"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { usePosts } from "@/sections/posts/store";
import type { MediaItem } from "../store";
import { Picture } from "../tile";
import { suggestions } from "./plan";
import s from "../media.module.css";

const key = "aneka-media-suggestions-hidden";
function readHidden(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "[]");
  } catch {
    return [];
  }
}

/**
 * The next useful thing to do here: what you'd gain, and a button that does it. One at a time, so it never becomes a
 * to-do list. It comes from what's really there, so finishing one brings up the next, and the row goes when nothing's left.
 */
export function NextStep({ items, onAct }: { items: MediaItem[]; onAct: (ask: string) => void }) {
  const posts = usePosts();
  const [hidden, setHidden] = useState(readHidden);
  // Waits for the posts, or it would change its mind a moment after the page opens.
  const now = posts && suggestions(items, posts).find((one) => !hidden.includes(one.key));
  // Keeps its words while the row closes.
  const [kept, setKept] = useState(now);
  if (now && (now.key !== kept?.key || now.gain !== kept.gain || now.show.join() !== kept.show.join())) setKept(now);
  const shown = now ?? kept;

  function skip(one: string) {
    const next = [...hidden, one];
    setHidden(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      // It comes back on the next visit.
    }
  }

  return (
    <div className={s.step} data-open={now ? true : undefined} inert={!now}>
      <div className="min-h-0 overflow-hidden">
        {shown && (
          <section aria-label="Suggestion" className="m-px mb-4 flex h-14 items-center gap-3 rounded-12 pr-3 pl-3 shadow-ring">
            <div key={shown.key} className={`flex min-w-0 grow items-center gap-3 ${s.fade}`}>
              <span aria-hidden className="flex shrink-0 gap-1">
                {shown.show.slice(0, 4).map((id) => {
                  const item = items.find((one) => one.id === id);
                  return (
                    item && (
                      <span key={id} className="flex size-8 items-center justify-center overflow-hidden rounded-6 bg-bg-secondary">
                        <Picture item={item} small />
                      </span>
                    )
                  );
                })}
              </span>
              <p className="truncate font-medium">{shown.gain}</p>
            </div>
            <Button onClick={() => onAct(shown.ask)}>{shown.act}</Button>
            <button
              type="button"
              aria-label="Skip this suggestion"
              data-tip="Skip"
              onClick={() => skip(shown.key)}
              className="flex size-7 shrink-0 items-center justify-center rounded-8 text-[#75736f] hover:bg-bg-tertiary hover:text-text-primary"
            >
              <Icon name="close" />
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
