"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { workspace as workspaceInfo } from "@/lib/workspace";
import { useMedia } from "@/sections/media/store";
import { usePosts } from "@/sections/posts/store";
import { Icon, type IconName } from "./icon";
import { toggleSidebar, useSidebar } from "./use-sidebar";
import { WorkspaceMark } from "./workspace-mark";
import s from "./sidebar.module.css";

/** An entry without an href has no screen in the demo, so it can't be clicked. */
type NavEntry = { label: string; icon: IconName; count?: number; href?: string; add?: { label: string; href: string } };

const writeHref = "/write";

const project: NavEntry[] = [
  { label: "Categories", icon: "layout-grid" },
  { label: "Review", icon: "checklist" },
  { label: "Schema", icon: "braces" },
  { label: "Trash", icon: "trash" },
];

/** Lab pages count as the screen they're trying out, and writing counts as Posts. */
function isCurrent(path: string, href?: string) {
  const section = (url: string) => url.replace(/^\/lab(?=\/)/, "").split("/")[1].replace(/^write$/, "posts");
  return href !== undefined && section(path) === section(href);
}

const row = "flex h-8 w-full items-center gap-2 rounded-8 px-2";

function NavItem({ label, icon, count, href, add }: NavEntry) {
  const selected = isCurrent(usePathname(), href);
  const { collapsed } = useSidebar();
  const inner = (
    <>
      <Icon name={icon} fill={selected} className={selected ? "" : "text-text-secondary"} />
      <span className={`min-w-0 grow truncate ${s.label}`}>{label}</span>
      {count !== undefined && (
        <span className={`text-[12px] leading-4 text-text-tertiary tabular-nums ${s.label} ${add ? "group-focus-within:opacity-0 group-hover:opacity-0" : ""}`}>
          {count.toLocaleString("en-US")}
        </span>
      )}
    </>
  );
  const color = selected ? "bg-control-selected text-text-primary" : "text-text-secondary";
  if (!href)
    return (
      <div data-tip={collapsed ? label : undefined} data-side="right" className={`${row} ${color}`}>
        {inner}
      </div>
    );
  return (
    <div className="group relative">
      <Link
        href={href}
        data-tip={collapsed ? label : undefined}
        data-side="right"
        aria-label={collapsed ? label : undefined}
        aria-current={selected ? "page" : undefined}
        className={`${row} ${color} ${selected ? "" : "hover:bg-bg-tertiary hover:text-text-primary group-hover:bg-bg-tertiary"}`}
      >
        {inner}
      </Link>
      {add && !collapsed && (
        <Link
          href={add.href}
          aria-label={add.label}
          data-tip={add.label}
          className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-6 text-text-secondary opacity-0 group-hover:opacity-100 hover:text-text-primary focus-visible:opacity-100"
        >
          <Icon name="plus" size={14} />
        </Link>
      )}
    </div>
  );
}

/** Opens and closes by height, so what's below slides instead of jumping. */
function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div data-open={open || undefined} className={s.fold}>
      <div>{children}</div>
    </div>
  );
}

const Line = () => <hr className={`border-border-gray ${s.line}`} />;

function Section({ title, items }: { title: string; items: NavEntry[] }) {
  const [open, setOpen] = useState(true);
  const { collapsed } = useSidebar();
  return (
    <section>
      <Fold open={!collapsed}>
        <h2>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className={`flex h-8 w-full items-center gap-1 rounded-8 px-2 text-[12px] leading-4 font-medium text-text-secondary hover:text-text-primary ${s.label}`}
          >
            {title}
            <Icon name="chevron-down" size={14} className={open ? "" : "-rotate-90"} />
          </button>
        </h2>
      </Fold>
      {/* With only icons showing there's no heading to open it again, so everything shows. */}
      {(open || collapsed) && (
        <div className="flex flex-col gap-px">
          {items.map((item) => (
            <NavItem key={item.label} {...item} />
          ))}
        </div>
      )}
    </section>
  );
}

