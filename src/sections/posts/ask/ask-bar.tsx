"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { linkTo, nameOf } from "../format";
import { setMaking, takeBack, usePosts, type Post } from "../store";
import { canPublish, goLive, undoLive, urlOf, type Before } from "./publish";
import { plan, skills, type Reply } from "./scenarios";
import { complete, ideas, Mini, Rest, send as travel, Suggestions, Try, useTries, type Row } from "./suggestions";
import s from "./ask-bar.module.css";
import c from "./suggestions.module.css";
import g from "./glow.module.css";

const hints = ["Ask AI Marketer…", "Type / for skills…", "Type @ for posts…"];
/** How much text fits beside the buttons before it needs its own line. */
const oneLine = { profound: 370, suggest: 450 };

type Turn = { id: number; ask: string; doing?: string; reply?: Reply; stopped?: string; publish?: Publishing };
/** Nothing goes live until you say so. */
type Publishing = { stage: "asking" | "busy" | "live" | "undone" | "cancelled"; before?: Before };
type Option = { key: string; label: string; about?: string; icon: ReactNode; pick: () => void };
type Open = { kind: "/" | "@" | "+"; at: number };

let pen: CanvasRenderingContext2D | null | undefined;
function widthOf(text: string, field: HTMLElement) {
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return 0;
  pen.font = getComputedStyle(field).font;
  return pen.measureText(text).width;
}

function Thumb({ post }: { post: Post }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-6 bg-bg-primary shadow-ring">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {post.cover ? <img src={post.cover} alt="" className="size-full object-cover" /> : <Icon name="content" className="text-text-tertiary" />}
    </span>
  );
}

