"use client";

import {
  EmailInput,
  FieldError,
  Heading,
  Label,
  Layers,
  NoAccount,
  PasswordInput,
  SubmitButton,
  TextButton,
} from "./parts";
import type { SignInFlow } from "./use-sign-in";

/** One field in one place. The password takes over the spot the email had. */
export function SwapForm({ flow }: { flow: SignInFlow }) {
  const onPassword = flow.step === "password";
  const active = onPassword ? 1 : 0;
  const tabIndex = onPassword ? undefined : -1;
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        flow.submit();
      }}
    >
      <Heading flow={flow} />
      <Layers active={active} className="mt-1 text-text-secondary">
        {[
          "Sign in to your account.",
          <span key="email" className="flex gap-2">
            <span className="truncate text-text-primary">{flow.email}</span>
            <TextButton
              onClick={flow.changeEmail}
              tabIndex={tabIndex}
              aria-label="Change email"
              className="shrink-0"
            >
              Change
            </TextButton>
          </span>,
        ]}
      </Layers>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)_90px] items-end gap-2">
        <Layers active={active}>
          {[
            <span key="email" className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <EmailInput flow={flow} />
            </span>,
            <span key="password" className="flex flex-col gap-2">
              <span className="flex justify-between">
                <Label htmlFor="password">Password</Label>
                <TextButton onClick={flow.forgot} tabIndex={tabIndex}>
                  Forgot password?
                </TextButton>
              </span>
              <PasswordInput flow={flow} />
            </span>,
          ]}
        </Layers>
        <SubmitButton flow={flow} />
      </div>
      <FieldError show message={flow.error} />

      <div className="mt-6">
        <NoAccount />
      </div>
    </form>
  );
}
