"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import a from "@/sections/posts/ask/ask-bar.module.css";
import { Composer, type ComposerHandle, type Option } from "@/sections/posts/ask/composer";
import { Mini, PostShelf, send as travel } from "@/sections/posts/ask/suggestions";
import { fold, nameOf } from "@/sections/posts/format";
import { update as updatePosts, usePosts, type Post } from "@/sections/posts/store";
import { update, useMedia, type MediaItem } from "../store";
import { Covers, Describe, type Stage } from "./answers";
import { complete, ideas, plan, skills, type Draft, type Reply } from "./plan";

type Turn = {
  id: number;
  ask: string;
  doing: string;
  looking: string[];
  reply?: Reply;
  stopped?: boolean;
  stage: Stage;
  /** Puts back what this answer changed. */
  undo?: () => void;
};

/** The AI Marketer bar on Media: describes pictures, and finds one for a post. The bar itself is shared with Posts and Write. */
export function AskMedia({ ref, onReveal, onUpload }: { /** Runs something from elsewhere on the page. */ ref?: Ref<{ ask: (ask: string) => void }>; onReveal: (id: string) => void; onUpload: () => void }) {
  const media = useMedia();
  const items = media ?? [];
  const posts = usePosts() ?? [];
  const latest = useRef({ items, posts });
  useEffect(() => {
    latest.current = { items, posts };
  });

  const [turns, setTurns] = useState<Turn[]>([]);
  const [open, setOpen] = useState(false);
  const flight = useRef<{ from: DOMRect; opening: boolean }>(undefined);
  const composer = useRef<ComposerHandle>(null);
  const log = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Which post was chosen from the menu, for when two share a name. */
  const picked = useRef<string>(undefined);

  useImperativeHandle(ref, () => ({
    ask: (ask) => {
      composer.current?.focus();
      composer.current?.send(ask);
    },
  }));

  const last = turns.at(-1);
  const working = Boolean(last && !last.reply && !last.stopped);
  const finished = last?.reply && (last.reply.kind === "text" || last.stage === "done");
  const things = ideas(items, posts).filter((one) => !turns.some((turn) => turn.ask === one));

  const looking = (ids: string[], on: boolean) => ids.forEach((id) => update(id, { suggesting: on || undefined }));
  const busy = useRef<string[]>([]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      looking(busy.current, false);
    },
    [],
  );
  useEffect(() => {
    // An answer taller than the panel starts from its first line.
    const turn = log.current?.lastElementChild as HTMLElement | null | undefined;
    if (turn) log.current?.scrollTo({ top: turn.offsetTop - log.current.offsetTop - 4 });
  }, [turns]);
  useLayoutEffect(() => {
    if (flight.current && composer.current?.bar) travel(composer.current.bar, flight.current.from, flight.current.opening);
    flight.current = undefined;
  }, [turns.length]);

  const change = (id: number, patch: Partial<Turn>) => setTurns((now) => now.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)));

  function send(ask: string, from?: DOMRect) {
    if (from) flight.current = { from, opening: !open };
    const id = Date.now();
    const { doing, ms, looking: ids, reply } = plan(ask, latest.current.items, latest.current.posts, picked.current);
    picked.current = undefined;
    busy.current = ids;
    // The tiles say so too, so you can see which ones it means.
    looking(ids, true);
    setTurns((now) => [...now, { id, ask, doing, looking: ids, stage: "asking" }]);
    setOpen(true);
    timer.current = setTimeout(() => {
      looking(ids, false);
      busy.current = [];
      change(id, { reply: reply() });
    }, ms);
  }

  function stop() {
    clearTimeout(timer.current);
    looking(busy.current, false);
    busy.current = [];
    if (last) change(last.id, { stopped: true });
    composer.current?.focus();
  }

  function close() {
    if (working) stop();
    setOpen(false);
    setTurns([]);
  }

  function save(turn: Turn, drafts: Draft[]) {
    const before = drafts.flatMap((draft) => latest.current.items.find((item) => item.id === draft.id) ?? []);
    for (const { id, title, was, alt } of drafts) update(id, { alt: alt.trim(), suggestion: undefined, title: title.trim() || was || title });
    change(turn.id, { stage: "done", undo: () => before.forEach(({ id, title, alt, suggestion }) => update(id, { title, alt, suggestion })) });
    composer.current?.focus();
  }

  function use(turn: Turn, post: Post, item: MediaItem) {
    const { cover, edited } = post;
    // A live post keeps its old cover for readers until someone publishes.
    updatePosts([post.id], { cover: item.thumb, ...(post.status === "published" && { edited: true }) });
    change(turn.id, { stage: "done", undo: () => updatePosts([post.id], { cover, edited }) });
    composer.current?.focus();
  }

  function undo(turn: Turn) {
    turn.undo?.();
    change(turn.id, { stage: "undone", undo: undefined });
    composer.current?.focus();
  }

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
  const postOptions = (query: string): Option[] =>
    posts
      .filter((post) => !post.trashed && post.title && fold(post.title).includes(fold(query)))
      .sort((x, y) => Number(!fold(x.title).startsWith(fold(query))) - Number(!fold(y.title).startsWith(fold(query))) || y.at - x.at)
      .slice(0, 5)
      .map((post) => ({
        key: post.id,
        label: nameOf(post),
        icon: <Mini post={post} />,
        pick: (field) => {
          picked.current = post.id;
          field.write(`${field.text.slice(0, field.at)}@${nameOf(post)} `);
        },
      }));
  const more: Option[] = [
    { key: "upload", label: "Upload files", icon: <Icon name="upload" />, pick: onUpload },
    {
      key: "post",
      label: "Reference a post",
      icon: <Icon name="content" />,
      pick: ({ text, write, open: menu }) => {
        const next = text && !/\s$/.test(text) ? `${text} @` : `${text}@`;
        write(next);
        menu("@", next.length - 1);
      },
    },
  ];

  return (
    <Composer
      ref={composer}
      label="Ask about your media"
      open={open}
      working={working}
      done={finished ? `${last.id}-${last.stage}` : undefined}
      ideas={things}
      complete={(text) => complete(text, posts, things)}
      iconFor={(ask) => (ask.startsWith("Describe") ? "text" : "image")}
      menus={{
        "/": (query) => [{ title: "Skills", options: skillOptions.filter((option) => option.label.includes(query)) }],
        "@": (query) => [{ title: "Posts", options: postOptions(query) }],
        "+": () => [{ options: more }, { title: "Skills", options: skillOptions }],
      }}
      none={(kind) => (kind === "@" ? "No posts found" : "No skills found")}
      shelf={
        posts.some((post) => !post.trashed && post.title)
          ? (write) => (
              <PostShelf
                posts={posts}
                onMention={(post) => {
                  picked.current = post.id;
                  write(`Find a cover for @${post.title}`);
                }}
              />
            )
          : undefined
      }
      hears={skills[0].ask}
      // Upload is right beside it and matters more until you've typed something.
      quiet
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
      <div
        ref={log}
        role="log"
        aria-label="Conversation"
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.stopPropagation();
          composer.current?.focus();
        }}
        className="flex max-h-[min(440px,56dvh)] cursor-auto flex-col gap-4 overflow-y-auto px-4 pt-1 pb-3"
      >
        {turns.map((turn) => {
          const { reply } = turn;
          return (
            <div key={turn.id} className="flex flex-col gap-3">
              <p data-bubble className="ml-10 self-end rounded-12 bg-bg-tertiary px-3 py-1.5 text-[14px] leading-5.5 break-words">
                {turn.ask}
              </p>
              {turn.stopped ? (
                <p className="text-text-tertiary">Stopped</p>
              ) : !reply ? (
                <p className={`text-[14px] leading-5.5 ${a.shimmer}`}>{turn.doing}</p>
              ) : reply.kind === "describe" ? (
                <Describe
                  drafts={reply.drafts}
                  items={items}
                  stage={turn.stage}
                  onSave={(drafts) => save(turn, drafts)}
                  onUndo={() => undo(turn)}
                  onCancel={() => change(turn.id, { stage: "cancelled" })}
                />
              ) : reply.kind === "cover" ? (
                <Covers
                  post={posts.find((post) => post.id === reply.post)}
                  covers={reply.covers}
                  items={items}
                  stage={turn.stage}
                  onUse={(item) => {
                    const post = posts.find((one) => one.id === reply.post);
                    if (post) use(turn, post, item);
                  }}
                  onUndo={() => undo(turn)}
                  onReveal={onReveal}
                />
              ) : (
                <div className={`flex flex-col gap-2 ${a.arrive}`}>
                  <p className="text-[14px] leading-5.5">{reply.text}</p>
                  {reply.choices && (
                    <div className="flex flex-col items-start gap-1.5">
                      {reply.choices.map((choice) => (
                        <Button key={choice} className="max-w-full" onClick={() => composer.current?.send(choice)}>
                          <span className="truncate">{choice}</span>
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Composer>
  );
}
