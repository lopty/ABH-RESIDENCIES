import type { ReactNode } from "react";

// Renders markdown-style internal links, [anchor](/path), inside plain-text
// section bodies as real anchors. Only internal paths starting with a single
// "/" are linkified; anything else stays as plain text. No HTML is ever
// injected: surrounding copy renders as text nodes.
const LINK_PATTERN = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;

export function renderInlineLinks(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  LINK_PATTERN.lastIndex = 0;
  while ((match = LINK_PATTERN.exec(text)) !== null) {
    const [raw, anchor, href] = match;
    if (href.startsWith("//")) continue;
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    nodes.push(
      <a
        key={`${href}-${match.index}`}
        href={href}
        className="text-[#1C2B4A] font-semibold underline decoration-[#C9A96E] underline-offset-4 hover:text-[#C9A96E]"
      >
        {anchor}
      </a>
    );
    lastIndex = match.index + raw.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}
