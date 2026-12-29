"use client";

import { useEffect } from "react";
import { AppShell } from "@/components/app-shell";
import { Icon } from "@/components/icon";
import { SessionEnded } from "./session-ended";
import { resetSession, setSession, useSession } from "./session";
import { WorkspaceMenu } from "./workspace-menu";

/**
 * The real app shell with a stand-in post, so there is something to lose.
 * The dashed bar isn't part of the design. It sets up each case.
 */
export function SessionLab() {
  const { unsaved } = useSession();

  useEffect(() => resetSession, []);

  return (
    <>
      <AppShell workspace={<WorkspaceMenu />}>
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border-gray px-6 font-medium">
          <Icon name="content" className="text-blue-base" />
          How we price for teams
          <span className="ml-auto flex items-center gap-1.5 font-normal text-text-secondary">
            {unsaved ? (
              "Not saved yet"
            ) : (
              <>
                <Icon name="check" className="text-green-base" />
                Saved
              </>
            )}
          </span>
        </header>
        <div className="mx-auto flex w-full max-w-180 grow flex-col gap-4 px-6 py-12">
          <h1 className="text-[32px] leading-10 font-semibold tracking-[-0.02em]">
            How we price for teams
          </h1>
          <textarea
            aria-label="Post"
            defaultValue={
              "Most teams start with two or three people. A year later there are twenty, and nobody wants to count seats before inviting someone new.\n\nEvery plan has unlimited editors."
            }
            className="grow resize-none bg-transparent text-[15px] leading-6.5 outline-none"
          />
        </div>
        <div className="m-4 flex items-center gap-4 self-center rounded-12 border border-dashed border-fill-tertiary px-4 py-2 text-text-secondary">
          Lab only
          <label className="flex items-center gap-2 text-text-primary">
            <input
              type="checkbox"
              checked={unsaved > 0}
              onChange={(event) => setSession({ unsaved: event.target.checked ? 3 : 0 })}
              className="accent-control-primary"
            />
            3 unsaved changes
          </label>
          <button
            type="button"
            // Keeps the cursor in the post, as when a session ends by itself.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setSession({ ended: true })}
            className="rounded-4 font-medium text-text-primary underline underline-offset-2"
          >
            End the session
          </button>
        </div>
      </AppShell>
      <SessionEnded />
    </>
  );
}
