"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Done,
  FieldHint,
  headingStyle,
  Label,
  LockedEmail,
  MorphButton,
  PasswordBox,
  Spinner,
} from "./parts";
import { resetAddress } from "./reset-email-address";
import { openApp, warm } from "./open-app";
import { SignInLayout } from "./sign-in-layout";
import { MIN_PASSWORD } from "./use-sign-in";

const SAVE_MS = 700;
const SAVED_MS = 800;

/** Where the link in the reset email lands. Nothing typed is stored or sent. */
export function NewPasswordScreen() {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [password, setPassword] = useState("");
  const [stage, setStage] = useState<"typing" | "saving" | "saved">("typing");
  const [tooShort, setTooShort] = useState(false);
  const longEnough = password.length >= MIN_PASSWORD;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => warm(router, "/posts"), [router]);

  function save() {
    if (stage !== "typing") return;
    if (!longEnough) {
      setTooShort(true);
      field.current?.focus();
      return;
    }
    setStage("saving");
    timer.current = setTimeout(() => {
      setStage("saved");
      timer.current = setTimeout(() => openApp(router, "/posts"), SAVED_MS);
    }, SAVE_MS);
  }

  return (
    <SignInLayout quiet={password !== ""}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <h1 className={headingStyle}>Choose a new password</h1>
        <p className="mt-4 text-[14px] leading-6 text-text-secondary">You&apos;ll be signed in right after.</p>

        <div className="mt-10 mb-2">
          <Label htmlFor="email">Email</Label>
        </div>
        <LockedEmail email={resetAddress()} />

        <div className="mt-5 mb-2">
          <Label htmlFor="new-password">New password</Label>
        </div>
        <PasswordBox
          ref={field}
          id="new-password"
          name="new-password"
          autoComplete="new-password"
          autoFocus
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setTooShort(false);
          }}
          readOnly={stage !== "typing"}
          aria-invalid={tooShort}
          aria-describedby="new-password-rule"
        />
        <FieldHint
          id="new-password-rule"
          hint="At least 8 characters"
          error={tooShort && "Use at least 8 characters"}
          done={longEnough}
        />

        <div className="mt-5">
          <MorphButton
            active={stage === "typing" ? 0 : stage === "saving" ? 1 : 2}
            busy={stage !== "typing"}
          >
            {[
              "Save and sign in",
              <Spinner key="spinner" />,
              <Done key="saved">New password saved</Done>,
            ]}
          </MorphButton>
        </div>
      </form>
    </SignInLayout>
  );
}
