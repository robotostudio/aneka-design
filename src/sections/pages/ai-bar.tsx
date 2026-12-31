"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import a from "@/sections/posts/ask/ask-bar.module.css";
import { Composer, type ComposerHandle } from "@/sections/posts/ask/composer";
import { kindOf, make, type Block } from "./blocks";
import { complete, newIdeas, pageIdeas, planFor, toneName, understand } from "./starts";
import { change, describe, getPage, move, place, remove } from "./store";

export type PageBarHandle = { focus: () => void; /** Forgets what was asked, and stops it. */ clear: () => void; /** Says something about the page, with what's still blank beside it. */ say: (text: string) => void };

type Turn = {
  doing?: string;
  /** Blocks so far, while a page is being written. */
  count?: [number, number];
  reply?: string;
  /** The page right after. Once someone changes it, Undo here would undo that instead. */
  after?: Block[];
  help?: boolean;
  /** Counts what's still blank, and takes you there. */
  fill?: boolean;
};

/**
 * The AI Marketer bar on a page. It's the shared one (`Composer`), with what a page needs around it: writing a whole
 * page block by block, and adding, moving, restyling or removing one.
 */
export function PageBar({
  ref,
  still,
  blocks,
  blanks,
  onWriting,
  onArrive,
  onChange,
  onUndo,
  onBlank,
}: {
  ref: Ref<PageBarHandle>;
  /** Stops the examples from changing. */
  still: boolean;
  blocks: Block[];
  /** What's left for the person to say. */
  blanks: number;
  onWriting: (writing: boolean) => void;
  /** Adds a block and plays its arrival. `act` returns its id. */
  onArrive: (act: () => string) => void;
  /** Changes the page and shows where. */
  onChange: (act: () => void, id?: string) => void;
  onUndo: () => void;
  onBlank: () => void;
}) {
  // Writing a page takes seconds, and the page changes under it. Always call the newest of these.
  const latest = useRef({ onWriting, onArrive, onChange });
  useEffect(() => {
    latest.current = { onWriting, onArrive, onChange };
  });
  const composer = useRef<ComposerHandle>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [turn, setTurn] = useState<Turn>();
  const [finished, setFinished] = useState<number>();
  const working = Boolean(turn?.doing);
  const blank = !blocks.length;
  const ideas = blank ? newIdeas : pageIdeas(blocks);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function finish(reply: string, more: Partial<Turn> = {}) {
    setTurn({ reply, ...more });
    setFinished(Date.now());
  }

  function build(ask: string) {
    const plan = planFor(ask);
    const what = `build ${Date.now()}`;
    const total = plan.blocks.length;
    latest.current.onWriting(true);
    setTurn({ doing: "Reading your request" });
    const later = (ms: number, run: () => void) => timers.current.push(setTimeout(run, ms));
    later(900, () => {
      // The title and URL land in the page's fields first, so you can see what it understood.
      describe(plan.about, what);
      setTurn({ doing: `Planning ${total} blocks` });
    });
    plan.blocks.forEach((block, index) =>
      later(1800 + index * 950, () => {
        setTurn({ doing: `Writing the ${kindOf(block.type).name.toLowerCase()}`, count: [index + 1, total] });
        latest.current.onArrive(() => place(block, getPage().blocks.length, what));
      }),
    );
    later(1800 + total * 950 + 250, () => {
      latest.current.onWriting(false);
      finish(`${plan.about.title} is ready to edit`, { after: getPage().blocks });
    });
  }

  function send(ask: string) {
    timers.current = [];
    if (blank) return build(ask);
    const command = understand(ask, blocks);
    if (!command) return setTurn({ reply: "On this page I can add, move, restyle or remove blocks.", help: true });
    if ("problem" in command) return setTurn({ reply: command.problem });
    setTurn({ doing: command.do === "add" ? `Writing the ${kindOf(command.type).name.toLowerCase()}` : "Changing the page" });
    timers.current.push(
      setTimeout(() => {
        // Someone may have changed the page in the meantime.
        const now = getPage().blocks;
        const name = "id" in command ? kindOf(now.find((one) => one.id === command.id)?.type ?? "hero").name : kindOf(command.type).name;
        if (command.do === "add") {
          const at = Math.min(command.at, now.length);
          latest.current.onArrive(() => place(make(command.type, ""), at));
          return finish(at ? `${name} added after ${kindOf(now[at - 1].type).name.toLowerCase()}` : `${name} added at the top`, { after: getPage().blocks });
        }
        if (command.do === "move") latest.current.onChange(() => move(command.id, command.to), command.id);
        else if (command.do === "remove") latest.current.onChange(() => remove(command.id));
        else latest.current.onChange(() => change(command.id, { tone: command.tone }), command.id);
        const said = command.do === "move" ? "moved" : command.do === "remove" ? "removed" : `now on ${toneName(command.tone)}`;
        if (getPage().blocks === now) return finish(`${name} is already there`);
        finish(`${name} ${said}`, { after: getPage().blocks });
      }, 900),
    );
  }

  function stop() {
    if (!working) return;
    timers.current.forEach(clearTimeout);
    latest.current.onWriting(false);
    const kept = turn?.count?.[0] ?? 0;
    // Every block that's arrived is whole, so there's no reason to throw them away.
    setTurn({ reply: kept ? `Stopped after ${kept} ${kept === 1 ? "block" : "blocks"}` : "Stopped", after: kept ? getPage().blocks : undefined });
  }
  const close = () => (working ? stop() : setTurn(undefined));

  useImperativeHandle(ref, () => ({ focus: () => composer.current?.focus(), clear: () => (stop(), setTurn(undefined)), say: (reply) => setTurn({ reply, fill: true }) }));

  const canUndo = turn?.after && turn.after === blocks;
  return (
    <Composer
      ref={composer}
      label={blank ? "Describe the page" : "Ask about this page"}
      open={Boolean(turn)}
      working={working}
      done={finished}
      ideas={ideas}
      complete={(text) => complete(text, ideas, blank)}
      iconFor={(ask) => (blank ? "document" : ask.startsWith("Move") ? "arrow-up" : ask.startsWith("Remove") ? "trash" : ask.startsWith("Make") ? "sliders" : "plus")}
      none={() => "Nothing found"}
      hears={newIdeas[0]}
      say={still ? "Ask AI Marketer" : undefined}
      onSend={send}
      onStop={stop}
      onClose={close}
    >
      {turn && (
        <div role="log" aria-label="AI Marketer" className="cursor-auto p-1.5">
          <div className="flex min-h-8 items-center gap-2 pl-2.5">
            {turn.doing ? (
              <p key={turn.doing} className={`grow ${a.shimmer}`}>
                {turn.doing}…
              </p>
            ) : (
              <p className={`grow ${a.arrive}`}>
                {turn.reply}
                {(turn.after || turn.fill) && blanks > 0 && <span className="text-text-secondary"> · {blanks === 1 ? "1 blank only you can fill" : `${blanks} blanks only you can fill`}</span>}
              </p>
            )}
            {turn.count && !turn.reply && (
              <span className="pr-2 text-text-tertiary tabular-nums">
                {turn.count[0]} of {turn.count[1]}
              </span>
            )}
            {!working && (
              <>
                {canUndo && (
                  <Button
                    mode="ghost"
                    onClick={() => {
                      setTurn(undefined);
                      onUndo();
                    }}
                  >
                    Undo
                  </Button>
                )}
                {(turn.after || turn.fill) && blanks > 0 && (
                  <Button mode="primary" onClick={onBlank}>
                    {canUndo || turn.fill ? "Fill in" : "Next blank"}
                  </Button>
                )}
                <button type="button" aria-label="Close" onClick={close} className="flex size-7 shrink-0 items-center justify-center rounded-8 text-text-tertiary hover:bg-bg-tertiary hover:text-text-primary">
                  <Icon name="close" size={14} />
                </button>
              </>
            )}
          </div>
          {turn.help && (
            <div className="flex flex-wrap gap-1.5 px-2.5 pt-1 pb-1.5">
              {ideas.slice(0, 3).map((idea) => (
                <Button key={idea} size="small" onClick={() => composer.current?.send(idea)}>
                  {idea}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </Composer>
  );
}
