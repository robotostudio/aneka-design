"use client";

import { TableKit } from "@tiptap/extension-table";
import { Placeholder, Selection as KeepSelection } from "@tiptap/extensions";
import { Fragment as Nodes, Slice } from "@tiptap/pm/model";
import { NodeSelection, Selection } from "@tiptap/pm/state";
import { dropPoint } from "@tiptap/pm/transform";
import { EditorContent, useEditor, type Editor, type JSONContent } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import a from "./ai/ai.module.css";
import { AiBar, type AskView, type BarHandle } from "./ai/ai-bar";
import { Review } from "./ai/review";
import { Suggestions } from "./ai/suggestions";
import { AppShell } from "@/components/app-shell";
import { Icon } from "@/components/icon";
import { setSession } from "@/sections/sign-in/session";
import { MediaPicker } from "@/sections/media/media-picker";
import { addDropped } from "@/sections/media/store";
import { add as addRow, update as updateRow, usePosts } from "@/sections/posts/store";
import { detailsOf, PostDocument, setTitle, step, undoKey } from "./details";
import { SelectionMenu, TableMenu, Toolbar } from "./formatting";
import { Image } from "./image-block";
import { InsightNote } from "./insight-note";
import { LabControls } from "./lab-controls";
import { LinkPopover, startLink, type Linking } from "./link-popover";
import { Outline } from "./outline";
import { cleanPaste, describe } from "./paste";
import { Prompts } from "./prompts";
import { PostStatus } from "./post-status";
import { PublishButton } from "./publish-button";
import { Notices, SaveStatus, type Notice } from "./save-status";
import { useReturnPoint } from "./return-point";
import { openRecord } from "./samples";
import { SlashMenu } from "./slash-menu";
import { edit, getState, hasUnpublishedChanges, isBlank, isOpen, landPublish, saveNow, start, useWrite, whenLeaving, type Post as PostContent, type Published, type State as WriteState } from "./store";
import { setOthers } from "./url";
import { UrlField } from "./url-field";
import s from "./write.module.css";

const extensions = [
  PostDocument,
  StarterKit.configure({
    document: false,
    heading: { levels: [2, 3] },
    underline: false,
    link: { openOnClick: false, defaultProtocol: "https" },
    dropcursor: { color: "var(--color-blue-base)", width: 2 },
  }),
  TableKit.configure({ table: { resizable: false } }),
  Placeholder.configure({
    placeholder: ({ node }) => {
      if (node.type.name === "heading") return node.attrs.level === 2 ? "Heading" : "Subheading";
      return "Write, or press / to add something";
    },
  }),
  KeepSelection.configure({ className: "selection" }),
  Prompts,
  Suggestions,
  Image,
  SlashMenu,
];

const never = () => () => {};

const list = "/posts";

/** The draft lives in the browser, so the server only draws the frame. */
export function WriteScreen(props: Props) {
  const ready = useSyncExternalStore(never, () => true, () => false);
  return (
    <AppShell>
      {ready && (
        <Suspense>{props.draft ? <Loaded {...props} draft={props.draft} /> : <FromUrl {...props} />}</Suspense>
      )}
    </AppShell>
  );
}

type Props = {
  /** Keeps one draft under this name. Without it, the post comes from ?post, or is new. */
  draft?: string;
  /** What it opens with the first time. Blank unless given. */
  first?: PostContent;
  published?: Published;
  /** Shows what Profound knows is missing. */
  insight?: boolean;
  /** The AI Marketer bar at the bottom. */
  ask?: AskView;
  /** Its own row in the list, so it isn't told its URL is taken by itself. */
  self?: string;
  /** Adds the button for reaching awkward states. It isn't part of the design. */
  lab?: boolean;
};

const draftFor = (id: string) => `aneka-write-post-${id}`;

/** ?post opens that row. Without it, every visit is a new blank post. */
function FromUrl(props: Props) {
  const chosen = useSearchParams().get("post");
  const [fresh, setFresh] = useState<string>(() => crypto.randomUUID());
  const [named, setNamed] = useState(false);
  // Its id joins the URL once there's something to keep, so losing it again means "New post".
  if (chosen === fresh && !named) setNamed(true);
  if (chosen === null && named) {
    setFresh(crypto.randomUUID());
    setNamed(false);
  }
  if (chosen !== null && chosen !== fresh) return <FromList key={chosen} {...props} id={chosen} />;
  return (
    <Fragment key={fresh}>
      <Loaded {...props} self={fresh} draft={draftFor(fresh)} />
      <KeepRow id={fresh} fresh />
    </Fragment>
  );
}

