"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icon";

const content: NavEntry[] = [
  { label: "Posts", icon: "content", count: 61, href: "/posts" },
  { label: "Pages", icon: "document", count: 24 },
  { label: "Authors", icon: "user", count: 8 },
];

const project: NavEntry[] = [
  { label: "Media", icon: "image", count: 218, href: "/media" },
  { label: "Categories", icon: "layout-grid" },
  { label: "Review", icon: "checklist" },
  { label: "Schema", icon: "braces" },
  { label: "Trash", icon: "trash" },
];

/** An entry without an href has no screen in the demo, so it can't be clicked. */
type NavEntry = { label: string; icon: IconName; count?: number; href?: string };

function NavItem({ label, icon, count, href }: NavEntry) {
  const selected = usePathname() === href;
  const className = `flex h-8 items-center gap-2 rounded-8 px-2 ${
    selected
      ? "bg-control-selected text-text-primary"
      : "text-text-secondary"
  } ${href && !selected ? "hover:bg-bg-tertiary" : ""}`;
  const inner = (
    <>
      <Icon name={icon} />
      <span className="min-w-0 grow truncate">{label}</span>
      {count !== undefined && (
        <span className="text-[12px] leading-4 text-text-tertiary tabular-nums">
          {count}
        </span>
      )}
    </>
  );
  return href ? (
    <Link href={href} aria-current={selected ? "page" : undefined} className={className}>
      {inner}
    </Link>
  ) : (
    <div className={className}>{inner}</div>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <h2 className="flex h-8 items-center px-2 text-[12px] leading-4 font-medium text-text-secondary">
      {children}
    </h2>
  );
}

function WorkspaceName() {
  return (
    <div className="flex grow items-center gap-2 pl-2.5 font-medium">
      <span className="flex size-4 items-center justify-center rounded-4 bg-control-primary text-[10px] font-bold text-text-inverse">
        A
      </span>
      Acme Marketing
      <Icon name="chevron-up-down" size={14} className="text-text-secondary" />
    </div>
  );
}

/** The nav scrolls, so a menu opened from `workspace` must render in the top layer. */
export function Sidebar({ workspace }: { workspace?: ReactNode }) {
  return (
    <nav className="flex w-60 shrink-0 flex-col overflow-y-auto py-2 pr-3 pl-1.5">
      <div className="flex h-8 shrink-0 items-center gap-1">
        {workspace ?? <WorkspaceName />}
        <span className="flex size-7 items-center justify-center text-text-secondary">
          <Icon name="search" />
        </span>
        <span className="flex size-7 items-center justify-center text-text-secondary">
          <Icon name="inbox" />
        </span>
      </div>
      <Link
        href="/write"
        className="mt-3 flex h-8 shrink-0 items-center gap-2 rounded-8 bg-bg-secondary px-2 font-medium shadow-ring hover:bg-bg-tertiary"
      >
        <Icon name="plus" />
        New post
      </Link>
      <hr className="mt-3 mb-1 border-border-gray" />
      <Heading>Content</Heading>
      <div className="flex flex-col gap-px">
        {content.map((item) => (
          <NavItem key={item.label} {...item} />
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-px">
        <Heading>Project</Heading>
        {project.map((item) => (
          <NavItem key={item.label} {...item} />
        ))}
      </div>
      <div className="grow" />
      <div className="flex h-8 shrink-0 items-center justify-end">
        <div className="flex h-7 items-center gap-1.5 rounded-8 bg-bg-secondary px-2 font-medium shadow-ring">
          <span className="size-1.5 rounded-full bg-green-base" />
          Production
        </div>
      </div>
    </nav>
  );
}
