import Link from "next/link";
import { FeedbackToolbarSwitch } from "@/components/feedback-toolbar";
import { Icon } from "@/components/icon";
import { sections, type Iteration } from "@/lib/sections";

function Row({ name, href, note }: Iteration) {
  return (
    <li>
      <Link
        href={href}
        className="-mx-2 flex gap-3 rounded-8 px-2 py-1.5 transition-colors duration-150 hover:bg-bg-secondary"
      >
        <span className="shrink-0">{name}</span>
        <span className="min-w-0 truncate text-text-secondary">{note}</span>
      </Link>
    </li>
  );
}

function Fold({ title, items = [] }: { title: string; items?: Iteration[] }) {
  if (items.length === 0) return null;
  return (
    <details className="group">
      <summary className="-mx-2 flex cursor-pointer list-none items-center gap-1.5 rounded-8 px-2 py-1.5 text-text-secondary transition-colors duration-150 select-none hover:bg-bg-secondary hover:text-text-primary [&::-webkit-details-marker]:hidden">
        <Icon
          name="chevron-right"
          size={14}
          className="transition-transform duration-150 ease-out group-open:rotate-90 motion-reduce:transition-none"
        />
        {title}
        <span className="text-text-tertiary tabular-nums">{items.length}</span>
      </summary>
      <ul className="pb-2 pl-5">
        {items.map((item) => (
          <Row key={item.href} {...item} />
        ))}
      </ul>
    </details>
  );
}

export default function IndexPage() {
  return (
    <main className="mx-auto max-w-180 px-6 py-20">
      <div className="mb-8 flex items-baseline justify-between gap-6">
        <h1 className="text-[18px] leading-6 font-semibold tracking-[-0.014em]">
          Aneka, January 6 demo
        </h1>
        <FeedbackToolbarSwitch />
      </div>
      {sections.map((section) => (
        <section key={section.id} className="border-t border-border-gray py-5">
          <div className="flex items-baseline justify-between gap-6">
            <div>
              <h2 className="font-medium">{section.title}</h2>
              <p className="text-text-secondary">{section.scope}</p>
            </div>
            <Link href={section.href} className="shrink-0 text-text-link hover:underline">
              Current pick
            </Link>
          </div>
          <div className="mt-2 empty:hidden">
            {section.starts && (
              <ul>
                {section.starts.map((item) => (
                  <Row key={item.href} {...item} />
                ))}
              </ul>
            )}
            <Fold title="Other screens" items={section.screens} />
            <Fold title="Iterations" items={section.iterations} />
          </div>
        </section>
      ))}
    </main>
  );
}
