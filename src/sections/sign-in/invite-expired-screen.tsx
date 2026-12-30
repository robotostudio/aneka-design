"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { invite } from "./invite";
import { Done, headingStyle, MorphButton, Spinner } from "./parts";
import { SignInLayout } from "./sign-in-layout";

const ASK_MS = 600;

/** Only the person who invited you can renew it, so this asks them. */
export function InviteExpiredScreen() {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [stage, setStage] = useState<"expired" | "asking" | "asked">("expired");

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <SignInLayout>
      <h1 className={headingStyle}>This invite no longer works</h1>
      <p className="mt-4 text-[14px] leading-6 text-text-secondary">
        Invites work once, for 7 days. We can ask {invite.from} to send a new one to{" "}
        <span className="break-words text-text-primary">{invite.email}</span>.
      </p>
      <div className="mt-10 mb-6">
        <MorphButton
          type="button"
          active={stage === "expired" ? 0 : stage === "asking" ? 1 : 2}
          busy={stage !== "expired"}
          onClick={() => {
            if (stage !== "expired") return;
            setStage("asking");
            timer.current = setTimeout(() => setStage("asked"), ASK_MS);
          }}
        >
          {[
            `Ask ${invite.fromFirstName} for a new invite`,
            <Spinner key="spinner" />,
            <Done key="asked">We&apos;ve asked {invite.fromFirstName}</Done>,
          ]}
        </MorphButton>
      </div>
      <p className="text-text-secondary">
        Already joined?{" "}
        <Link href="/sign-in" className="rounded-4 text-text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </SignInLayout>
  );
}
