import type { ReactNode } from "react";
import { SessionEnded } from "@/sections/sign-in/session-ended";
import { WorkspaceMenu } from "@/sections/sign-in/workspace-menu";
import { Sidebar } from "./sidebar";

export function AppShell({
  children,
  workspace = <WorkspaceMenu />,
}: {
  children: ReactNode;
  /** Replaces the workspace name at the top of the sidebar. */
  workspace?: ReactNode;
}) {
  return (
    <div className="flex h-dvh p-1.5">
      <Sidebar workspace={workspace} />
      <main className="flex min-w-0 grow flex-col overflow-y-auto rounded-12 bg-bg-primary shadow-ring">
        {children}
      </main>
      <SessionEnded />
    </div>
  );
}
