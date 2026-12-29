"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Dialog } from "./dialog";
import { account, changes, resetSession, useSession } from "./session";
import s from "./sign-in.module.css";

/** The workspace name at the top left, with sign out inside. */
export function WorkspaceMenu() {
  const router = useRouter();
  const id = useId();
  const { unsaved } = useSession();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const stay = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // In the browser's top layer, so the sidebar's scrolling can't cut it off.
  useEffect(() => {
    const element = menu.current;
    const trigger = button.current;
    if (!open || !element || !trigger) return;
    const { left, bottom } = trigger.getBoundingClientRect();
    element.style.left = `${left}px`;
    element.style.top = `${bottom + 4}px`;
    element.showPopover();
    element.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!element.contains(target) && !trigger.contains(target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      if (element.matches(":popover-open")) element.hidePopover();
    };
  }, [open]);

  function leave() {
    resetSession();
    router.push("/sign-in");
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown") return;
          event.preventDefault();
          setOpen(true);
        }}
        className="flex h-8 min-w-0 grow items-center gap-2 rounded-8 pr-0.5 pl-2 text-left font-medium transition-colors duration-150 hover:bg-bg-tertiary aria-expanded:bg-bg-tertiary"
      >
        <span
          aria-hidden
          className="flex size-4 shrink-0 items-center justify-center rounded-4 bg-control-primary text-[10px] font-bold text-text-inverse"
        >
          A
        </span>
        <span className="truncate">{account.workspace}</span>
        <Icon name="chevron-up-down" size={14} className="-ml-1 text-text-secondary" />
      </button>

      <div
        ref={menu}
        id={id}
        role="menu"
        aria-label={account.workspace}
        popover="manual"
        onKeyDown={(event) => {
          if (event.key === "Tab") setOpen(false);
          if (event.key !== "Escape") return;
          setOpen(false);
          button.current?.focus();
        }}
        className={`fixed inset-auto m-0 w-60 rounded-12 bg-bg-primary p-1 text-text-primary shadow-popover ${s.menu}`}
      >
        <div className="px-2 py-2">
          <p className="truncate font-medium">{account.name}</p>
          <p className="truncate text-text-secondary">{account.email}</p>
        </div>
        <div role="separator" className="-mx-1 my-1 h-px bg-fill-quaternary" />
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpen(false);
            if (unsaved === 0) return leave();
            button.current?.focus();
            setConfirming(true);
          }}
          className="flex h-8.5 w-full items-center rounded-8 px-2 text-left font-medium outline-none hover:bg-bg-tertiary focus-visible:bg-bg-tertiary"
        >
          Sign out
        </button>
      </div>

      {confirming && (
        <Dialog
          title="Sign out without saving?"
          initialFocus={stay}
          description={`${changes(unsaved)} ${unsaved === 1 ? "hasn't" : "haven't"} saved yet. If you sign out now, you'll lose ${unsaved === 1 ? "it" : "them"}.`}
          onClose={() => setConfirming(false)}
          footer={
            <>
              <Button ref={stay} onClick={() => setConfirming(false)}>
                Stay signed in
              </Button>
              <Button mode="destructive" onClick={leave}>
                Sign out
              </Button>
            </>
          }
        />
      )}
    </>
  );
}