function Publish({ post, state, held, onPublish, onStage, onReveal }: { post?: Post; state: Publishing; held: boolean; onPublish: () => void; onStage: (next: Publishing) => void; onReveal?: (id: string) => void }) {
  const [copied, setCopied] = useState(false);
  const { stage, before } = state;
  if (!post || post.trashed) return <p className="text-text-tertiary">This post is in Trash now.</p>;
  const edits = (before?.post ?? post).status === "published";
  const asking = stage === "asking" || stage === "busy";
  const says =
    stage === "live"
      ? edits ? "Your edits are live." : "It’s live."
      : stage === "undone"
        ? edits ? "Undone. Readers see the version before your edits." : "Undone. It’s a draft again."
        : stage === "cancelled"
          ? "OK. Nothing went live."
          : `${edits ? "Publish your edits? Readers still see the version before them." : "Ready to publish? It goes live straight away, for everyone."}${post.cover ? "" : " It has no cover."}`;
  return (
    <div className={`flex flex-col gap-2 ${s.arrive}`}>
      <p key={says} className={`text-[14px] leading-5.5 ${s.arrive}`}>
        {says}
      </p>
      {stage !== "cancelled" && (
        <Link href={linkTo(post)} prefetch={false} className="-mx-2 flex items-center gap-3 rounded-8 p-2 outline-none hover:bg-bg-tertiary focus-visible:bg-bg-tertiary">
          <Thumb post={post} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{nameOf(post)}</span>
            <span className="block truncate text-text-secondary">{urlOf(post)}</span>
          </span>
        </Link>
      )}
      {asking && (
        <div className="flex h-7 items-center gap-1.5">
          <Button mode="primary" disabled={held} onClick={onPublish}>
            {stage === "busy" ? "Publishing" : edits ? "Publish edits" : "Publish"}
          </Button>
          {stage === "asking" && (
            <Button mode="ghost" onClick={() => onStage({ stage: "cancelled" })}>
              Not now
            </Button>
          )}
        </div>
      )}
      {stage === "live" && (
        <div className="flex h-6 items-center gap-1.5">
          <Button
            size="small"
            mode="tertiary"
            onClick={() => {
              navigator.clipboard.writeText(`https://${urlOf(post)}`).catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </Button>
          {onReveal && (
            <Button size="small" mode="tertiary" onClick={() => onReveal(post.id)}>
              Show in list
            </Button>
          )}
          <Button
            size="small"
            mode="tertiary"
            disabled={held}
            onClick={() => {
              if (before) undoLive(before, post);
              onStage({ stage: "undone", before });
            }}
          >
            Undo
          </Button>
        </div>
      )}
    </div>
  );
}

function Answer({ turn, posts, onAsk, onReveal }: { turn: Turn; posts: Post[]; onAsk: (ask: string) => void; onReveal?: (id: string) => void }) {
  const { reply } = turn;
  if (turn.stopped) return <p className="text-text-tertiary">{turn.stopped}</p>;
  if (!reply) return <p className={s.shimmer}>{turn.doing}</p>;
  const made = reply.made && posts.find((post) => post.id === reply.made);
  return (
    <div className={`flex flex-col gap-2 ${s.arrive}`}>
      <p className="text-[14px] leading-5.5">{reply.text}</p>
      {reply.results && (
        <ul className="-mx-2">
          {reply.results.map(({ id, note }) => {
            const post = posts.find((one) => one.id === id && !one.trashed);
            if (!post) return null;
            return (
              <li key={id}>
                <Link href={linkTo(post)} prefetch={false} className="flex items-center gap-3 rounded-8 p-2 outline-none hover:bg-bg-tertiary focus-visible:bg-bg-tertiary">
                  <Thumb post={post} />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{nameOf(post)}</span>
                    <span className="block truncate text-text-secondary">{note}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {made && (
        <div className="flex h-6 items-center gap-1.5">
          {made.trashed ? (
            <span className="text-text-tertiary">Moved to Trash</span>
          ) : (
            <>
              {onReveal && (
                <Button size="small" mode="tertiary" onClick={() => onReveal(made.id)}>
                  Show in list
                </Button>
              )}
              <Button size="small" mode="tertiary" onClick={() => takeBack(made.id, true)}>
                Undo
              </Button>
            </>
          )}
        </div>
      )}
      {reply.choices && (
        <div className="flex flex-col items-start gap-1.5">
          {reply.choices.map((choice) => (
            <Button key={choice} className="max-w-full" onClick={() => onAsk(choice)}>
              <span className="truncate">{choice.replace(/@$/, "a post")}</span>
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Profound's "Ask AI Marketer" bar, measured from Artifacts: the bar, its menus, and how it grows as you type.
 * What happens after sending is ours. We haven't seen theirs.
 *
 * `suggest` is the version after Cosmos's search: it offers things to ask, in the field and in a panel above it.
 */
export function AskBar({ suggest = false, onReveal }: { suggest?: boolean; onReveal?: (id: string) => void }) {
  const id = useId();
  const posts = usePosts() ?? [];
  const latest = useRef(posts);
  useEffect(() => {
    latest.current = posts;
  });

  const [text, setText] = useState("");
  const [wrapped, setWrapped] = useState(false);
  const [hint, setHint] = useState(0);
  const [menu, setMenu] = useState<Open>();
  const [active, setActive] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [focused, setFocused] = useState(false);
  const fits = oneLine[suggest ? "suggest" : "profound"];
  const [offered, setOffered] = useState(-1);
  /** Where a question set off from, until it has been seen on its way. */
  const flight = useRef<{ from: DOMRect; opening: boolean }>(undefined);
  // Never something you asked a moment ago.
  const things = suggest ? ideas(posts).filter((one) => !turns.some((turn) => turn.ask === one)) : [];
  const showing = useTries(things, focused);

  const bar = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** The post being made, while it can still be stopped. */
  const making = useRef<string>(undefined);
  const working = turns.some((turn) => (!turn.reply && !turn.stopped) || turn.publish?.stage === "busy");
  const latestTurn = turns.at(-1);
  /** Done, and not just waiting for a yes. */
  const finished = latestTurn?.reply && !working && (!latestTurn.publish || latestTurn.publish.stage === "live");
  /** Which post was chosen from the menu, for when two share a name. */
  const picked = useRef<string>(undefined);

  useEffect(() => {
    const timer = setInterval(() => setHint((now) => (now + 1) % hints.length), 5600);
    return () => clearInterval(timer);
  }, []);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      setMaking(undefined);
    },
    [],
  );
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [turns]);

  useLayoutEffect(() => {
    if (flight.current && bar.current) travel(bar.current, flight.current.from, flight.current.opening);
    flight.current = undefined;
  }, [turns.length]);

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
      setWrapped(next.includes("\n") || (field.current ? widthOf(next, field.current) > fits : false));
    });
    field.current?.focus();
    field.current?.setSelectionRange(caret, caret);
  }

  /** "/" at the start, or "@" at the start of a word, opens a menu that filters as you type. */
  function onType(value: string, caret: number) {
    setText(value);
    setOffered(-1);
    setWrapped(value.includes("\n") || (field.current ? widthOf(value, field.current) > fits : false));
    setActive(0);
    const before = value.slice(0, caret);
    const slash = /^\/\S*$/.exec(before);
    const at = /(?:^|\s)@([^@\n]{0,40})$/.exec(before);
    if (slash) setMenu({ kind: "/", at: 0 });
    else if (at) setMenu({ kind: "@", at: before.lastIndexOf("@") });
    else setMenu(undefined);
  }

  const query = menu && menu.kind !== "+" ? text.slice(menu.at + 1).toLowerCase() : "";
  const skillOptions: Option[] = skills.map((skill) => ({
    key: skill.name,
    label: skill.name,
    about: skill.about,
    icon: <Icon name="skills" />,
    pick: () => {
      write(skill.ask);
      if (skill.ask.endsWith("@")) setMenu({ kind: "@", at: skill.ask.length - 1 });
    },
  }));
  /** A title that starts with it, then a word that does, then anywhere. */
  const rank = (title: string) => {
    const at = title.toLowerCase().indexOf(query.trim());
    return at === 0 ? 0 : ` ${title.toLowerCase()}`.includes(` ${query.trim()}`) ? 1 : 2;
  };
  /** After "publish", only what can be. That includes an untitled draft, to say what it's missing. */
  const publishing = menu?.kind === "@" && /^\W*(please\s+)?publish\b/i.test(text.slice(0, menu.at));
  const postOptions = (): Option[] =>
    posts
      .filter((post) => (publishing ? canPublish(post) : !post.trashed && post.title) && nameOf(post).toLowerCase().includes(query.trim()))
      .sort((a, b) => rank(nameOf(a)) - rank(nameOf(b)) || b.at - a.at)
      .slice(0, 5)
      .map((post) => ({
        key: post.id,
        label: nameOf(post),
        icon: <Icon name="content" />,
        pick: () => {
          picked.current = post.id;
          write(`${text.slice(0, menu!.at)}@${nameOf(post)} `);
        },
      }));
  const groups: { title?: string; options: Option[] }[] = !menu
    ? []
    : menu.kind === "@"
      ? [{ title: "Posts", options: postOptions() }]
      : menu.kind === "/"
        ? [{ title: "Skills", options: skillOptions.filter((option) => option.label.includes(query)) }]
        : [
            {
              options: [
                {
                  key: "post",
                  label: "Reference a post",
                  icon: <Icon name="content" />,
                  pick: () => {
                    const next = text && !/\s$/.test(text) ? `${text} @` : `${text}@`;
                    write(next);
                    setMenu({ kind: "@", at: next.length - 1 });
                  },
                },
              ],
            },
            { title: "Skills", options: skillOptions },
          ];
  const options = groups.flatMap((group) => group.options);

  function choose(option?: Option) {
    if (!option) return;
    setMenu(undefined);
    setActive(0);
    setOffered(-1);
    option.pick();
  }

  function send(ask = text.trim(), from = field.current?.getBoundingClientRect()) {
    if (!ask || working) return;
    if (suggest && from) flight.current = { from, opening: !open };
    const turn = Date.now();
    const { steps, reply, makes } = plan(ask, latest.current, picked.current);
    picked.current = undefined;
    making.current = makes;
    const change = (patch: Partial<Turn>) => setTurns((now) => now.map((one) => (one.id === turn ? { ...one, ...patch } : one)));
    setTurns((now) => [...now, { id: turn, ask, doing: steps[0].doing }]);
    setOpen(true);
    setMenu(undefined);
    setOffered(-1);
    write("");
    let wait = 0;
    timers.current = steps.map((step) => {
      const timer = setTimeout(() => {
        change({ doing: step.doing });
        step.run?.();
      }, wait);
      wait += step.ms;
      return timer;
    });
    timers.current.push(
      setTimeout(() => {
        making.current = undefined;
        const answer = reply();
        change({ reply: answer, publish: answer.publish ? { stage: "asking" } : undefined });
      }, wait),
    );
  }

  const setPublish = (turn: number, publish: Publishing) => setTurns((now) => now.map((one) => (one.id === turn ? { ...one, publish } : one)));

  function publish(turn: Turn) {
    const post = latest.current.find((one) => one.id === turn.reply?.publish);
    if (!post || working) return;
    setPublish(turn.id, { stage: "busy" });
    setMaking({ id: post.id, stage: "publishing", kind: "publish" });
    field.current?.focus();
    timers.current.push(setTimeout(() => setPublish(turn.id, { stage: "live", before: goLive(post) }), 1100));
  }

  function stop() {
    timers.current.forEach(clearTimeout);
    const going = turns.find((turn) => turn.publish?.stage === "busy");
    if (going) {
      setMaking(undefined);
      return setPublish(going.id, { stage: "asking" });
    }
    // Half a draft is no use to anyone, so stopping takes it back.
    const half = latest.current.find((post) => post.id === making.current);
    making.current = undefined;
    if (half) takeBack(half.id, false);
    const stopped = half ? "Stopped. The draft wasn’t kept." : "Stopped";
    setTurns((now) => now.map((one, index) => (index === now.length - 1 ? { ...one, stopped } : one)));
    field.current?.focus();
  }

  function close() {
    if (working) stop();
    setOpen(false);
    setTurns([]);
  }

  /** Faked: it always hears the same question. */
  function dictate() {
    if (listening) return;
    setListening(true);
    field.current?.focus();
    const words = skills[0].ask.split(" ");
    words.forEach((_, index) =>
      timers.current.push(
        setTimeout(
          () => {
            write(words.slice(0, index + 1).join(" "));
            if (index === words.length - 1) setListening(false);
          },
          1100 + index * 190,
        ),
      ),
    );
  }

  // In this version one panel offers everything: ideas, completions, posts and skills.
  const found = suggest && !menu ? complete(text, posts, things) : [];
  const rows: Row[] = !suggest
    ? []
    : menu
      ? options.map((option) => {
          const post = posts.find((one) => one.id === option.key);
          const at = query.trim() ? option.label.toLowerCase().indexOf(query.trim()) : -1;
          return {
            key: option.key,
            icon: post ? <Mini post={post} /> : option.icon,
            text: option.label,
            match: at < 0 ? undefined : [at, at + query.trim().length],
            about: option.about,
            pick: () => choose(option),
          };
        })
      : found.map((one) => ({
          key: one.text,
          icon: <Icon name={one.text.startsWith("Write") ? "pencil" : one.text.startsWith("Publish") ? "check-circle" : "search"} />,
          text: one.text,
          match: one.match,
          pick: (from) => send(one.text, from),
        }));
  const none = menu ? (menu.kind === "@" ? (publishing && !query ? "Nothing to publish" : "No posts found") : "No skills found") : undefined;
  const offering = suggest && focused && !listening && (Boolean(menu) || (!open && rows.length > 0));
  // A menu's best match is ready for Enter. An idea isn't, so Enter sends what you typed.
  const chosen = menu ? Math.max(0, offered) : offered;
  const best = found[0];
  const rest = best?.match?.[0] === 0 && !wrapped && !/\s$/.test(text.replace(/ $/, "")) && text === text.trimStart() ? best.text.slice(text.length) : "";

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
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
      if (open && !text) return close();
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
      aria-label="Message composer"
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
      className={`pointer-events-auto relative max-w-[calc(100vw-120px)] cursor-text rounded-16 bg-bg-secondary ${s.bar} ${suggest ? `isolate ${c.wide}` : ""}`}
    >
      {suggest && (
        <div aria-hidden className="contents rounded-[inherit]">
          <div data-on={working || undefined} className={g.glow}>
            <span className={g.beam} />
            <span className={g.beam} />
            <span className={g.beam} />
          </div>
          {finished && <div key={latestTurn.id} className={g.success} />}
          <div className={g.face} />
        </div>
      )}
      <div data-thread className={s.thread}>
        <div className="min-h-0 overflow-hidden">
          <div className="flex h-10 items-center justify-between pr-2 pl-4 text-text-secondary">
            AI Marketer
            <button type="button" aria-label="Close conversation" title="Close  Esc" onClick={close} className="flex size-7 items-center justify-center rounded-8 hover:bg-bg-tertiary hover:text-text-primary">
              <Icon name="close" />
            </button>
          </div>
          <div ref={log} role="log" aria-label="Conversation" className="flex max-h-[min(360px,50dvh)] cursor-auto flex-col gap-4 overflow-y-auto px-4 pt-1 pb-3">
            {turns.map((turn) => (
              <div key={turn.id} className="flex flex-col gap-3">
                <p data-bubble className="ml-10 self-end rounded-12 bg-bg-tertiary px-3 py-1.5 text-[14px] leading-5.5 break-words">{turn.ask}</p>
                {turn.publish ? (
                  <Publish
                    post={posts.find((post) => post.id === turn.reply?.publish)}
                    state={turn.publish}
                    held={working}
                    onPublish={() => publish(turn)}
                    onStage={(next) => setPublish(turn.id, next)}
                    onReveal={onReveal}
                  />
                ) : (
                  <Answer turn={turn} posts={posts} onAsk={send} onReveal={onReveal} />
                )}
              </div>
            ))}
          </div>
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
          none={none}
          recent={!text && !menu && posts.some((post) => !post.trashed && post.title)}
          posts={posts}
          active={chosen}
          onActive={setOffered}
          onMention={(post) => write(`@${post.title} `)}
        />
      )}
      <div className={`grid grid-cols-[28px_1fr_60px] items-center gap-x-2 p-2.5 ${wrapped ? "gap-y-3" : ""}`}>
        <button
          type="button"
          aria-label="Add a post or skill"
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
        <div className={`relative row-start-1 text-[14px] leading-5.5 ${wrapped ? "col-span-3 col-start-1 mt-0.5 px-2 py-1" : "col-start-2"}`}>
          {!text && suggest && !listening && !working && <Try ask={showing.ask} leaving={showing.leaving} hint={focused} onPassed={showing.onPassed} />}
          {text && rest && focused && !menu && <Rest text={text} rest={rest} />}
          {!text && (!suggest || listening || working) && (
            <span key={listening ? "listening" : hint} aria-hidden className={`pointer-events-none absolute inset-0 truncate text-text-tertiary ${s.placeholder}`}>
              {listening ? "Listening…" : working ? "Ask something else…" : hints[hint]}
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
            aria-label="Message"
            role="combobox"
            aria-expanded={Boolean(menu) || offering}
            aria-controls={offering ? `${id}-rows` : `${id}-menu`}
            aria-activedescendant={!suggest && menu && options[active] ? `${id}-${active}` : offering && chosen >= 0 ? `${id}-row-${chosen}` : undefined}
            value={text}
            onChange={(event) => onType(event.target.value, event.target.selectionStart)}
            onKeyDown={onKeyDown}
            className="relative block max-h-44 w-full resize-none bg-transparent field-sizing-content outline-none"
          />
        </div>
        <div className={`col-start-3 flex gap-1 ${wrapped ? "row-start-2" : "row-start-1"}`}>
          <button type="button" aria-label="Dictate" title="Dictate" aria-pressed={listening} onClick={dictate} className={`${round} ${listening ? s.listening : ""}`}>
            <Icon name="microphone" />
          </button>
          <button
            type="button"
            aria-label={working ? "Stop" : "Send"}
            title={working ? "Stop" : "Send  ↵"}
            aria-disabled={!working && !text.trim()}
            onClick={() => (working ? stop() : text.trim() ? send() : field.current?.focus())}
            className="flex size-7 items-center justify-center rounded-full bg-control-primary text-text-inverse hover:opacity-90"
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
