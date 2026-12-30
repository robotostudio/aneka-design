export type PasteReport = { source: string; kept: string[]; missing: number };

const count = (n: number, one: string, many = `${one}s`) =>
  n ? [`${n} ${n === 1 ? one : many}`] : [];

function rename(element: Element, tag: string) {
  const next = document.createElement(tag);
  next.append(...element.childNodes);
  element.replaceWith(next);
}

/** Word writes a list as paragraphs that only look like one. */
function rebuildWordLists(body: HTMLElement) {
  let list: HTMLElement | undefined;
  let last: Element | undefined;
  for (const item of body.querySelectorAll<HTMLElement>("p[class*=MsoListParagraph]")) {
    const marker = item.querySelector("[style*='mso-list:Ignore' i], [style*='mso-list: Ignore' i]");
    const tag = /^\s*(\d+|[a-z])[.)]/i.test(marker?.textContent ?? "") ? "ol" : "ul";
    marker?.remove();
    if (!list || item.previousElementSibling !== last || list.localName !== tag) {
      list = document.createElement(tag);
      item.before(list);
    }
    const li = document.createElement("li");
    const p = document.createElement("p");
    p.append(...item.childNodes);
    li.append(p);
    list.append(li);
    item.remove();
    last = list;
  }
}

/** Keeps the structure of a paste and drops the styling around it. */
export function cleanPaste(html: string): { html: string; report?: PasteReport } {
  // Copied from this editor, so it's already clean.
  if (html.includes("data-pm-slice")) return { html };
  const { body } = new DOMParser().parseFromString(html, "text/html");
  const docs = body.querySelector("[id^=docs-internal-guid]");
  const word = /class="?Mso|urn:schemas-microsoft-com:office/i.test(html);

  // Google wraps everything in a <b> that isn't bold.
  if (docs?.localName === "b") docs.replaceWith(...docs.childNodes);
  for (const br of body.querySelectorAll("body > br")) br.remove();
  if (word) rebuildWordLists(body);

  // The title is the post's only top-level heading.
  for (const h of body.querySelectorAll("h1")) rename(h, "h2");
  for (const h of body.querySelectorAll("h4, h5, h6")) rename(h, "h3");
  // A list placed beside its item, instead of inside it.
  for (const list of body.querySelectorAll(":is(ul, ol) > :is(ul, ol)"))
    list.previousElementSibling?.append(list);

  let missing = 0;
  for (const img of body.querySelectorAll("img")) {
    if (/^(https?:|data:image\/)/i.test(img.getAttribute("src") ?? "")) continue;
    missing++;
    img.remove();
  }
  for (const p of body.querySelectorAll("p"))
    if (!p.textContent?.trim()) p.replaceWith(...p.querySelectorAll("img"));
  // Their column widths would leave the table narrower than the text.
  for (const columns of body.querySelectorAll("colgroup")) columns.remove();
  for (const cell of body.querySelectorAll("th, td, table")) cell.removeAttribute("width");

  if (!docs && !word && !missing) return { html: body.innerHTML };
  const all = (selector: string) => body.querySelectorAll(selector).length;
  return {
    html: body.innerHTML,
    report: {
      source: docs ? "Google Docs" : word ? "Word" : "another page",
      kept: [
        ...count(all("h2, h3"), "heading"),
        ...count(all(":is(ul, ol):not(li *)"), "list"),
        ...count(all("table"), "table"),
        ...count(all("img"), "image"),
      ],
      missing,
    },
  };
}

export function describe({ source, kept, missing }: PasteReport) {
  const list =
    kept.length > 1 ? `${kept.slice(0, -1).join(", ")} and ${kept.at(-1)}` : (kept[0] ?? "");
  return {
    title: `Pasted from ${source}`,
    detail: [
      list && `Kept ${list}.`,
      missing && `${missing} ${missing === 1 ? "image" : "images"} couldn't come across. Add ${missing === 1 ? "it" : "them"} again.`,
      !missing && "Left out fonts and colours.",
    ]
      .filter(Boolean)
      .join(" "),
  };
}
