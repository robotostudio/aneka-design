"use client";

import {
  EmailInput,
  FieldError,
  Heading,
  Label,
  NoAccount,
  PasswordInput,
  Reveal,
  SubmitButton,
  TextButton,
} from "./parts";
import type { SignInFlow } from "./use-sign-in";

/** The email stays where it is and the password opens beneath it. */
export function StackForm({ flow }: { flow: SignInFlow }) {
  const onPassword = flow.step === "password";
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        flow.submit();
      }}
    >
      <Heading flow={flow} />
      <p className="mt-1 text-text-secondary">Sign in to your account.</p>

      <div className="mt-8 mb-2 flex justify-between">
        <Label htmlFor="email">Email</Label>
        <TextButton
          onClick={flow.changeEmail}
          aria-label="Change email"
          className={`transition-[color,opacity] ${onPassword ? "" : "invisible opacity-0"}`}
        >
          Change
        </TextButton>
      </div>
      <EmailInput flow={flow} locked={onPassword} />
      <FieldError show={!onPassword} message={flow.error} />

      <Reveal open={onPassword}>
        <div className="pt-5 pb-1">
          <div className="mb-2 flex justify-between">
            <Label htmlFor="password">Password</Label>
            <TextButton onClick={flow.forgot} tabIndex={onPassword ? undefined : -1}>
              Forgot password?
            </TextButton>
          </div>
          <PasswordInput flow={flow} />
          <FieldError show={onPassword} message={flow.error} />
        </div>
      </Reveal>

      <div className="mt-5 mb-6">
        <SubmitButton flow={flow} />
      </div>
      <NoAccount />
    </form>
  );
}
