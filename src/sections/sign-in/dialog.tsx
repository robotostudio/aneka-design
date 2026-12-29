"use client";

import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { Icon } from "@/components/icon";
import s from "./sign-in.module.css";

/** The browser returns focus by itself, but loses the place in the text. */
function rememberCursor() {
  const field = document.activeElement;
  if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) {
    const { selectionStart, selectionEnd } = field;
    return () => {
      // Null for fields without a cursor, such as checkboxes.
      if (selectionStart !== null) field.setSelectionRange(selectionStart, selectionEnd);
    };
  }
  const selection = getSelection();
  const range = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : undefined;
  return () => {
    if (!range?.startContainer.isConnected) return;
    selection?.removeAllRanges();
    selection?.addRange(range);
  };
}

/**
 * Palermo's structured dialog, on the browser's own <dialog>. That holds focus
 * inside, and puts it back where it was on close.
 * Without onClose there's no close button and Escape does nothing.
 */
export function Dialog({
  title,
  description,
  initialFocus,
  onClose,
  children,
  footer,
}: {
  title: string;
  description: ReactNode;
  initialFocus: RefObject<HTMLElement | null>;
  onClose?: () => void;
  children?: ReactNode;
  footer: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  // A layout effect, because focus only goes back if it closes before it's removed.
  useLayoutEffect(() => {
    const dialog = ref.current;
    const putCursorBack = rememberCursor();
    dialog?.showModal();
    initialFocus.current?.focus();
    return () => {
      dialog?.close();
      putCursorBack();
    };
  }, [initialFocus]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      aria-describedby="dialog-description"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        onClose?.();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
      className={`m-auto w-110 max-w-[calc(100vw-32px)] rounded-16 bg-bg-base text-text-primary shadow-popover ${s.dialog}`}
    >
      <div>
        <header className="px-5 pt-5">
          <div className="flex h-6 items-center justify-between">
            <h2 id="dialog-title" className="text-[14px] leading-5 font-medium">
              {title}
            </h2>
            {onClose && (
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="flex size-6 items-center justify-center rounded-8 text-text-tertiary transition-colors duration-150 hover:bg-bg-tertiary hover:text-text-primary"
              >
                <Icon name="close" />
              </button>
            )}
          </div>
          <p id="dialog-description" className="mt-2 text-text-secondary">
            {description}
          </p>
        </header>
        {children && <div className="px-5 pt-5">{children}</div>}
        <footer className="mt-5 flex justify-end gap-2 border-t border-fill-quaternary p-5">
          {footer}
        </footer>
      </div>
    </dialog>
  );
}
