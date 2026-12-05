/** Amount in cents shown in a number field, always with cents when not zero (480 → "4.80", 0 → "0"). */
/** An amount for a number field (`type="number"` only takes a dot). */
export const inputAmount = (cents: number) => (cents === 0 ? "0" : (cents / 100).toFixed(2));
/** An amount for a text field, written the French way (« 24,90 »). */
export const textAmount = (cents: number) => inputAmount(cents).replace(".", ",");

/** Hands the viewer a file generated in the browser. */
export function downloadFile(content: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
