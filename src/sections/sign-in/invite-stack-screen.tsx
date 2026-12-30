"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { invite } from "./invite";
import {
  Done,
  FieldHint,
  headingStyle,
  Label,
  Layers,
  MorphButton,
  PasswordBox,
  Reveal,
  Spinner,
  TextBox,
} from "./parts";
import { SignInLayout } from "./sign-in-layout";
import { MIN_PASSWORD } from "./use-sign-in";

const JOIN_MS = 700;
const JOINED_MS = 1000;

/**
 * First time in. Name, then password opening beneath it, as sign-in does.
 * The name needs no checking, so there's no wait and it stays editable.
 */
export function InviteStackScreen() {
  const router = useRouter();
  const nameField = useRef<HTMLInputElement>(null);
  const passwordField = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"name" | "password">("name");
  const [stage, setStage] = useState<"typing" | "joining" | "joined">("typing");
  const [wrong, setWrong] = useState<"name" | "password">();
  const onPassword = step === "password";
  const longEnough = password.length >= MIN_PASSWORD;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (step === "password") passwordField.current?.focus({ preventScroll: true });
  }, [step]);

  function submit() {
    if (stage !== "typing") return;
    if (!name.trim()) {
      setWrong("name");
      nameField.current?.focus();
      return;
    }
    if (!onPassword) return setStep("password");
    if (!longEnough) {
      setWrong("password");
      passwordField.current?.focus();
      return;
    }
    setStage("joining");
    timer.current = setTimeout(() => {
      setStage("joined");
      timer.current = setTimeout(() => router.push("/posts"), JOINED_MS);
    }, JOIN_MS);
  }

  return (
    <SignInLayout>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <h1 className={headingStyle}>
          <Layers active={onPassword ? 1 : 0}>{["What's your name?", "Choose a password"]}</Layers>
        </h1>
        <p className="mt-4 text-[14px] leading-6 text-text-secondary">
          You&apos;re joining <span className="text-text-primary">{invite.project}</span> as{" "}
          <span className="break-words text-text-primary">{invite.email}</span>.
        </p>
        {/* Tells password managers which account the new password is for. */}
        <input type="text" name="email" autoComplete="username" value={invite.email} readOnly hidden />

        <div className="mt-10 mb-2">
          <Label htmlFor="name">Name</Label>
        </div>
        <TextBox
          ref={nameField}
          id="name"
          name="name"
          autoComplete="name"
          autoFocus
          spellCheck={false}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setWrong(undefined);
          }}
          readOnly={stage !== "typing"}
          aria-invalid={wrong === "name"}
          aria-describedby="name-hint"
        />
        <FieldHint
          id="name-hint"
          hint="Your team sees this next to your work"
          error={wrong === "name" && "Enter your name"}
        />

        <Reveal open={onPassword}>
          <div className="pt-5 pb-1">
            <div className="mb-2">
              <Label htmlFor="new-password">Password</Label>
            </div>
            <PasswordBox
              asked={onPassword}
              ref={passwordField}
              id="new-password"
              name="new-password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setWrong(undefined);
              }}
              readOnly={stage !== "typing"}
              aria-invalid={wrong === "password"}
              aria-describedby="new-password-rule"
            />
            <FieldHint
              id="new-password-rule"
              hint="At least 8 characters"
              error={wrong === "password" && "Use at least 8 characters"}
              done={longEnough}
            />
          </div>
        </Reveal>

        <div className="mt-5">
          <MorphButton
            active={stage === "joined" ? 3 : stage === "joining" ? 2 : onPassword ? 1 : 0}
            busy={stage !== "typing"}
          >
            {[
              "Continue",
              `Join ${invite.project}`,
              <Spinner key="spinner" />,
              <Done key="joined">Welcome, {name.trim().split(/\s+/)[0]}</Done>,
            ]}
          </MorphButton>
        </div>
      </form>
    </SignInLayout>
  );
}
