import Link from "next/link";
import { FeedbackToolbarSwitch } from "@/components/feedback-toolbar";
import { sections } from "@/lib/sections";

export default function IndexPage() {
  return (
    <main className="mx-auto flex max-w-180 flex-col gap-10 px-6 py-20">
      <div className="flex items-baseline justify-between gap-6">
        <h1 className="text-[18px] leading-6 font-semibold tracking-[-0.014em]">
          Aneka, January 6 demo
        </h1>
        <FeedbackToolbarSwitch />
      </div>
      {sections.map((section) => (
        <section key={section.id} className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-6">
            <div>
              <h2 className="font-medium">{section.title}</h2>
              <p className="text-text-secondary">{section.scope}</p>
            </div>
            <Link href={section.href} className="shrink-0 text-text-link hover:underline">
              Current pick
            </Link>
          </div>
          <ul className="border-t border-border-gray">
            {section.iterations.map((iteration) => (
              <li key={iteration.href} className="border-b border-border-gray">
                <Link href={iteration.href} className="flex gap-4 py-2 hover:underline">
                  <span className="shrink-0">{iteration.name}</span>
                  <span className="text-text-secondary">{iteration.note}</span>
                </Link>
              </li>
            ))}
            {section.iterations.length === 0 && (
              <li className="py-2 text-text-tertiary">No iterations yet</li>
            )}
          </ul>
        </section>
      ))}
    </main>
  );
}
