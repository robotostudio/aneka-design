"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CheckEmail } from "./check-email";
import { headingStyle, MorphButton, Spinner, TextButton } from "./parts";
import { resetAddress } from "./reset-email-address";
import { SignInLayout } from "./sign-in-layout";

const SEND_MS = 600;

/** A reset link that's been used or is over an hour old. */
export function LinkExpiredScreen({ emailHref }: { emailHref: string }) {
  const router = useRouter();
  const email = resetAddress();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [stage, setStage] = useState<"expired" | "sending" | "sent">("expired");

  useEffect(() => () => clearTimeout(timer.current), []);

  const toSignIn = () => router.push("/sign-in");

  return (
    <SignInLayout>
      {stage === "sent" ? (
        <CheckEmail email={email} emailHref={emailHref} onBack={toSignIn} />
      ) : (
        <>
          <h1 className={headingStyle}>This link no longer works</h1>
          <p className="mt-4 text-[14px] leading-6 text-text-secondary">
            Links work once, for an hour. We can send a new one to{" "}
            <span className="break-words text-text-primary">{email}</span>.
          </p>
          <div className="mt-10 mb-6">
            <MorphButton
              type="button"
              active={stage === "sending" ? 1 : 0}
              busy={stage === "sending"}
              onClick={() => {
                if (stage === "sending") return;
                setStage("sending");
                timer.current = setTimeout(() => setStage("sent"), SEND_MS);
              }}
            >
              {["Send a new link", <Spinner key="spinner" />]}
            </MorphButton>
          </div>
          <TextButton onClick={toSignIn}>Back to sign in</TextButton>
        </>
      )}
    </SignInLayout>
  );
}
