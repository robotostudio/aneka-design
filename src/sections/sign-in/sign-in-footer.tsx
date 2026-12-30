import { LanguageMenu } from "./language-menu";

/** The bar along the bottom of Profound's own sign-in page. */
export function SignInFooter() {
  return (
    <footer className="sticky bottom-0 z-40 flex h-(--footer) items-center justify-between border-t border-fill-quaternary bg-bg-base px-6 whitespace-nowrap select-none">
      <a href="mailto:support@tryprofound.com" className="rounded-4 text-text-secondary">
        Contact us
      </a>
      <div className="flex items-center gap-4 text-[#676563]">
        <LanguageMenu />
        <a
          href="https://www.tryprofound.com/privacy-policy"
          target="_blank"
          rel="noreferrer"
          className="rounded-4"
        >
          Privacy Policy
        </a>
        {/* Dropped on phones, where the row would wrap. */}
        <span className="hidden h-4 w-px bg-fill-quaternary sm:block" />
        <p className="hidden sm:block">© 2026 Profound</p>
      </div>
    </footer>
  );
}
