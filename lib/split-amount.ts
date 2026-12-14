/** « 1 191,42 € » → [« 1 191 », « ,42 € »]; a hidden or round amount keeps its € sign apart. */
export function splitAmount(text: string): [string, string] {
  const at = text.search(/,\d|\s?€/);
  return at < 0 ? [text, ""] : [text.slice(0, at), text.slice(at)];
}
