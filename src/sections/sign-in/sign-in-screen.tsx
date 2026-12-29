"use client";

import { CheckEmail } from "./check-email";
import { LiveForm } from "./live-form";
import { SignInLayout } from "./sign-in-layout";
import { StackForm } from "./stack-form";
import { SwapForm } from "./swap-form";
import { useSignIn } from "./use-sign-in";

const forms = { live: LiveForm, stack: StackForm, swap: SwapForm };

export function SignInScreen({
  variant,
  emailHref,
  panel,
}: {
  variant: keyof typeof forms;
  /** Where "Open email" goes. */
  emailHref: string;
  panel?: "cards" | "story";
}) {
  const flow = useSignIn();
  const Form = forms[variant];
  return (
    <SignInLayout
      start={variant === "live" ? "top" : "card"}
      panel={panel}
      quiet={flow.step === "password" && flow.password !== ""}
    >
      {flow.step === "sent" ? (
        <CheckEmail email={flow.email} emailHref={emailHref} onBack={flow.backToPassword} />
      ) : (
        <Form flow={flow} />
      )}
    </SignInLayout>
  );
}