function WorkspaceName() {
  return (
    <div className="flex grow items-center gap-2 pl-2 font-medium whitespace-nowrap">
      <WorkspaceMark />
      {workspaceInfo.name}
      <Icon name="chevron-up-down" size={14} className="-ml-1 text-text-tertiary" />
    </div>
  );
}

/**
 * Collapsed follows Profound: search moves under the workspace, headings close up, and lines split the groups.
 * Expanded has no lines, and no inbox: the user found the top too busy.
 * The nav scrolls, so a menu opened from `workspace` must render in the top layer.
 */
export function Sidebar({ workspace }: { workspace?: ReactNode }) {
  const { collapsed, moving } = useSidebar();
  const posts = usePosts();
  // The same files the library shows, without any still uploading.
  const media = useMedia()?.filter((file) => !file.deleted && !file.upload).length;
  const content: NavEntry[] = [
    {
      label: "Posts",
      icon: "content",
      count: posts?.filter((post) => !post.trashed).length,
      href: "/posts",
      add: { label: "New post", href: writeHref },
    },
    { label: "Pages", icon: "document", count: 24 },
    { label: "Authors", icon: "user", count: 8 },
  ];
  const toggle = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <nav
      aria-label="Main"
      data-collapsed={collapsed || undefined}
      data-moving={moving || undefined}
      className={`flex shrink-0 flex-col overflow-x-hidden overflow-y-auto py-2 pl-1.5 ${s.nav}`}
    >
      <div className="flex h-8 shrink-0 items-center gap-1 overflow-hidden">
        {/* Whatever goes here needs its logo 8px in, so it sits over the icons when collapsed. */}
        <div className={`flex min-w-0 grow items-center ${collapsed ? "overflow-hidden rounded-8" : ""}`}>{workspace ?? <WorkspaceName />}</div>
        {!collapsed && (
          <span className={`flex size-7 shrink-0 items-center justify-center text-text-tertiary ${s.label}`}>
            <Icon name="search" />
          </span>
        )}
      </div>
      <Fold open={collapsed}>
        <span className="mx-auto mt-2 flex size-7 items-center justify-center text-text-secondary">
          <Icon name="search" />
        </span>
      </Fold>
      <Link
        href={writeHref}
        aria-label="New post"
        data-tip={collapsed ? "New post" : undefined}
        data-side="right"
        className="mt-4 flex h-8 shrink-0 items-center gap-2 overflow-hidden rounded-8 bg-bg-secondary px-2 font-medium whitespace-nowrap shadow-ring hover:bg-bg-tertiary"
      >
        <Icon name="plus" />
        <span className={s.label}>New post</span>
      </Link>
      {collapsed ? <Line /> : <div className="h-4 shrink-0" />}
      <Section title="Content" items={content} />
      {collapsed ? <Line /> : <div className="h-4 shrink-0" />}
      <Section title="Project" items={[{ label: "Media", icon: "image", count: media, href: "/media" }, ...project]} />
      <div className="min-h-4 grow" />
      <div className="flex h-8 shrink-0 items-center justify-between overflow-hidden">
        <button
          type="button"
          aria-label={toggle}
          // No aria-expanded: the label already says it, and the tooltip hides on anything that's open.
          data-tip={toggle}
          data-keys="⌘B"
          data-side={collapsed ? "right" : undefined}
          onClick={toggleSidebar}
          className="flex size-8 shrink-0 items-center justify-center rounded-8 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
        >
          <Icon name="sidebar-collapse" className={collapsed ? "-scale-x-100" : ""} />
        </button>
        {!collapsed && (
          <div className={`mr-px flex h-7 shrink-0 items-center gap-1.5 rounded-8 bg-bg-secondary px-2 font-medium shadow-ring ${s.label}`}>
            <span className="size-1.5 rounded-full bg-green-base" />
            Production
          </div>
        )}
      </div>
    </nav>
  );
}
