const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const color = "#707070";
const font = "Montserrat, Arial, sans-serif";

// Escape all input before adding fixed formatting for labels and amounts.
function formatText(text: string): string {
  return text
    .split(/(\$\s*[\d.,]+|^[^:\n]{1,32}:)/g)
    .map((part) =>
      /^\$\s*\d/.test(part) || /^[^:\n]{1,32}:$/.test(part)
        ? `<strong style="font-weight:700;color:${color}">${escapeHtml(part)}</strong>`
        : escapeHtml(part),
    )
    .join("");
}

/** Generates only fixed markup; user text is always escaped. */
export function quickReplyHtml(text: string): string {
  if (!text.trim()) return "";
  const out: string[] = [];
  let list = false;
  const close = () => {
    if (list) {
      out.push("</ul>");
      list = false;
    }
  };
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const s = line.trim();
    if (!s) {
      close();
      out.push('<div style="height:12px;line-height:12px">&nbsp;</div>');
      continue;
    }
    const bullet = s.match(/^[•●▪*-]\s*(.+)$/);
    if (bullet) {
      if (!list) {
        out.push('<ul style="list-style:none;margin:4px 0;padding:0">');
        list = true;
      }
      out.push(
        `<li style="list-style:none;margin:0;padding:0;font-weight:300">${formatText(bullet[1])}</li>`,
      );
      continue;
    }
    close();
    if (/^ESTADO DE CUENTA:?$/i.test(s)) {
      out.push(
        `<p style="font-size:24px;font-weight:700;color:${color};border-bottom:2px solid ${color};margin:36px 0 12px;padding-bottom:7px">${escapeHtml(s)}</p>`,
      );
    } else if (/^DETALLE DEL PLAN:?$/i.test(s)) {
      out.push(
        `<p style="font-size:18px;font-weight:700;color:${color};margin:0 0 28px">${escapeHtml(s)}</p>`,
      );
    } else if (/\b\d+\s+d[ií]as?\s*\/\s*\d+\s+noches?\b/i.test(s)) {
      out.push(
        `<p style="font-size:24px;font-weight:400;color:${color};margin:24px 0 6px">${escapeHtml(s)}</p>`,
      );
    } else {
      const heading =
        s.length <= 40 &&
        !s.includes(":") &&
        /[A-ZÁÉÍÓÚÑ]/.test(s) &&
        s === s.toUpperCase();
      out.push(
        `<p style="font-size:14px;font-weight:${heading ? 700 : 300};color:${color};margin:${s.includes("$") ? "8px 0" : "0"}">${formatText(s)}</p>`,
      );
    }
  }
  close();
  return (
    '<style>@import url("https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;700&display=swap");</style>\n' +
    `<div style="font-family:${font};font-size:14px;font-weight:300;line-height:1.45;color:${color};background-color:#f8f8f8;padding:20px">\n` +
    out.join("\n") +
    "\n</div>"
  );
}
