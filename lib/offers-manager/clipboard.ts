// EXT-00132: native clipboard with the original manual-copy fallback.
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const input = document.createElement('textarea'); input.value = text; input.setAttribute('aria-label', 'Texto para copiar');
    document.body.appendChild(input); input.select(); let ok = false;
    try { ok = document.execCommand('copy'); } finally { input.remove(); } return ok;
  }
}
