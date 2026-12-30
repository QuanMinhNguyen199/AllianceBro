const NBSP = "\u00a0";

// Glues the first two and the last two words so a wrapped label never leaves one word alone on a line.
export function noOrphan(text: string): string {
  const words = text.trim().replace(/ ([·/–]) /g, ` $1${NBSP}`).split(" ");
  if (words.length < 4) return words.join(NBSP);
  return [words.slice(0, 2).join(NBSP), ...words.slice(2, -2), words.slice(-2).join(NBSP)].join(" ");
}
