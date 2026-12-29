"use client";

import { useSyncExternalStore } from "react";

/**
 * The faked session, shared by the app. Kept in memory, so a reload starts fresh.
 * `unsaved` is how many changes haven't saved yet. Write can set it.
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

export const account = { name: "Maya Chen", email: "maya@acme.com", workspace: "Acme Marketing" };

export const changes = (count: number) => (count === 1 ? "1 change" : `${count} changes`);
