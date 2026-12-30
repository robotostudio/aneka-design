"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { linkTo, nameOf } from "../format";
import { setMaking, takeBack, usePosts, type Post } from "../store";
import { canPublish, goLive, undoLive, urlOf, type Before } from "./publish";
import { Composer, type ComposerHandle, type Option } from "./composer";
import { plan, skills, type Reply } from "./scenarios";
import { complete, ideas, Mini, PostShelf, send as travel } from "./suggestions";
import s from "./ask-bar.module.css";

const hints = ["Ask AI Marketer…", "Type / for skills…", "Type @ for posts…"];
type Turn = { id: number; ask: string; doing?: string; reply?: Reply; stopped?: string; publish?: Publishing };
/** Nothing goes live until you say so. */
type Publishing = { stage: "asking" | "busy" | "live" | "undone" | "cancelled"; before?: Before };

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
 * The bar on Posts: what it can find, write and publish, and the conversation that comes back.
 * The bar itself is `Composer`, which Write uses too.
 */
export function AskBar({ suggest = false, onReveal }: { suggest?: boolean; onReveal?: (id: string) => void }) {
  const posts = usePosts() ?? [];
  const latest = useRef(posts);
  useEffect(() => {
    latest.current = posts;
  });

  const [turns, setTurns] = useState<Turn[]>([]);
  const [open, setOpen] = useState(false);
  /** Where a question set off from, until it has been seen on its way. */
  const flight = useRef<{ from: DOMRect; opening: boolean }>(undefined);
  // Never something you asked a moment ago.
  const things = suggest ? ideas(posts).filter((one) => !turns.some((turn) => turn.ask === one)) : [];

  const composer = useRef<ComposerHandle>(null);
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
    if (flight.current && composer.current?.bar) travel(composer.current.bar, flight.current.from, flight.current.opening);
    flight.current = undefined;
  }, [turns.length]);

  const skillOptions: Option[] = skills.map((skill) => ({
    key: skill.name,
    label: skill.name,
    about: skill.about,
    icon: <Icon name="skills" />,
    pick: (field) => {
      field.write(skill.ask);
      if (skill.ask.endsWith("@")) field.open("@", skill.ask.length - 1);
    },
  }));
  /** After "publish", only what can be. That includes an untitled draft, to say what it's missing. */
  const publishing = (before: string) => /^\W*(please\s+)?publish\b/i.test(before);
  function postOptions(query: string, before: string): Option[] {
    /** A title that starts with it, then a word that does, then anywhere. */
    const rank = (title: string) => {
      const at = title.toLowerCase().indexOf(query);
      return at === 0 ? 0 : ` ${title.toLowerCase()}`.includes(` ${query}`) ? 1 : 2;
    };
    return posts
      .filter((post) => (publishing(before) ? canPublish(post) : !post.trashed && post.title) && nameOf(post).toLowerCase().includes(query))
      .sort((a, b) => rank(nameOf(a)) - rank(nameOf(b)) || b.at - a.at)
      .slice(0, 5)
      .map((post) => ({
        key: post.id,
        label: nameOf(post),
        icon: suggest ? <Mini post={post} /> : <Icon name="content" />,
        pick: (field) => {
          picked.current = post.id;
          field.write(`${field.text.slice(0, field.at)}@${nameOf(post)} `);
        },
      }));
  }
  const reference: Option = {
    key: "post",
    label: "Reference a post",
    icon: <Icon name="content" />,
    pick: ({ text, write, open: menu }) => {
      const next = text && !/\s$/.test(text) ? `${text} @` : `${text}@`;
      write(next);
      menu("@", next.length - 1);
    },
  };

  function send(ask: string, from?: DOMRect) {
    if (suggest && from) flight.current = { from, opening: !open };
    const turn = Date.now();
    const { steps, reply, makes } = plan(ask, latest.current, picked.current);
    picked.current = undefined;
    making.current = makes;
    const change = (patch: Partial<Turn>) => setTurns((now) => now.map((one) => (one.id === turn ? { ...one, ...patch } : one)));
    setTurns((now) => [...now, { id: turn, ask, doing: steps[0].doing }]);
    setOpen(true);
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
    composer.current?.focus();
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
    composer.current?.focus();
  }

  function close() {
    if (working) stop();
    setOpen(false);
    setTurns([]);
  }

  return (
    <Composer
      ref={composer}
      open={open}
      working={working}
      done={finished ? latestTurn.id : undefined}
      ideas={things}
      complete={(text) => complete(text, posts, things)}
      iconFor={(ask) => (ask.startsWith("Write") ? "pencil" : ask.startsWith("Publish") ? "check-circle" : "search")}
      menus={{
        "/": (query) => [{ title: "Skills", options: skillOptions.filter((option) => option.label.includes(query)) }],
        "@": (query, before) => [{ title: "Posts", options: postOptions(query, before) }],
        "+": () => [{ options: [reference] }, { title: "Skills", options: skillOptions }],
      }}
      none={(kind, query, before) => (kind !== "@" ? "No skills found" : publishing(before) && !query ? "Nothing to publish" : "No posts found")}
      shelf={posts.some((post) => !post.trashed && post.title) ? (write) => <PostShelf posts={posts} onMention={(post) => write(`@${post.title} `)} /> : undefined}
      hears={skills[0].ask}
      plain={suggest ? undefined : hints}
      onSend={send}
      onStop={stop}
      onClose={close}
    >
          <div className="flex h-10 items-center justify-between pr-2 pl-4 text-text-secondary">
            AI Marketer
            <button type="button" aria-label="Close conversation" data-tip="Close" data-keys="Esc" onClick={close} className="flex size-7 items-center justify-center rounded-8 hover:bg-bg-tertiary hover:text-text-primary">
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
                  <Answer turn={turn} posts={posts} onAsk={(ask) => composer.current?.send(ask)} onReveal={onReveal} />
                )}
              </div>
            ))}
          </div>
    </Composer>
  );
}
