"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import { useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import b from "@/sections/posts/ask/ask-bar.module.css";
import { Composer, type ComposerHandle, type Group } from "@/sections/posts/ask/composer";
import { setTitle } from "../details";
import { answerGap, completeFrom, ideasFor, offeredFor, paragraphs, understand, unsure, type Answer, type Range, type Skill } from "./edits";
import { canTakeBack, choose, clear, currentIn, editsIn, look, outcomeIn, read, suggest, takeBack } from "./suggestions";
import s from "./ai.module.css";

/** How changes are shown: marked up in the text, already made with a way to compare, or one at a time. */
export type AskView = "marks" | "clean" | "step";
export type BarHandle = { answerGap: () => void };

type Result = Answer & {
  id: number;
  skill?: Skill;
  ask: string;
  range?: Range;
  again: boolean;
  /** There's a different version to offer. */
  more: boolean;
};

const another = /\bagain\b|\banother\b|\bdifferent\b|\bstill\b|\beven\b|\btoo\b/i;

/**
 * The AI Marketer bar in a post. It's the one from Posts (`Composer`), with what a post needs around it: the words
 * you've selected, and going through the changes. Changes come back as suggestions, so nothing in the post moves
 * until you keep it. How they look, and how you go through them, is ours. We haven't seen Profound's.
 */
