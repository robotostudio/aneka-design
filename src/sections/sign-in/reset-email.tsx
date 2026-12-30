"use client";

import { EmailFrame } from "./email-frame";
import { resetAddress } from "./reset-email-address";

export function ResetEmail({ linkHref }: { linkHref: string }) {
  return (
    <EmailFrame
      subject="Choose a new password"
      to={resetAddress()}
      body="Use this link to choose a new password."
      action="Choose a new password"
      href={linkHref}
      footnote="It works once, for an hour. If you didn't ask for this, ignore it and your password stays the same."
    />
  );
}
