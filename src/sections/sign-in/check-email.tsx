"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { headingStyle, Layers, TextButton } from "./parts";
import { rememberResetAddress } from "./reset-email-address";
import s from "./sign-in.module.css";

export function CheckEmail({
  email,
  emailHref,
  onBack,
}: {
  email: string;
  emailHref: string;
  onBack: () => void;
}) {
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const [resent, setResent] = useState(false);

  useEffect(() => heading.current?.focus(), []);
  useEffect(() => {
    if (!resent) return;
    const timer = setTimeout(() => setResent(false), 3000);
    return () => clearTimeout(timer);
  }, [resent]);

  return (
    <div className={s.enter}>
      <h1 ref={heading} tabIndex={-1} className={`${headingStyle} outline-none`}>
        Check your email
      </h1>
      <p className="mt-4 text-[14px] leading-6 text-text-secondary">
        We sent <span className="break-words text-text-primary">{email}</span> a link to choose a
        new password.
      </p>
      <div className="mt-10 flex items-center gap-2">
        <Button
          mode="primary"
          size="large"
          onClick={() => {
            rememberResetAddress(email);
            router.push(emailHref);
          }}
        >
          Open email
        </Button>
        <Button size="large" onClick={() => setResent(true)} aria-disabled={resent}>
          <span aria-live="polite">
            <Layers active={resent ? 1 : 0}>{["Resend link", "Link sent"]}</Layers>
          </span>
        </Button>
        <TextButton onClick={onBack} className="ml-2">
          Back to sign in
        </TextButton>
      </div>
    </div>
  );
}
