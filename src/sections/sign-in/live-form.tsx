"use client";

import { Icon } from "@/components/icon";
import {
  EmailInput,
  FieldError,
  headingStyle,
  Label,
  LockedEmail,
  MorphButton,
  NoAccount,
  PasswordInput,
  Spinner,
  TextButton,
} from "./parts";
import s from "./sign-in.module.css";
import type { SignInFlow } from "./use-sign-in";

/**
 * Profound's own two screens. The email step leaves whole and the password
 * step replaces it. Both stay in one form so password managers can fill both.
 */
export function LiveForm({ flow }: { flow: SignInFlow }) {
  const onPassword = flow.step === "password";
  const tabIndex = onPassword ? undefined : -1;
  // Stays on the spinner while the email step leaves, so the label doesn't flash back.
  const leaving = onPassword || flow.pending;
  const checking = onPassword && flow.pending;
  return (
    <form
      noValidate
      className="grid"
      onSubmit={(event) => {
        event.preventDefault();
        flow.submit();
      }}
    >
      <div className={s.step} data-place={onPassword ? "before" : "on"} aria-hidden={onPassword}>
        <h1 className={headingStyle}>What&apos;s your email?</h1>
        <p className="mt-4 text-[14px] leading-6 text-text-secondary">Sign in to your account.</p>
        <div className="mt-10 grid grid-cols-[minmax(0,1fr)_90px] items-end gap-2">
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <EmailInput flow={flow} />
          </div>
          <MorphButton
            active={leaving ? 1 : 0}
            busy={leaving}
            tabIndex={onPassword ? -1 : undefined}
          >
            {["Continue", <Spinner key="spinner" />]}
          </MorphButton>
        </div>
        <FieldError show={!onPassword} message={flow.error} />
        <div className="mt-6">
          <NoAccount />
        </div>
      </div>

      <div className={s.step} data-place={onPassword ? "on" : "after"} aria-hidden={!onPassword}>
        <h1 className={headingStyle}>Welcome back!</h1>
        <p className="mt-4 text-[14px] leading-6 text-text-secondary">Please enter your account password to continue.</p>
        <div className="mt-10 flex flex-col gap-2">
          <Label htmlFor="settled-email">Email</Label>
          <LockedEmail id="settled-email" email={flow.email} />
        </div>
        <div className="mt-8 mb-2 flex justify-between">
          <Label htmlFor="password">Password</Label>
          <TextButton
            onClick={flow.forgot}
            tabIndex={tabIndex}
            className="underline decoration-1 underline-offset-2"
          >
            Forgot password?
          </TextButton>
        </div>
        <PasswordInput flow={flow} placeholder="Enter password" />
        <FieldError show={onPassword} message={flow.error} />
        <div className="mt-10">
          <MorphButton
            active={flow.wait > 0 ? 2 : checking ? 1 : 0}
            busy={flow.wait > 0 || checking}
            tabIndex={tabIndex}
          >
            {[
              "Sign in",
              <Spinner key="spinner" />,
              <span key="wait" className="tabular-nums">
                Wait {flow.wait || 1}s
              </span>,
            ]}
          </MorphButton>
        </div>
        <div className="mt-9 text-center">
          <NoAccount />
        </div>
        <TextButton
          onClick={flow.changeEmail}
          tabIndex={tabIndex}
          className="mt-36 -ml-0.5 flex items-center gap-1.5"
        >
          <Icon name="chevron-left" />
          Back
        </TextButton>
      </div>
    </form>
  );
}
