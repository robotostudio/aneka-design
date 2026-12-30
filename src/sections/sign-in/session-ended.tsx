"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Dialog } from "./dialog";
import { FieldError, Label, Layers, LockedEmail, PasswordBox, Spinner } from "./parts";
import { account, resetSession, setSession, useSession } from "./session";
import s from "./sign-in.module.css";
import { isRight } from "./use-sign-in";

const CHECK_MS = 700;
const TOAST_MS = 3500;

/**
 * Asks for the password over whatever page you're on, so the page stays put.
 * To show it in a demo, add ?session=ended to any page's address.
 */
export function SessionEnded() {
  const { ended, unsaved } = useSession();
  const [toast, setToast] = useState<string>();

  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.get("session") !== "ended") return;
    // Taken out of the address, so a reload or a shared link doesn't end it again.
    url.searchParams.delete("session");
    history.replaceState(history.state, "", url);
    setSession({ ended: true });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <>
      {ended && (
        <SignInAgain
          unsaved={unsaved}
          onBack={() => {
            setToast("You’re back.");
            setSession({ ended: false });
          }}
        />
      )}
      <div role="status" className="pointer-events-none fixed right-4 bottom-4 z-50">
        {toast && (
          <p
            className={`flex items-center gap-2 rounded-12 bg-bg-secondary px-4 py-3 font-medium shadow-popover ${s.toast}`}
          >
            <Icon name="check" className="text-green-base" />
            {toast}
          </p>
        )}
      </div>
    </>
  );
}

function SignInAgain({ unsaved, onBack }: { unsaved: number; onBack: () => void }) {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => () => clearTimeout(timer.current), []);

  function fail(message: string) {
    setChecking(false);
    setError(message);
    field.current?.select();
  }

  function submit() {
    if (checking) return;
    if (!password) return fail("Enter your password.");
    setError(undefined);
    setChecking(true);
    timer.current = setTimeout(() => {
      if (!isRight(password)) return fail("That password isn’t right. Try again.");
      onBack();
    }, CHECK_MS);
  }

  return (
    <Dialog
      title="Sign in again to keep going"
      initialFocus={field}
      description={
        unsaved
          ? "Your session ended, but this page is still here. Your latest words will save once you’re back."
          : "Your session ended, but this page is still here."
      }
      footer={
        <>
          <Button
            onClick={() => {
              resetSession();
              router.push("/sign-in");
            }}
          >
            Log out
          </Button>
          <Button mode="primary" type="submit" form="sign-in-again" aria-disabled={checking}>
            <Layers active={checking ? 1 : 0}>
              {["Sign in", <Spinner key="spinner" />]}
            </Layers>
          </Button>
        </>
      }
    >
      <form
        id="sign-in-again"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="mb-5 flex flex-col gap-2">
          <Label htmlFor="again-email">Email</Label>
          <LockedEmail id="again-email" email={account.email} />
        </div>
        <div className="mb-2">
          <Label htmlFor="again-password">Password</Label>
        </div>
        <PasswordBox
          ref={field}
          noteBelow={!error}
          id="again-password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError(undefined);
          }}
          readOnly={checking}
          aria-invalid={!!error}
          aria-describedby={error ? "sign-in-error" : undefined}
        />
        <FieldError show message={error} />
      </form>
    </Dialog>
  );
}