/** Opens a row from the posts list. */
function FromList({ id, ...props }: Props & { id: string }) {
  const posts = usePosts();
  const record = posts?.find((post) => post.id === id);
  if (!posts) return null;
  if (!record)
    return (
      <div className="flex grow flex-col items-center justify-center gap-1">
        <p className="font-medium">This post isn’t here any more</p>
        <Link href={list} className="text-text-link hover:underline">
          Back to posts
        </Link>
      </div>
    );
  return (
    <>
      <Loaded {...props} self={id} draft={draftFor(id)} {...openRecord(record)} />
      <KeepRow id={id} />
    </>
  );
}

/** Keeps the post's row in the list up to date. */
function KeepRow({ id, fresh }: { id: string; fresh?: boolean }) {
  const state = useWrite();
  const { savedAt, published } = state;
  const blank = isBlank(state.post);
  const loaded = usePosts() !== undefined;
  const opened = useRef({ savedAt, published });

  // A new post joins the list with its first letter.
  useEffect(() => {
    if (!fresh || blank || !loaded) return;
    const { title, slug } = getState().post;
    addRow({ id, title, slug });
    history.replaceState(null, "", `?post=${id}`);
  }, [fresh, blank, loaded, id]);

  // Only looking at a post shouldn't move it up the list.
  useEffect(() => {
    if (savedAt === opened.current.savedAt && published === opened.current.published) return;
    opened.current = { savedAt, published };
    if (isOpen(draftFor(id))) writeRow(id, getState());
  }, [id, savedAt, published]);

  // Leaving before a save or a publish lands shouldn't leave the row behind.
  useEffect(() => {
    whenLeaving((last) => writeRow(id, last));
    return () => {
      if (isOpen(draftFor(id)) && (landPublish() || getState().dirty)) writeRow(id, getState());
    };
  }, [id]);
  return null;
}

function writeRow(id: string, state: WriteState) {
  const { title, slug } = state.post;
  updateRow([id], {
    title,
    slug,
    status: state.published ? "published" : "draft",
    edited: hasUnpublishedChanges(state),
    at: Date.now(),
  });
}

function Loaded({ draft, first, published, insight, ask, self, lab }: Props & { draft: string }) {
  useState(() => start(draft, first, published));
  const { loaded } = useWrite();
  const posts = usePosts();
  const [, setKnown] = useState(posts);
  useLayoutEffect(() => {
    setOthers((posts ?? []).filter((post) => post.id !== self && !post.trashed && post.slug));
    // Another post's URL changing can free this one up, or get in its way.
    setKnown(posts);
  }, [posts, self]);
  return <Post key={loaded} insight={insight} ask={ask} lab={lab} />;
}

