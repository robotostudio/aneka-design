"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { clock, saveNow, useWrite } from "./store";
import s from "./write.module.css";

/** Never says Saved while there are words that aren't. */
export function SaveStatus() {
  const { status, savedAt, dirty, dirtySince } = useWrite();
  if (status === "new") return null;
  if (status === "saving") return <span className="text-text-tertiary">Saving</span>;
  if (status === "saved")
    return <span className="text-text-tertiary tabular-nums">Saved {clock(savedAt)}</span>;
  const since = dirty ? ` · Not saved since ${clock(savedAt ?? dirtySince)}` : "";
  return (
    <span className="flex items-center gap-1.5 text-text-secondary tabular-nums">
      <Icon name="warning" className={status === "failed" ? "text-red-base" : "text-amber-base"} />
      {status === "failed" ? "Couldn't save" : "Offline"}
      {since}
    </span>
  );
}

export type Notice = { id: number; title: string; detail?: string; undo?: () => void };

/** One spot at the bottom for anything that needs saying. It never moves the text. */
export function Notices({
  notice,
  onClose,
  copyText,
  children,
}: {
  notice?: Notice;
  onClose: () => void;
  copyText: () => void;
  /** The AI bar, which stays below whatever is said. */
  children?: ReactNode;
}) {
  const { status, dirty } = useWrite();
  const [copied, setCopied] = useState(false);
  // Trying again doesn't mean it's working again.
  const [failing, setFailing] = useState(false);
  if (status !== "saving" && failing !== (status === "failed")) setFailing(status === "failed");

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(onClose, 9000);
    return () => clearTimeout(timer);
  }, [notice, onClose]);

  const pill = `pointer-events-auto flex min-h-12 items-center gap-3 rounded-16 bg-bg-secondary py-2.5 pr-2.5 pl-4 shadow-menu ${s.notice}`;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 flex flex-col items-center gap-2 px-6">
      {/* Only what's said here is read out. The AI bar announces its own. */}
      <div aria-live="polite" className="flex flex-col items-center gap-2">
        {notice && (
          <div key={notice.id} className={pill}>
            <p>
              <span className="font-medium">{notice.title}</span>
              {notice.detail && <span className="text-text-secondary"> {notice.detail}</span>}
            </p>
            <div className="flex gap-1">
              {notice.undo && (
                <Button
                  mode="tertiary"
                  onClick={() => {
                    notice.undo?.();
                    onClose();
                  }}
                >
                  Undo
                </Button>
              )}
              <Button mode="ghost" aria-label="Dismiss" start={<Icon name="close" />} onClick={onClose} />
            </div>
          </div>
        )}
        {status === "offline" && (
          <div className={`${pill} pr-4!`}>
            <Icon name="warning" className="text-amber-base" />
            <p>
              <span className="font-medium">You&apos;re offline.</span>{" "}
              <span className="text-text-secondary">
                {dirty
                  ? "Keep writing. Your words are in this browser and will save when you're back."
                  : "Keep writing. It'll save when you're back."}
              </span>
            </p>
          </div>
        )}
        {/* The pill below comes and goes with each try. This is said once, until it saves. */}
        <p className="sr-only">
          {failing && "Your latest words aren't saved. They're kept in this browser, and we'll keep trying."}
          {copied && " Copied"}
        </p>
      </div>
      {status === "failed" && (
        <div className={pill}>
          <Icon name="warning" className="text-red-base" />
          <p>
            <span className="font-medium">Your latest words aren&apos;t saved.</span>{" "}
            <span className="text-text-secondary">They&apos;re kept in this browser, and we&apos;ll keep trying.</span>
          </p>
          <div className="flex gap-1">
            <Button
              mode="ghost"
              onClick={() => {
                copyText();
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              }}
            >
              {copied ? "Copied" : "Copy text"}
            </Button>
            <Button mode="tertiary" onClick={saveNow}>
              Try now
            </Button>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
