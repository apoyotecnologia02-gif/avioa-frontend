import { textLinkParts, textLinks } from '@/lib/offers-manager/text-links';

const linkClass = 'break-all text-primary underline underline-offset-2 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2';

/** Internal assembly copy only; customer messages keep their existing renderer. */
export function AssemblyText({ text }: { text: string }) {
  return <div className="whitespace-pre-wrap break-words text-sm leading-[1.8] text-[#455766] dark:text-[#d1d5db] [overflow-wrap:anywhere]">
    {text.trim() ? textLinkParts(text).map((part, i) => part.href
      ? <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className={linkClass}>{part.text}</a>
      : part.text) : 'Información no registrada.'}
  </div>;
}

/** Textareas stay editable; their saved URLs are also offered immediately below. */
export function AssemblyLinks({ text }: { text: string }) {
  const links = textLinks(text);
  if (!links.length) return null;
  return <aside aria-label="Enlaces de cómo se arma el plan" className="space-y-2 rounded-md border p-3 text-sm">
    <p className="font-medium">Enlaces de cómo se arma el plan</p>
    <ul className="space-y-2">{links.map(href => <li key={href}>
      <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>{href}</a>
    </li>)}</ul>
  </aside>;
}
