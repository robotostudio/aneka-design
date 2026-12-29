import type { CSSProperties, ReactNode } from "react";
import { BrandPanel } from "./brand-panel";
import { Logo } from "./logo";
import { SignInFooter } from "./sign-in-footer";
import { StoryPanel } from "./story-panel";

export function SignInLayout({
  children,
  start = "top",
  panel = "story",
  quiet = false,
}: {
  children: ReactNode;
  /** "cards" is the earlier panel, kept for the lab. */
  panel?: "story" | "cards";
  /** Lets the panel settle, so it doesn't pull the eye from a password. */
  quiet?: boolean;
  /** "top" matches Profound, footer included. "card" lines up with the panel's card, for the lab. */
  start?: "top" | "card";
}) {
  const likeProfound = start === "top";
  return (
    <div
      className="flex min-h-dvh flex-col"
      style={{ "--footer": likeProfound ? "64px" : "0px" } as CSSProperties}
    >
      <div className="grid grow lg:grid-cols-2">
        <main className="relative px-6 pb-12">
          <div className="mx-auto max-w-110">
            <Logo className="absolute top-14 h-6" />
            <div className={likeProfound ? "pt-30" : "pt-[max(136px,calc(50dvh-170px))]"}>
              {children}
            </div>
          </div>
        </main>
        {panel === "story" ? <StoryPanel quiet={quiet} /> : <BrandPanel />}
      </div>
      {likeProfound && <SignInFooter />}
    </div>
  );
}