function Post({ insight, ask, lab }: Pick<Props, "insight" | "ask" | "lab">) {
  const state = useWrite();
  const { post, published, status, dirty } = state;
  // The button says Published, so the badge only comes back once there are changes.
  const blank = isBlank(post);
  const badge = published ? (hasUnpublishedChanges(state) ? "published" : undefined) : status === "new" ? undefined : "draft";
  const title = useRef<HTMLTextAreaElement>(null);
  const [picking, setPicking] = useState<"all" | "image" | "video">();
  /** The AI bar is about the selected words. */
  const [asking, setAsking] = useState(false);
  const bar = useRef<BarHandle>(null);
  const [urlOpen, setUrlOpen] = useState(false);
  const [linking, setLinking] = useState<Linking>();
  const [notice, setNotice] = useState<Notice>();
  const closeNotice = useCallback(() => setNotice(undefined), []);
  const closeLink = useCallback(() => setLinking(undefined), []);
  const say = useCallback((next: Omit<Notice, "id">) => setNotice({ ...next, id: Date.now() }), []);
  const live = useRef<Editor>(null);

  const focusTitle = useCallback(() => {
    const field = title.current;
    field?.focus();
    field?.setSelectionRange(field.value.length, field.value.length);
  }, []);

  const insert = useCallback((nodes: JSONContent[], at?: number) => {
    if (!nodes.length || !live.current) return;
    const { selection } = live.current.state;
    const chain = live.current.chain().focus();
    if (at !== undefined) chain.insertContentAt(at, nodes);
    // An empty line becomes the image, instead of being left above it.
    else if (selection.empty && !selection.$from.parent.content.size && selection.$from.depth === 1)
      chain.insertContentAt({ from: selection.$from.before(), to: selection.$from.after() }, nodes);
    else chain.insertContent(nodes);
    chain.run();
    // Leaves the cursor after the image. Left selected, the next letter would replace it.
    const { state, view } = live.current;
    if (state.selection instanceof NodeSelection)
      view.dispatch(state.tr.setSelection(Selection.near(state.doc.resolve(state.selection.to))).scrollIntoView());
  }, []);

  /** Files dropped or pasted into the text go straight in, so writing isn't interrupted. They join the library too. */
  const addImages = useCallback(
    (list: Iterable<File>, at?: number) => {
      const results = addDropped([...list]);
      const problems = results.flatMap((result) => ("problem" in result ? result.problem : []));
      if (problems.length)
        say(problems.length === 1 ? { title: problems[0] } : { title: `${problems.length} files weren’t added.`, detail: problems[0] });
      const nodes = results.flatMap((result) => ("id" in result ? { type: "image", attrs: { mediaId: result.id, kind: result.kind } } : []));
      insert(nodes, at);
    },
    [say, insert],
  );

  const editor = useEditor({
    // Safe, because this only ever renders in the browser.
    immediatelyRender: true,
    extensions,
    content: { ...post.body, attrs: { title: post.title, slug: post.slug, slugTouched: post.slugTouched } },
    // Back to writing, so the next selection gets its menu again.
    onFocus: () => setAsking(false),
    onUpdate: ({ editor }) => {
      const { type, content } = editor.getJSON();
      const { title, slug, slugTouched } = detailsOf(editor);
      edit({ title, slug, slugTouched, body: { type, content } });
    },
    editorProps: {
      // Keeps the line you're writing above the bar.
      ...(ask && { scrollThreshold: { top: 0, right: 0, bottom: 112, left: 0 }, scrollMargin: { top: 5, right: 5, bottom: 128, left: 5 } }),
      attributes: { "aria-label": "Post", role: "textbox", "aria-multiline": "true" },
      transformPastedHTML(html) {
        const { html: clean, report } = cleanPaste(html);
        if (report)
          say({ ...describe(report), undo: () => live.current?.chain().focus().undo().run() });
        return clean;
      },
      // Otherwise a heading pasted after some text would join that line and stop being one.
      transformPasted: (slice) =>
        slice.content.childCount > 1 && slice.content.firstChild?.type.name !== "paragraph"
          ? new Slice(slice.content, 0, slice.openEnd)
          : slice,
      handlePaste(_, event) {
        const pasted = event.clipboardData;
        // Word and Docs add a picture of the text as well. The text wins.
        if (!pasted?.files.length || pasted.types.includes("text/html")) return false;
        addImages(pasted.files);
        return true;
      },
      handleDrop(view, event, _, moved) {
        if (moved || !event.dataTransfer?.files.length) return false;
        event.preventDefault();
        const under = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
        // Above or below the paragraph under the pointer, so it never splits a word.
        const block = new Slice(Nodes.from(view.state.schema.nodes.image.create()), 0, 0);
        addImages(event.dataTransfer.files, under === undefined ? undefined : (dropPoint(view.state.doc, under, block) ?? under));
        return true;
      },
      handleKeyDown(view, event) {
        const direction = undoKey(event);
        if (direction && live.current) {
          event.preventDefault();
          step(live.current, direction, focusTitle);
          return true;
        }
        const { selection } = view.state;
        const atStart = selection.empty && selection.from <= 1;
        if (!atStart || (event.key !== "Backspace" && event.key !== "ArrowUp")) return false;
        if (event.key === "Backspace" && view.state.doc.firstChild?.type.name !== "paragraph") return false;
        event.preventDefault();
        focusTitle();
        return true;
      },
    },
  });

  const scroller = useRef<HTMLDivElement>(null);
  useReturnPoint(editor, scroller);

  // React can replace the editor while starting up, so follow the one it settles on.
  useEffect(() => {
    live.current = editor;
    editor.storage.slash.onMedia = setPicking;
  }, [editor]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.metaKey && !event.ctrlKey) return;
      if (event.key === "s" && !event.shiftKey) {
        event.preventDefault();
        saveNow();
      }
      if (event.key === "k" && live.current?.isFocused) {
        event.preventDefault();
        setLinking(startLink(live.current));
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  // Only when it matters: everything else has already saved.
  const atRisk = status === "failed" || status === "offline";
  useEffect(() => {
    if (!atRisk || !dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [atRisk, dirty]);
  // Logging out asks first too. A save that's simply on its way doesn't count.
  useEffect(() => {
    if (!atRisk || !dirty) return;
    setSession({ unsaved: 1 });
    return () => setSession({ unsaved: 0 });
  }, [atRisk, dirty]);

  const openLink = () => setLinking(startLink(editor));

  return (
    <div className="relative flex min-h-0 grow flex-col">
      <header className="flex h-12 shrink-0 items-center gap-1 border-b border-fill-quaternary px-2">
        <Link
          href={list}
          className="flex h-7 items-center rounded-8 px-2 font-medium text-text-tertiary hover:bg-bg-tertiary hover:text-text-primary"
        >
          Posts
        </Link>
        <Icon name="chevron-right" className="shrink-0 text-text-tertiary" />
        <div className="flex min-w-0 items-center gap-1.5 px-2 font-medium">
          <Icon name="content" className="text-blue-base" />
          <h1 className="truncate">{post.title.trim() || "New post"}</h1>
        </div>
        {badge && <PostStatus status={badge} />}
        <div className="grow" />
        <PublishButton editor={editor} onMissingTitle={() => title.current?.focus()} onUrl={() => setUrlOpen(true)} />
      </header>
      <div className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-fill-quaternary pr-4 pl-2">
        <Toolbar
          editor={editor}
          onStep={(direction) => step(editor, direction, focusTitle)}
          onLink={openLink}
          onMedia={() => setPicking("all")}
        />
        <SaveStatus />
      </div>

      <div className="relative min-h-0 grow">
        <div ref={scroller} className="h-full overflow-y-auto scroll-pt-8" onScroll={linking && closeLink}>
          <div className="mx-auto flex min-h-full w-full max-w-197 flex-col px-8.5 pt-12 xl:translate-x-8.5">
            {/* The title and URL sit outside the editor but undo with it. The typewriter in Posts lands on the
                title, so moving or resizing it means updating become() in posts/typewriter.tsx. */}
            <div
              onKeyDown={(event) => {
                const direction = undoKey(event);
                if (!direction || (event.target as Element).ariaLabel === "URL") return;
                event.preventDefault();
                step(editor, direction, focusTitle);
              }}
            >
              <TitleField
                ref={title}
                value={post.title}
                onChange={(value) => setTitle(editor, value)}
                onLeave={() => {
                  // The editor's own focus command waits a frame, and quick typing would beat it.
                  editor.view.focus();
                  editor.commands.setTextSelection(0);
                }}
              />
              {/* Its height is always there, so nothing below moves when it arrives. */}
              <div className="flow-root min-h-10">
                {!blank && (
                  <div className={s.arrive}>
                    <UrlField editor={editor} open={urlOpen} onOpen={setUrlOpen} />
                  </div>
                )}
              </div>
            </div>
            {/* The empty space below is still the post, so a click there keeps writing. */}
            <div
              className={`mt-5 grow cursor-text pb-40 ${blank ? s.quiet : ""}`}
              onMouseDown={(event) => {
                if (event.target !== event.currentTarget) return;
                event.preventDefault();
                editor.commands.focus("end");
              }}
            >
              <div data-floats data-view={ask} className={`relative ${a.page}`}>
                <EditorContent editor={editor} className={`${s.editor} ${a.editor}`} />
                {ask === "marks" && <Review editor={editor} />}
                {insight && <InsightNote editor={editor} say={say} onDraft={ask && (() => bar.current?.answerGap())} />}
              </div>
            </div>
          </div>
        </div>
        <Outline editor={editor} />
        <Notices
          notice={notice}
          onClose={closeNotice}
          copyText={() => {
            const words = `${post.title}\n\n${editor.getText() ?? ""}`;
            navigator.clipboard.writeText(words).catch(() => {});
          }}
        >
          {ask && <AiBar ref={bar} view={ask} editor={editor} blank={blank} attached={asking} onAttach={setAsking} />}
        </Notices>
        {lab && <LabControls editor={editor} />}
      </div>

      <SelectionMenu editor={editor} hidden={!!linking || asking} onLink={openLink} onAsk={ask ? () => setAsking(true) : undefined} />
      <TableMenu editor={editor} />
      {linking && <LinkPopover editor={editor} linking={linking} onClose={closeLink} />}
      {picking && (
        <MediaPicker
          kind={picking}
          onClose={() => setPicking(undefined)}
          onPick={(items) => {
            setPicking(undefined);
            // Alt text and caption are copied, so changing them here leaves the library alone.
            insert(
              items.map(({ id, kind, alt, caption, decorative, suggestion = "" }) => ({
                type: "image",
                attrs: { mediaId: id, kind, alt, caption, decorative, suggestion },
              })),
            );
          }}
        />
      )}
    </div>
  );
}

function TitleField({
  ref,
  value,
  onChange,
  onLeave,
}: {
  ref: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (value: string) => void;
  onLeave: () => void;
}) {
  return (
    <textarea
      ref={ref}
      autoFocus={!value}
      rows={1}
      aria-label="Title"
      placeholder="Title"
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/\s*\n\s*/g, " "))}
      onKeyDown={(event) => {
        const { selectionStart, value } = event.currentTarget;
        const down = event.key === "ArrowDown" && selectionStart === value.length;
        if (event.nativeEvent.isComposing || (event.key !== "Enter" && !down)) return;
        event.preventDefault();
        onLeave();
      }}
      className={`block w-full resize-none bg-transparent text-[29.25px] leading-[32.175px] font-semibold text-balance outline-none placeholder:text-text-quaternary ${s.title}`}
    />
  );
}
