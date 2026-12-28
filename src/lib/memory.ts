/** Text handling for the agent's memory. No database, so it's easy to test. */

const MAX_CHARS = 1200;

/** Cuts long text at paragraphs, or sentences, so each piece fits the model. */
export function splitText(text: string, max = MAX_CHARS): string[] {
  const parts: string[] = [];
  let current = "";
  const add = (piece: string, glue: string) => {
    if (current && current.length + glue.length + piece.length > max) {
      parts.push(current);
      current = "";
    }
    current = current ? current + glue + piece : piece;
  };
  for (const paragraph of text.split(/\n\s*\n/)) {
    const p = paragraph.trim();
    if (!p) continue;
    if (p.length <= max) {
      add(p, "\n\n");
      continue;
    }
    for (const sentence of p.split(/(?<=[.!?])\s+|\n/)) {
      for (let i = 0; i < sentence.length; i += max) {
        add(sentence.slice(i, i + max), " ");
      }
    }
  }
  if (current) parts.push(current);
  return parts;
}

/** Error codes, host names and similar: words that mean one exact thing. */
export function rareWords(query: string): string[] {
  const words = query.match(/[\w.-]+/g) ?? [];
  return words
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ""))
    .filter(
      (w) =>
        w.length >= 4 &&
        (/^[A-Z][A-Z0-9_]+$/.test(w) || /[a-z]\d|\d[a-z]|_|\w\.\w/i.test(w)),
    )
    .map((w) => w.toLowerCase());
}
