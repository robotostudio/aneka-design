"use client";

import { useSyncExternalStore } from "react";
import { workspace } from "@/lib/workspace";

/**
 * The faked session, shared by the app. Kept in memory, so a reload starts fresh.
 * `unsaved` is above 0 while there are words that can't save. Write sets it. Those
 * words stay in the browser, so nothing here should say they'll be lost.
 */
type Session = { ended: boolean; unsaved: number };

const fresh: Session = { ended: false, unsaved: 0 };
let session = fresh;
const listeners = new Set<() => void>();

export function setSession(next: Partial<Session>) {
  session = { ...session, ...next };
  listeners.forEach((listener) => listener());
}

export const resetSession = () => setSession(fresh);

export function useSession() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => session,
    () => fresh,
  );
}

export const account = { name: "Maya Chen", email: `maya@${workspace.domain}`, workspace: workspace.name };
