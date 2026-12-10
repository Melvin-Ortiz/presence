// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// The small Markdown subset the legal documents use: ## and ### headings, paragraphs,
// "- " bullets, "---" rules, **bold** and {PLACEHOLDERS} (shown highlighted until filled in).

export type Span = { text: string; bold?: boolean; placeholder?: boolean };
export type Block = { type: 'h1' | 'h2' | 'h3' | 'p' | 'li'; spans: Span[] } | { type: 'hr' };

export function parseInline(text: string): Span[] {
  const spans: Span[] = [];
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (!part) continue;
    const bold = part.startsWith('**') && part.endsWith('**') && part.length > 4;
    const inner = bold ? part.slice(2, -2) : part;
    for (const piece of inner.split(/(\{[^{}\n]+\})/g)) {
      if (!piece) continue;
      const placeholder = /^\{[^{}\n]+\}$/.test(piece);
      spans.push({
        text: piece,
        ...(bold ? { bold: true } : {}),
        ...(placeholder ? { placeholder: true } : {}),
      });
    }
  }
  return spans;
}

export function parseMarkdown(md: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: 'p', spans: parseInline(paragraph.join(' ')) });
    paragraph = [];
  };
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (!line) {
      flush();
    } else if (line === '---') {
      flush();
      blocks.push({ type: 'hr' });
    } else if (heading) {
      flush();
      const type = (['h1', 'h2', 'h3'] as const)[heading[1].length - 1];
      blocks.push({ type, spans: parseInline(heading[2]) });
    } else if (line.startsWith('- ')) {
      flush();
      blocks.push({ type: 'li', spans: parseInline(line.slice(2)) });
    } else {
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

/** Plain text of a block, for accessibility labels and search. */
export function blockText(block: Block): string {
  return block.type === 'hr' ? '' : block.spans.map((s) => s.text).join('');
}
