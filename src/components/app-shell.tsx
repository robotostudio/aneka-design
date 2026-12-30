"use client";

import type { CSSProperties, ReactNode } from "react";
import { SessionEnded } from "@/sections/sign-in/session-ended";
import { WorkspaceMenu } from "@/sections/sign-in/workspace-menu";
import { Tooltips } from "@/sections/write/tooltips";
import { Sidebar } from "./sidebar";
import { useSidebar, useSidebarShortcut } from "./use-sidebar";

export function AppShell({
  children,
  workspace = <WorkspaceMenu />,
}: {
  children: ReactNode;
  /** Replaces the workspace name at the top of the sidebar. */
  workspace?: ReactNode;
}) {
  const { collapsed } = useSidebar();
  useSidebarShortcut();
  return (
    // --panel-left is where the content panel starts. Use it to centre fixed things, like toasts, on the panel.
    <div className="flex h-dvh p-1.5 [html[data-sidebar=collapsed]_&]:[--panel-left:66px]!" style={{ "--panel-left": collapsed ? "66px" : "246px" } as CSSProperties}>
      <Sidebar workspace={workspace} />
      <main className="flex min-w-0 grow flex-col overflow-y-auto rounded-12 bg-bg-primary shadow-ring">
        {children}
      </main>
      {/* Shows nothing until the session ends. Add ?session=ended to any address to see it. */}
      <SessionEnded />
      {/* For anything with data-tip, and data-keys for its shortcut. */}
      <Tooltips />
    </div>
  );
}
