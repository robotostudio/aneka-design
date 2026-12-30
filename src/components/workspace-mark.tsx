/** The Roboto R, as on robotostudio.com. */
export function WorkspaceMark({ round = false }: { round?: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-4 shrink-0 items-center justify-center bg-control-primary text-text-inverse ${round ? "rounded-full" : "rounded-4"}`}
    >
      <svg viewBox="91 106 330 300" fill="currentColor" className={round ? "w-2" : "w-2.5"}>
        <path d="M361 310L409 262V166L349 106H211L151 166H349V262H210.46L175 297.46H151V166L91 226V406H151V309.46H258.52L349 406H421L337 310H361Z" />
      </svg>
    </span>
  );
}
