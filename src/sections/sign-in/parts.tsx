"use client";

import { useEffect, useId, useState, type ComponentProps, type ReactNode } from "react";
import { Icon } from "@/components/icon";
import s from "./sign-in.module.css";
import type { SignInFlow } from "./use-sign-in";

/** Shows one item at a time in the same spot. Later items come in from the right. */
export function Layers({
  active,
  children,
  className = "",
}: {
  active: number;
  children: ReactNode[];
  className?: string;
}) {
  return (
    <span className={`${s.layers} ${className}`}>
      {children.map((child, i) => (
        <span
          key={i}
          className={s.layer}
          data-place={i === active ? "on" : i < active ? "before" : "after"}
          aria-hidden={i !== active}
        >
          {child}
        </span>
      ))}
    </span>
  );
}

export function Reveal({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className={s.reveal} data-open={open} aria-hidden={!open}>
      <div>{children}</div>
    </div>
  );
}

export function TextButton({ className = "", ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={`rounded-4 text-text-secondary transition-colors duration-150 hover:text-text-primary ${className}`}
      {...props}
    />
  );
}

export function Label({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="font-medium">
      {children}
    </label>
  );
}

const box =
  "flex h-9.5 items-center rounded-8 shadow-ring transition-[background-color,box-shadow] duration-150 has-[input:focus]:shadow-[0_0_0_1px_var(--color-fill-tertiary),0_0_0_3px_#d6d5d41f] has-[input[aria-invalid=true]]:shadow-[0_0_0_1px_var(--color-red-base)] has-[input[aria-invalid=true]:focus]:shadow-[0_0_0_1px_var(--color-red-base),0_0_0_3px_var(--color-red-muted-fill)]";
const input = `h-full min-w-0 grow bg-transparent px-2.5 text-[16px] outline-none placeholder:text-text-tertiary md:text-[13px] ${s.input}`;

export function EmailInput({ flow, locked = false }: { flow: SignInFlow; locked?: boolean }) {
  const asked = flow.step === "email";
  return (
    <div className={`${box} ${locked ? "bg-transparent" : "bg-bg-secondary"}`}>
      <input
        ref={flow.emailRef}
        id="email"
        name="email"
        type="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus
        placeholder="name@company.com"
        value={flow.email}
        onChange={(event) => flow.typeEmail(event.target.value)}
        readOnly={!asked || flow.pending}
        tabIndex={asked ? undefined : -1}
        aria-invalid={asked && !!flow.error}
        aria-describedby={asked && flow.error ? "sign-in-error" : undefined}
        className={input}
      />
    </div>
  );
}

/** Browsers only say whether Caps Lock is on along with a key or a press, so listen for those. */
function useCapsLock() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const read = (event: Event) => {
      // Password managers send made-up key presses, which always say it's off.
      if (!event.isTrusted) return;
      if (event instanceof KeyboardEvent || event instanceof MouseEvent) setOn(event.getModifierState("CapsLock"));
    };
    const types = ["keydown", "keyup", "mousedown"];
    for (const type of types) addEventListener(type, read, true);
    return () => {
      for (const type of types) removeEventListener(type, read, true);
    };
  }, []);
  return on;
}

/** A field with a show button. */
export function PasswordBox({
  asked = true,
  noteBelow = false,
  ...props
}: ComponentProps<"input"> & {
  asked?: boolean;
  /** Makes room for the Caps Lock note, where there isn't already space under the field. */
  noteBelow?: boolean;
}) {
  const capsLock = useCapsLock();
  const [focused, setFocused] = useState(false);
  const note = asked && focused && capsLock;
  const [shown, setShown] = useState(false);
  return (
    <div
      className="relative"
      onFocus={() => setFocused(true)}
      // A field that's focused as the page loads sends no focus event we can hear.
      onKeyDown={() => setFocused(true)}
      onBlur={(event) => {
        // Going to another app blurs the field too, but it's still the one in use.
        if (!event.currentTarget.contains(document.activeElement)) setFocused(false);
      }}
    >
      <div className={`${box} bg-bg-secondary`}>
        <input
          type={shown && asked ? "text" : "password"}
          autoCapitalize="none"
          spellCheck={false}
          tabIndex={asked ? undefined : -1}
          className={input}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          tabIndex={asked ? undefined : -1}
          aria-label={shown ? "Hide password" : "Show password"}
          className="mr-1 flex size-7 shrink-0 items-center justify-center rounded-6 text-text-secondary transition-colors duration-150 hover:bg-bg-tertiary hover:text-text-primary"
        >
          <Icon name={shown ? "eye-slash" : "eye"} />
        </button>
      </div>
      {/* Beside any hint or error, not in place of it. That's when it helps most. */}
      <div role="status" className={noteBelow ? "" : "absolute top-full right-0"}>
        {note && <p className="pt-2 text-right text-[12px] leading-4 text-text-secondary">Caps Lock is on</p>}
      </div>
    </div>
  );
}

export function TextBox(props: ComponentProps<"input">) {
  return (
    <div className={`${box} bg-bg-secondary`}>
      <input type="text" className={input} {...props} />
    </div>
  );
}

