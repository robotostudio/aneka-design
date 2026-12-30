"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/icon";

/** The languages on Profound's own page. */
const languages = [
  ["🇺🇸", "English"],
  ["🇪🇸", "Español"],
  ["🌎", "Español (Latinoamérica)"],
  ["🇫🇷", "Français"],
  ["🇩🇪", "Deutsch"],
  ["🇮🇹", "Italiano"],
  ["🇵🇹", "Português (PT)"],
  ["🇧🇷", "Português (BR)"],
  ["🇳🇱", "Nederlands"],
  ["🇵🇱", "Polski"],
  ["🇷🇺", "Русский"],
  ["🇺🇦", "Українська"],
  ["🇨🇿", "Čeština"],
  ["🇷🇴", "Română"],
  ["🇹🇷", "Türkçe"],
  ["🇫🇮", "Suomi"],
  ["🇩🇰", "Dansk"],
  ["🇦🇲", "Armenian"],
  ["🇻🇳", "Tiếng Việt"],
  ["🇯🇵", "日本語"],
  ["🇰🇷", "한국어"],
  ["🇨🇳", "简体中文"],
  ["🇹🇼", "繁體中文"],
  ["🇪🇬", "العربية"],
  ["🇮🇳", "हिन्दी"],
  ["🇧🇩", "বাংলা"],
  ["🇮🇩", "Indonesia"],
  ["🇹🇭", "ไทย"],
  ["🇮🇱", "עברית"],
  ["🇬🇷", "Ελληνικά"],
  ["🇹🇿", "Kiswahili"],
] as const;

/** Picking a language changes the label only. The page stays in English. */
export function LanguageMenu() {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!open) return;
    list.current?.focus({ preventScroll: true });
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  // Only on opening. Any later and it would undo the person's own scrolling.
  useLayoutEffect(() => {
    if (open) list.current?.children[picked]?.scrollIntoView({ block: "nearest" });
  }, [open, picked]);

  function show() {
    setActive(picked);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  function pick(index: number) {
    setPicked(index);
    close();
  }

  function move(index: number) {
    const next = Math.max(0, Math.min(languages.length - 1, index));
    setActive(next);
    list.current?.children[next]?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(event: KeyboardEvent) {
    const actions: Record<string, () => void> = {
      ArrowDown: () => move(active + 1),
      ArrowUp: () => move(active - 1),
      Home: () => move(0),
      End: () => move(languages.length - 1),
      Enter: () => pick(active),
      " ": () => pick(active),
      Escape: close,
    };
    if (event.key === "Tab") return setOpen(false);
    if (actions[event.key]) {
      event.preventDefault();
      return actions[event.key]();
    }
    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey) {
      // A letter jumps to the next language that starts with it.
      const order = languages.map((_, i) => (active + 1 + i) % languages.length);
      const match = order.find((i) =>
        languages[i][1].toLowerCase().startsWith(event.key.toLowerCase()),
      );
      if (match !== undefined) move(match);
    }
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`Language: ${languages[picked][1]}`}
        onClick={() => (open ? close() : show())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            show();
          }
        }}
        className="flex items-center gap-2 rounded-4 px-2 py-1 whitespace-nowrap text-text-secondary transition-colors duration-150 hover:bg-bg-tertiary hover:text-text-primary aria-expanded:bg-bg-tertiary"
      >
        {/* Profound's translate icon. */}
        <svg aria-hidden viewBox="0 0 24 24" fill="none" className="size-3 shrink-0">
          <path
            d="M4 6L12 6M8 6V4M12.0008 14.0003C8.11407 13.0287 6.11567 10.6408 5.54688 6.37793M4.0001 13.9998C7.88484 13.0286 9.88317 10.6426 10.4531 6.38379M14.5 17.0002H19.5M13 19.0002L16.0784 11.6891C16.4219 10.8732 17.5781 10.8732 17.9216 11.6891L21 19.0002"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {languages[picked][1]}
        <Icon name="chevron-up-down" size={12} />
      </button>
      {open && (
        <ul
          ref={list}
          id={id}
          role="listbox"
          tabIndex={-1}
          aria-label="Language"
          aria-activedescendant={`${id}-${active}`}
          onKeyDown={onKeyDown}
          className="absolute bottom-full left-0 mb-2.5 max-h-75 w-50.5 overflow-y-auto overscroll-contain rounded-12 bg-bg-primary p-1 text-text-primary shadow-popover outline-none"
        >
          {languages.map(([flag, name], i) => (
            <li
              key={name}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === picked}
              onPointerMove={() => setActive(i)}
              onClick={() => pick(i)}
              className={`flex h-8.5 cursor-pointer items-center gap-3 rounded-8 px-2 ${
                i === active ? "bg-bg-tertiary" : ""
              }`}
            >
              <span aria-hidden>{flag}</span>
              <span className="truncate">{name}</span>
              {i === picked && <Icon name="check" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