export function AiBar({
  ref,
  view,
  editor,
  blank,
  attached,
  onAttach,
}: {
  ref: Ref<BarHandle>;
  view: AskView;
  editor: Editor;
  blank: boolean;
  /** The request is about the selected words, not the whole post. */
  attached: boolean;
  onAttach: (attached: boolean) => void;
}) {
  const composer = useRef<ComposerHandle>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [doing, setDoing] = useState<string>();
  const [answer, setAnswer] = useState<Result>();
  const [before, setBefore] = useState(false);

  const { selected, waiting, current, place, undoable, outcome } = useEditorState({
    editor,
    selector: ({ editor: { state } }) => ({
      selected: state.selection.empty ? "" : state.doc.textBetween(state.selection.from, state.selection.to, " "),
      waiting: editsIn(state).map((edit) => edit.id),
      current: currentIn(state),
      // Its first place in the list, so the count doesn't shift as they go.
      place: (editsIn(state).find((edit) => edit.id === currentIn(state))?.order ?? 0) + 1,
      undoable: canTakeBack(state),
      outcome: outcomeIn(state),
    }),
  });
  const about = attached && selected ? selected : "";
  const working = doing !== undefined;
  const total = answer?.edits?.length ?? 0;
  const reviewing = total > 0 && waiting.length > 0;
  // Everything has been kept or discarded. It says so for a moment, with a way back.
  const settled = total > 0 && !waiting.length && undoable;
  const speaking = working || reviewing || settled || (!!answer && !answer.edits);
  const offered = useEditorState({
    editor,
    // Every skill reads the post, so this is what keeps the ideas true to it.
    selector: ({ editor: { state } }) => offeredFor(state.doc, blank, !!about),
    equalityFn: (one, other) => one.map(({ name }) => name).join() === other?.map(({ name }) => name).join(),
  });
  const ideas = ideasFor(offered, blank);
  const at = waiting.indexOf(current ?? "");

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (attached) composer.current?.focus();
  }, [attached]);
  useEffect(() => {
    if (!settled) return;
    const timer = setTimeout(() => {
      setAnswer(undefined);
      // Back to writing. Left in the bar, its ideas would open by themselves.
      const { activeElement } = document;
      if (activeElement instanceof HTMLTextAreaElement && composer.current?.bar?.contains(activeElement) && !activeElement.value) editor.view.focus();
    }, 5000);
    return () => clearTimeout(timer);
  }, [editor, settled]);
  // The text switches in the page, which is outside this component.
  useEffect(() => {
    const page = editor.view.dom.closest<HTMLElement>("[data-floats]");
    if (page) page.dataset.side = before && reviewing ? "before" : "after";
  }, [editor, before, reviewing]);
  useEffect(() => {
    if (current) show(`[data-edit="${current}"]`);
    function show(selector: string) {
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      editor.view.dom.querySelector(selector)?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    }
  }, [editor, current]);

  function work(skill: Skill | undefined, ask: string, range?: Range, again = false) {
    if (working) return;
    timers.current.forEach(clearTimeout);
    const doc = editor.state.doc;
    if (waiting.length) clear(editor);
    setBefore(false);
    setAnswer(undefined);
    const steps = again ? ["Trying another way"] : (skill?.steps ?? ["Thinking"]);
    if (skill && !blank) read(editor, paragraphs(doc, range).map(({ pos }) => pos));
    const finish = () => {
      setDoing(undefined);
      const now = editor.state.doc;
      // Written while it was thinking, so that range is out of date.
      const where = now.eq(doc) ? range : undefined;
      const next = skill ? skill.run(now, where, ask, again) : unsure;
      const other = skill && next.edits ? skill.run(now, where, ask, !again).edits : undefined;
      if (next.edits) {
        suggest(editor, next.edits, view === "step");
        if (view !== "step")
          requestAnimationFrame(() => {
            const first = editor.view.dom.querySelector("[data-edit]")?.getBoundingClientRect();
            const page = editor.view.dom.closest(".overflow-y-auto")?.getBoundingClientRect();
            // Stays put when it's already in sight.
            if (!first || !page || (first.top > page.top && first.bottom < page.bottom - 140)) return;
            const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
            editor.view.dom.querySelector("[data-edit]")?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
          });
      } else read(editor, []);
      // The highlight would sit on top of the marks. With nothing to mark, the words stay chosen for another go.
      if (range && next.edits) editor.commands.setTextSelection(editor.state.selection.to);
      if (next.edits) onAttach(false);
      setAnswer({ ...next, id: Date.now(), skill, ask, range: where, again, more: written(other) !== written(next.edits) });
    };
    setDoing(steps[0]);
    timers.current = [
      ...steps.slice(1).map((step, index) => setTimeout(() => setDoing(step), 1100 * (index + 1))),
      setTimeout(finish, 1100 * steps.length + 300),
    ];
  }

  function send(ask: string, chosen?: Skill) {
    const skill = chosen ?? understand(ask, blank);
    const { from, to } = editor.state.selection;
    // Asking for the same thing again, or for "another", means a different version of this one.
    if (reviewing && answer && !about && (skill ? skill === answer.skill : another.test(ask))) {
      if (answer.more) return work(answer.skill, answer.ask, answer.range, !answer.again);
      return setAnswer({ ...answer, text: "That’s the only version I have" });
    }
    work(skill, ask, about ? { from, to } : undefined);
  }

  useImperativeHandle(ref, () => ({ answerGap: () => work(answerGap, answerGap.ask) }));

  function stop() {
    timers.current.forEach(clearTimeout);
    read(editor, []);
    setDoing(undefined);
  }

  /** Leaves the bar for the post. */
  function leave() {
    setAnswer(undefined);
    onAttach(false);
    editor.view.focus();
  }

  const menuOf = (query: string): Group[] => [
    {
      options: offered
        .filter(({ name }) => name.includes(query))
        .map((skill) => ({
          key: skill.name,
          label: skill.name[0].toUpperCase() + skill.name.slice(1),
          about: skill.about,
          icon: <Icon name={skill.icon} />,
          pick: (field) => {
            // This one needs a subject, so it waits for you to finish the sentence.
            if (skill.name === "outline") return field.write(skill.ask);
            field.write("");
            send(skill.ask, skill);
          },
        })),
    },
  ];

  const step = (by: number) => look(editor, waiting[(at + by + waiting.length) % waiting.length]);
  const decide = (how: "keep" | "discard") => choose(editor, view === "step" && current ? [current] : waiting, how);

  /** With nothing typed, the keys are for the suggestions. Returns true for the ones it takes. */
  function onKey(event: KeyboardEvent, { text, menu }: { text: string; menu: boolean }) {
    if (menu || text) return false;
    const take = (act: () => void) => {
      event.preventDefault();
      act();
      return true;
    };
    if (event.key === "z" && (event.metaKey || event.ctrlKey) && !event.shiftKey && undoable && !working) return take(() => takeBack(editor));
    if (event.key === "Escape") {
      event.stopPropagation();
      if (working) return take(stop);
      return take(reviewing ? () => editor.view.focus() : leave);
    }
    if (!reviewing || working || about) return false;
    if (view === "step" && event.key === "ArrowDown") return take(() => step(1));
    if (view === "step" && event.key === "ArrowUp") return take(() => step(-1));
    // Not while held down, or clearing what you typed would discard one too.
    if (event.key === "Enter" && !event.shiftKey) return take(() => !event.repeat && decide("keep"));
    if (event.key === "Backspace") return take(() => !event.repeat && decide("discard"));
    return false;
  }

  const one = waiting.length === 1;
  return (
    <Composer
      ref={composer}
      label={blank ? "Describe a post to write" : "Describe a change"}
      open={speaking}
      working={working}
      done={answer?.id}
      ideas={ideas}
      complete={(text) => completeFrom(text, ideas)}
      iconFor={(ask) => understand(ask, blank)?.icon ?? "assistant"}
      menus={{ "/": menuOf, "+": () => menuOf("") }}
      none={() => "No skills found"}
      say={reviewing ? "Ask for something different" : undefined}
      quiet={reviewing}
      hears={blank ? "A post about moving a site without losing traffic" : "Make this shorter"}
      onSend={(ask) => send(ask)}
      onStop={stop}
      onKey={onKey}
      onFocus={() => !editor.state.selection.empty && onAttach(true)}
      chip={
        about && (
          <p className="mb-1.5 flex w-max max-w-full items-center gap-1 rounded-full bg-bg-tertiary pr-1 pl-2.5 text-[13px] leading-6">
            <span className="truncate">{about.length > 34 ? `${about.slice(0, 18).trim()}…${about.slice(-12).trim()}` : about}</span>
            <button
              type="button"
              aria-label="Use the whole post instead"
              onClick={() => {
                onAttach(false);
                editor.commands.setTextSelection(editor.state.selection.to);
                composer.current?.focus();
              }}
              className="flex size-5 shrink-0 items-center justify-center rounded-full text-text-tertiary hover:text-text-primary"
            >
              <Icon name="close" size={12} />
            </button>
          </p>
        )
      }
    >
      <div
        role="status"
        className="cursor-auto"
        // These buttons go once they're used, so the cursor stays where it was.
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => event.detail === 0 && composer.current?.focus()}
      >
            {working && (
              <p className="flex h-11 items-center px-4">
                <span key={doing} className={b.shimmer}>{doing}</span>
              </p>
            )}
            {!working && reviewing && answer && (
              <div className={`flex h-11 items-center gap-1 pr-2 pl-4 ${b.arrive}`}>
                {view === "step" && total > 1 ? (
                  <>
                    <p className="shrink-0 tabular-nums">
                      {place} of {total}
                    </p>
                    <div className="flex">
                      <IconButton label="Previous" tip="Previous" keys="↑" icon="chevron-down" flip onClick={() => step(-1)} />
                      <IconButton label="Next" tip="Next" keys="↓" icon="chevron-down" onClick={() => step(1)} />
                    </div>
                  </>
                ) : (
                  <p className="min-w-0 truncate tabular-nums">
                    {waiting.length === total ? answer.text : `${waiting.length} left`}
                    {view === "marks" && waiting.length === total && total > 1 && <span className="text-text-tertiary"> · {total} changes</span>}
                  </p>
                )}
                {answer.more && waiting.length === total && (
                  <IconButton
                    label="Try again"
                    tip="Try again"
                    icon="refresh-clockwise"
                    onClick={() => {
                      work(answer.skill, answer.ask, answer.range, !answer.again);
                    }}
                  />
                )}
                <div className="grow" />
                {view === "clean" && answer.skill?.name !== "outline" && (
                  <div role="group" aria-label="Compare" className="mr-1 flex h-7 rounded-8 bg-bg-tertiary p-0.5">
                    {[true, false].map((side) => (
                      <button
                        key={String(side)}
                        type="button"
                        aria-pressed={before === side}
                        onClick={() => setBefore(side)}
                        className="rounded-6 px-2 font-medium text-text-tertiary hover:text-text-primary aria-pressed:bg-control-selected aria-pressed:text-text-primary"
                      >
                        {side ? "Before" : "After"}
                      </button>
                    ))}
                  </div>
                )}
                {view === "step" && !one && (
                  <Button mode="ghost" onClick={() => choose(editor, waiting, "keep")}>
                    Keep all
                  </Button>
                )}
                <Button mode="ghost" onClick={() => decide("discard")}>
                  {view === "marks" && !one ? "Discard all" : "Discard"}
                  {view === "step" && <Key>⌫</Key>}
                </Button>
                <Button mode="primary" onClick={() => decide("keep")}>
                  {view === "marks" && !one ? "Keep all" : "Keep"}
                  <Key>↵</Key>
                </Button>
              </div>
            )}
            {!working && settled && (
              <div className={`flex h-11 items-center gap-1 pr-2 pl-4 ${b.arrive}`}>
                <p className="grow text-text-secondary tabular-nums">{outcome}</p>
                <Button mode="ghost" onClick={() => takeBack(editor)}>
                  Undo
                </Button>
              </div>
            )}
            {!working && answer && !answer.edits && (
              <div className={`p-1.5 ${b.arrive}`}>
                <div className="flex min-h-8 items-center gap-2 pl-2.5">
                  <p className="grow text-text-secondary">{answer.text}</p>
                  <button type="button" aria-label="Close" onClick={leave} className="flex size-7 items-center justify-center rounded-8 text-text-tertiary hover:bg-bg-tertiary hover:text-text-primary">
                    <Icon name="close" size={14} />
                  </button>
                </div>
                {answer.titles?.map((title) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => {
                      setTitle(editor, title);
                      leave();
                    }}
                    className="block h-8.5 w-full truncate rounded-8 px-2.5 text-left font-medium hover:bg-bg-tertiary"
                  >
                    {title}
                  </button>
                ))}
                {answer.help && (
                  <div className="flex flex-wrap gap-1.5 px-2.5 pt-1 pb-1.5">
                    {offered.map((skill) => (
                        <Button key={skill.name} size="small" onClick={() => send(skill.ask, skill)}>
                          {skill.ask}
                        </Button>
                    ))}
                  </div>
                )}
              </div>
            )}
      </div>
    </Composer>
  );
}

/** What a set of suggestions would write, to tell two versions apart. */
const written = (edits: Answer["edits"]) => JSON.stringify(edits?.map(({ hunks, blocks }) => [hunks, blocks]));

function Key({ children }: { children: string }) {
  return (
    <kbd aria-hidden className={`font-sans font-normal opacity-60 ${s.key}`}>
      {children}
    </kbd>
  );
}

function IconButton({ label, tip, keys, icon, flip, onClick }: { label: string; tip: string; keys?: string; icon: "chevron-down" | "refresh-clockwise"; flip?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tip={tip}
      data-keys={keys}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="flex size-7 items-center justify-center rounded-8 text-text-tertiary hover:bg-bg-tertiary hover:text-text-primary"
    >
      <Icon name={icon} size={14} className={flip ? "rotate-180" : ""} />
    </button>
  );
}
