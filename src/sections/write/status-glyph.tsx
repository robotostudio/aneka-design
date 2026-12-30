import s from "./write.module.css";

/** Dashed means not there yet. The ring draws while it happens, and the tick lands last. */
export function StatusGlyph({ state }: { state: "open" | "busy" | "done" }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" strokeWidth="1.5" strokeLinecap="round" data-state={state} className={`size-4 shrink-0 ${s.glyph}`}>
      <circle cx="8" cy="8" r="6.25" strokeDasharray="1.6 3.31" className={s.track} />
      <circle cx="8" cy="8" r="6.25" pathLength="1" transform="rotate(-90 8 8)" className={s.ring} />
      <path d="M5.4 8.2L7.2 10L10.7 6.3" pathLength="1" strokeLinejoin="round" className={s.tick} />
    </svg>
  );
}
