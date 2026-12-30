import Link from "next/link";
import type { ReactNode } from "react";
import { Logo, LogoMark } from "./logo";

/** An email as it opens in someone's inbox. */
export function EmailFrame({
  subject,
  to,
  body,
  action,
  href,
  footnote,
}: {
  subject: string;
  to: string;
  body: ReactNode;
  action: string;
  href: string;
  footnote: string;
}) {
  return (
    <main className="mx-auto max-w-150 px-6 py-20">
      <h1 className="text-[18px] leading-6 font-semibold tracking-[-0.014em]">{subject}</h1>
      <div className="mt-4 flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-bg-quaternary">
          <LogoMark className="size-4" />
        </span>
        <div className="min-w-0 grow">
          <p className="font-medium">Profound</p>
          <p className="truncate text-text-secondary">to {to}</p>
        </div>
        <p className="shrink-0 self-start text-text-secondary">Just now</p>
      </div>
      <article className="mt-6 rounded-12 bg-bg-primary p-8 text-[15px] leading-6 shadow-ring">
        <Logo className="h-5" />
        <p className="mt-6">{body}</p>
        <Link
          href={href}
          className="mt-6 inline-flex h-9.5 items-center rounded-8 bg-control-primary px-4 text-[13px] font-medium text-text-inverse transition-[background-color,scale] duration-150 ease-out hover:bg-text-primary active:scale-[0.98]"
        >
          {action}
        </Link>
        <p className="mt-6 text-[13px] leading-5 text-text-secondary">{footnote}</p>
      </article>
    </main>
  );
}
