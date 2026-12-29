"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Dialog } from "./dialog";
import { account, changes, resetSession, useSession } from "./session";

function Mark({ round = false }: { round?: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-4 shrink-0 items-center justify-center bg-control-primary text-[10px] font-bold text-text-inverse ${round ? "rounded-full" : "rounded-4"}`}
    >
      A
    </span>
  );
}

/** Palermo's appearance icon. It's part filled, which the shared Icon can't draw. */
function ThemeIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" className="size-4">
      <circle cx={12} cy={12} r={9} stroke="currentColor" strokeWidth={2} />
      <path
        d="M12 8C9.79086 8 8 9.79086 8 12C8 14.2091 9.79086 16 12 16V21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3V8ZM12 8C14.2091 8 16 9.79086 16 12C16 14.2091 14.2091 16 12 16V8Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Without onClick there's no screen for it in the demo, so it can't be clicked. */
function Item({
  icon,
  end,
  onClick,
  children,
}: {
  icon: ReactNode;
  end?: ReactNode;
  onClick?: () => void;
  children: ReactNode;
}) {
  const className = "flex h-8.5 w-full items-center gap-2 rounded-8 px-2 text-left font-medium";
  const inner = (
    <>
      <span className="flex shrink-0 text-text-secondary">{icon}</span>
      <span className="min-w-0 grow truncate">{children}</span>
      {end && <span className="flex shrink-0 text-text-tertiary">{end}</span>}
    </>
  );
  return onClick ? (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`${className} outline-none hover:bg-bg-tertiary focus-visible:bg-bg-tertiary`}
    >
      {inner}
    </button>
  ) : (
    <div role="menuitem" aria-disabled className={className}>
      {inner}
    </div>
  );
}

/** Profound's workspace menu, with the entries Aneka has. */
export function WorkspaceMenu() {
  const router = useRouter();
  const id = useId();
  const { unsaved } = useSession();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const stay = useRef<HTMLButtonElement>(null);
  const byKeyboard = useRef(false);
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // In the browser's top layer, so the sidebar's scrolling can't cut it off.
  useEffect(() => {
    const element = menu.current;
    const trigger = button.current;
    if (!open || !element || !trigger) return;
    const { left, bottom } = trigger.getBoundingClientRect();
    element.style.left = `${left}px`;
    element.style.top = `${bottom + 10}px`;
    element.showPopover();
    // Only the keyboard needs a row picked out. With a mouse, nothing is highlighted yet.
    (byKeyboard.current ? element.querySelector("button") : element)?.focus();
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
        onClick={(event) => {
          byKeyboard.current = event.detail === 0;
          setOpen(!open);
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown") return;
          event.preventDefault();
          byKeyboard.current = true;
          setOpen(true);
        }}
        className="flex h-8 min-w-0 grow items-center gap-2 rounded-8 pr-0.5 pl-2 text-left font-medium transition-colors duration-150 hover:bg-bg-tertiary aria-expanded:bg-bg-tertiary"
      >
        <Mark />
        <span className="truncate">{account.workspace}</span>
        <Icon name="chevron-up-down" size={14} className="-ml-1 text-text-secondary" />
      </button>

      <div
        ref={menu}
        id={id}
        role="menu"
        tabIndex={-1}
        aria-label={account.workspace}
        popover="manual"
        onKeyDown={(event) => {
          if (event.key === "Tab") setOpen(false);
          if (event.key === "Escape") {
            setOpen(false);
            button.current?.focus();
          }
          const items = [...event.currentTarget.querySelectorAll<HTMLElement>("button")];
          const at = items.indexOf(document.activeElement as HTMLElement);
          const next = { ArrowDown: at + 1, ArrowUp: Math.max(at, 0) - 1, Home: 0, End: -1 }[event.key];
          if (next === undefined) return;
          event.preventDefault();
          items.at(next % items.length)?.focus();
        }}
        className="fixed inset-auto m-0 w-62.5 rounded-12 bg-bg-primary p-1 text-text-primary shadow-menu outline-none"
      >
        <p className="flex h-8 items-center px-2 text-[12px] leading-4 text-text-tertiary">
          <span className="truncate">{account.email}</span>
        </p>
        <Item
          icon={<Mark round />}
          onClick={() => {
            setOpen(false);
            button.current?.focus();
          }}
        >
          {account.workspace}
        </Item>
        <Item icon={<Icon name="settings" />}>Settings</Item>
        <Item icon={<ThemeIcon />} end={<Icon name="chevron-right" />}>
          Theme
        </Item>
        <div role="separator" className="-mx-1 my-1 h-px bg-fill-quaternary" />
        <Item
          icon={<Icon name="logout" />}
          onClick={() => {
            setOpen(false);
            if (unsaved === 0) return leave();
            button.current?.focus();
            setConfirming(true);
          }}
        >
          Log out
        </Item>
      </div>

      {confirming && (
        <Dialog
          title="Log out without saving?"
          initialFocus={stay}
          description={`${changes(unsaved)} ${unsaved === 1 ? "hasn't" : "haven't"} saved yet. If you log out now, you'll lose ${unsaved === 1 ? "it" : "them"}.`}
          onClose={() => setConfirming(false)}
          footer={
            <>
              <Button ref={stay} onClick={() => setConfirming(false)}>
                Stay logged in
              </Button>
              <Button mode="destructive" onClick={leave}>
                Log out
              </Button>
            </>
          }
        />
      )}
    </>
  );
}
