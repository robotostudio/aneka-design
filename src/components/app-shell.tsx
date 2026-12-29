import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh p-1.5">
      <Sidebar />
      <main className="flex min-w-0 grow flex-col overflow-y-auto rounded-12 bg-bg-primary shadow-ring">
        {children}
      </main>
    </div>
  );
}