/** One line does the hint, the tick and the error, so nothing below it moves. */
export function FieldHint({
  id,
  hint,
  error,
  done = false,
}: {
  id: string;
  hint: string;
  error?: string | false;
  done?: boolean;
}) {
  return (
    <p
      id={id}
      role={error ? "alert" : undefined}
      className={`flex items-center pt-2 text-[12px] leading-4 transition-colors duration-150 ${
        error ? "text-red-base" : "text-text-secondary"
      }`}
    >
      <span
        className={`overflow-hidden text-green-base transition-[width,opacity] duration-200 ease-out ${
          done ? "w-4.5" : "w-0 opacity-0"
        }`}
      >
        <Icon name="check" size={14} />
      </span>
      {error || hint}
      {done && <span className="sr-only">, done</span>}
    </p>
  );
}

/** What the button says once it has worked. */
export function Done({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center justify-center gap-1.5 px-3 text-text-primary">
      <Icon name="check" className="text-green-base" />
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Stays in the form while the email is asked for, so password managers can fill both. */
export function PasswordInput({
  flow,
  placeholder,
}: {
  flow: SignInFlow;
  placeholder?: string;
}) {
  const asked = flow.step === "password";
  return (
    <PasswordBox
      asked={asked}
      ref={flow.passwordRef}
      id="password"
      name="password"
      autoComplete="current-password"
      placeholder={placeholder}
      value={flow.password}
      onChange={(event) => flow.typePassword(event.target.value)}
      readOnly={flow.pending}
      aria-invalid={asked && !!flow.error}
      aria-describedby={asked && flow.error ? "sign-in-error" : undefined}
    />
  );
}

/** The email once it's settled. Greyed out, as on Profound. */
export function LockedEmail({ email, id = "email" }: { email: string; id?: string }) {
  return (
    <div className="flex h-9.5 items-center rounded-8 bg-bg-secondary">
      <input
        id={id}
        name={id}
        type="email"
        autoComplete="username"
        value={email}
        readOnly
        tabIndex={-1}
        className={`${input} text-text-tertiary`}
      />
    </div>
  );
}

export function FieldError({ show, message }: { show: boolean; message?: string }) {
  // Keep the last message while it closes, so it doesn't empty mid-motion.
  const [last, setLast] = useState(message);
  if (message && message !== last) setLast(message);
  return (
    <Reveal open={show && !!message}>
      <p
        id={show ? "sign-in-error" : undefined}
        role={show && message ? "alert" : undefined}
        className="pt-2 text-[12px] leading-4 text-red-base"
      >
        {last}
      </p>
    </Reveal>
  );
}

/** Palermo's GraySpinner2, the one it uses in buttons. */
export function Spinner() {
  const id = useId();
  return (
    <span className="flex h-4.5 items-center justify-center">
      <svg aria-hidden viewBox="0 0 16 16" fill="none" strokeWidth={1.5} strokeLinecap="round" className={`size-4 ${s.spinner}`}>
        <linearGradient id={id}>
          <stop offset="0%" stopColor="currentColor" stopOpacity={0} />
          <stop offset="100%" stopColor="currentColor" />
        </linearGradient>
        <circle cx={8} cy={8} r={6.25} stroke="currentColor" strokeOpacity={0.2} />
        <path d="M8 1.75A6.25 6.25 0 0 1 14.25 8" stroke={`url(#${id})`} />
      </svg>
      <span className="sr-only">Checking</span>
    </span>
  );
}

/** Keeps its size and its focus through every label. */
export function MorphButton({
  active,
  busy,
  children,
  ...props
}: Omit<ComponentProps<"button">, "children"> & {
  active: number;
  busy: boolean;
  children: ReactNode[];
}) {
  return (
    <button
      type="submit"
      aria-disabled={busy}
      className={`h-9.5 w-full overflow-hidden rounded-8 font-medium whitespace-nowrap transition-[background-color,color,scale] duration-150 ease-out ${
        busy
          ? "cursor-default! bg-bg-tertiary text-text-secondary"
          : "bg-control-primary text-text-inverse hover:bg-text-primary active:scale-[0.98]"
      }`}
      {...props}
    >
      <Layers active={active}>{children}</Layers>
    </button>
  );
}

export function SubmitButton({ flow }: { flow: SignInFlow }) {
  const active = flow.wait > 0 ? 3 : flow.pending ? 1 : flow.step === "email" ? 0 : 2;
  return (
    <MorphButton active={active} busy={flow.pending || flow.wait > 0}>
      {[
        "Continue",
        <Spinner key="spinner" />,
        "Sign in",
        <span key="wait" className="tabular-nums">
          Wait {flow.wait || 1}s
        </span>,
      ]}
    </MorphButton>
  );
}

export const headingStyle = "text-[24px] leading-8 font-semibold tracking-[-0.25px]";

export function Heading({ flow }: { flow: SignInFlow }) {
  return (
    <h1 className={headingStyle}>
      <Layers active={flow.step === "email" ? 0 : 1}>
        {["What’s your email?", "Welcome back!"]}
      </Layers>
    </h1>
  );
}

export function NoAccount() {
  return (
    <p className="text-text-secondary">No account? Ask an admin of your project for an invite.</p>
  );
}
