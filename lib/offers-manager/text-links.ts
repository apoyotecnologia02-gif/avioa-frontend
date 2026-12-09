export type TextLinkPart = { text: string; href?: string };

/** Presentation only: the parts concatenate to the exact saved text. */
export function textLinkParts(text: string): TextLinkPart[] {
  const parts: TextLinkPart[] = [];
  let offset = 0;
  for (const match of text.matchAll(/https?:\/\/[^\s<>"'\u0000-\u001f]+/gi)) {
    let candidate = match[0].replace(/[.,;:!?]+$/, '');
    // Leave enclosing punctuation outside the link; retain balanced URL parentheses.
    let previous: string;
    do {
      previous = candidate;
      for (const [open, close] of [['(', ')'], ['[', ']'], ['{', '}']]) {
        while (candidate.endsWith(close) && candidate.split(close).length > candidate.split(open).length)
          candidate = candidate.slice(0, -1);
      }
      candidate = candidate.replace(/[.,;:!?]+$/, '');
    } while (candidate !== previous);
    try {
      const url = new URL(candidate);
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) continue;
    } catch { continue; }
    const start = match.index!;
    if (start > offset) parts.push({ text: text.slice(offset, start) });
    parts.push({ text: candidate, href: candidate });
    offset = start + candidate.length;
  }
  if (offset < text.length) parts.push({ text: text.slice(offset) });
  return parts;
}

export function textLinks(text: string): string[] {
  return [...new Set(textLinkParts(text).flatMap(part => part.href ? [part.href] : []))];
}
