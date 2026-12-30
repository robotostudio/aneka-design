"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { invite } from "./invite";
import {
  Done,
  FieldHint,
  headingStyle,
  Label,
  LockedEmail,
  MorphButton,
  PasswordBox,
  Spinner,
  TextBox,
  TextButton,
} from "./parts";
import { openApp, warm } from "./open-app";
import { SignInLayout } from "./sign-in-layout";
import s from "./sign-in.module.css";
import { MIN_PASSWORD } from "./use-sign-in";

const JOIN_MS = 700;
const JOINED_MS = 1000;

/**
 * First time in, on the same two screens as sign-in: name, then password.
 * The name needs no checking, so Continue doesn't wait.
 */
export function InviteScreen() {
  const router = useRouter();
  const nameField = useRef<HTMLInputElement>(null);
  const passwordField = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"name" | "password">("name");
  const [stage, setStage] = useState<"typing" | "joining" | "joined">("typing");
  const [wrong, setWrong] = useState(false);
  const shownStep = useRef(step);
  const onPassword = step === "password";
  const longEnough = password.length >= MIN_PASSWORD;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => warm(router, "/posts"), [router]);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    (step === "password" ? passwordField : nameField).current?.focus({ preventScroll: true });
  }, [step]);

  function submit() {
    if (stage !== "typing") return;
    if (onPassword ? !longEnough : !name.trim()) {
      setWrong(true);
      (onPassword ? passwordField : nameField).current?.focus();
      return;
    }
    if (!onPassword) return setStep("password");
    setStage("joining");
    timer.current = setTimeout(() => {
      setStage("joined");
      timer.current = setTimeout(() => openApp(router, "/posts"), JOINED_MS);
    }, JOIN_MS);
  }

  function back() {
    clearTimeout(timer.current);
    setStage("typing");
    setWrong(false);
    setStep("name");
  }

  return (
    <SignInLayout quiet={password !== ""}>
      <form
        noValidate
        className="grid"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className={s.step} data-place={onPassword ? "before" : "on"} aria-hidden={onPassword}>
          <h1 className={headingStyle}>What&apos;s your name?</h1>
          <p className="mt-4 text-[14px] leading-6 text-text-secondary">
            You&apos;re joining <span className="text-text-primary">{invite.project}</span>.
          </p>
          <div className="mt-10 grid grid-cols-[minmax(0,1fr)_90px] items-end gap-2">
            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor="name">Name</Label>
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
                  setWrong(false);
                }}
                tabIndex={onPassword ? -1 : undefined}
                aria-invalid={wrong && !onPassword}
                aria-describedby="name-hint"
              />
            </div>
            <MorphButton active={0} busy={false} tabIndex={onPassword ? -1 : undefined}>
              {["Continue"]}
            </MorphButton>
          </div>
          <FieldHint
            id="name-hint"
            hint="Your team sees this next to your work"
            error={wrong && !onPassword && "Enter your name"}
          />
        </div>

        <div className={s.step} data-place={onPassword ? "on" : "after"} aria-hidden={!onPassword}>
          <h1 className={headingStyle}>Choose a password</h1>
          <p className="mt-4 text-[14px] leading-6 text-text-secondary">You&apos;ll use it with this email to sign in.</p>
          <div className="mt-10 mb-8 flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <LockedEmail email={invite.email} />
          </div>
          <div className="mb-2">
            <Label htmlFor="new-password">Password</Label>
          </div>
          <PasswordBox
            asked={onPassword}
            ref={passwordField}
            id="new-password"
            name="new-password"
            autoComplete="new-password"
            placeholder="Enter password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setWrong(false);
            }}
            readOnly={stage !== "typing"}
            aria-invalid={wrong && onPassword}
            aria-describedby="new-password-rule"
          />
          <FieldHint
            id="new-password-rule"
            hint="At least 8 characters"
            error={wrong && onPassword && "Use at least 8 characters"}
            done={longEnough}
          />
          <div className="mt-8">
            <MorphButton
              active={stage === "typing" ? 0 : stage === "joining" ? 1 : 2}
              busy={stage !== "typing"}
              tabIndex={onPassword ? undefined : -1}
            >
              {[
                `Join ${invite.project}`,
                <Spinner key="spinner" />,
                <Done key="joined">Welcome, {name.trim().split(/\s+/)[0]}</Done>,
              ]}
            </MorphButton>
          </div>
          <TextButton
            onClick={back}
            tabIndex={onPassword ? undefined : -1}
            className="mt-36 -ml-0.5 flex items-center gap-1.5"
          >
            <Icon name="chevron-left" />
            Back
          </TextButton>
        </div>
      </form>
    </SignInLayout>
  );
}
