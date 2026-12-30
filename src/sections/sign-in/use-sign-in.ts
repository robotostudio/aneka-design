"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { openApp, warm } from "./open-app";

export type Step = "email" | "password" | "sent";

export const MIN_PASSWORD = 8;
export const isRight = (password: string) => password.length >= MIN_PASSWORD;
const CHECK_EMAIL_MS = 600;
const CHECK_PASSWORD_MS = 700;
const MAX_TRIES = 3;
const WAIT_SECONDS = 20;

/**
 * The faked sign-in. Nothing typed here is stored or sent.
 * Any email works. So does any password of 8 characters or more. A shorter one
 * can't be real, because choosing a password asks for 8, so it shows the error.
 */
export function useSignIn() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [wait, setWait] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const tries = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const shownStep = useRef(step);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    if (step === "email") emailRef.current?.select();
    if (step === "password") {
      passwordRef.current?.focus({ preventScroll: true });
      warm(router, "/posts");
    }
  }, [step, router]);

  useEffect(() => {
    if (wait === 0) return;
    const tick = setTimeout(() => {
      setWait(wait - 1);
      if (wait === 1) setError(undefined);
    }, 1000);
    return () => clearTimeout(tick);
  }, [wait]);

  function check(ms: number, then: () => void) {
    setError(undefined);
    setPending(true);
    timer.current = setTimeout(then, ms);
  }

  function fail(message: string, field: HTMLInputElement | null) {
    setPending(false);
    setError(message);
    field?.select();
  }

  function submit() {
    if (pending || wait > 0) return;
    if (step === "email") {
      const value = email.trim();
      if (!value) return fail("Enter your email.", emailRef.current);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        return fail("Enter a full email, like name@company.com.", emailRef.current);
      setEmail(value);
      return check(CHECK_EMAIL_MS, () => {
        setPending(false);
        setStep("password");
      });
    }
    if (!password) return fail("Enter your password.", passwordRef.current);
    check(CHECK_PASSWORD_MS, () => {
      if (isRight(password)) return openApp(router, "/posts");
      tries.current += 1;
      if (tries.current < MAX_TRIES)
        return fail("That password isn’t right. Try again.", passwordRef.current);
      tries.current = 0;
      setWait(WAIT_SECONDS);
      fail("Too many tries. Wait a moment, or choose a new password.", passwordRef.current);
    });
  }

  function goTo(next: Step) {
    clearTimeout(timer.current);
    setPending(false);
    if (wait === 0) setError(undefined);
    setStep(next);
  }

  return {
    step,
    email,
    password,
    pending,
    wait,
    /** The error belongs to whichever field is being asked for. */
    error,
    emailRef,
    passwordRef,
    submit,
    typeEmail: (value: string) => {
      setEmail(value);
      setError(undefined);
    },
    typePassword: (value: string) => {
      setPassword(value);
      if (wait === 0) setError(undefined);
    },
    changeEmail: () => {
      setPassword("");
      setWait(0);
      setError(undefined);
      goTo("email");
    },
    forgot: () => goTo("sent"),
    backToPassword: () => goTo("password"),
  };
}

export type SignInFlow = ReturnType<typeof useSignIn>;
