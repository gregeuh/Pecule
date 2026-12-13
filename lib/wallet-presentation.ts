import type { Account } from "./budget";
/** Upgrade legacy presentation swatches without rewriting a saved account or goal. */
const swatches: Record<string, string> = {
  "#335cff": "#2a5bd7", // Saphir
  "#a48bdb": "#f5b82e", // Soleil
  "#edac69": "#6b3fd4", // Améthyste
  "#5b9b86": "#0f7f5c", // Émeraude
  "#d77992": "#c23a55", // Rubis
  "#5b99c1": "#087489", // Lagon
  // Teintes de la palette précédente, au cas où l’une d’elles aurait été enregistrée telle quelle.
  "#245af3": "#2a5bd7",
  "#f4ac36": "#f5b82e",
  "#8248f4": "#6b3fd4",
  "#16765a": "#0f7f5c",
  "#b84866": "#c23a55",
  "#246f9b": "#087489",
};
export function walletColor(color: string) {
  return swatches[color.toLowerCase()] ?? (/^#[0-9a-f]{6}$/i.test(color) ? color : "#2a5bd7");
}
export function walletInk(color: string) {
  const channels = walletColor(color)
    .slice(1)
    .match(/../g)!
    .map((c) => parseInt(c, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? "#000000" : "#ffffff";
}
export const accountKind = (account: Account) =>
  account.type === "savings" ? "Compte d’épargne" : account.type === "cash" ? "Espèces" : "Compte courant";

/** Material must move away from the foreground luminance, including custom colors. */
export function walletSurfaceStyles(color: string) {
  const ink = walletInk(color),
    light = ink === "#000000";
  return {
    "--wallet-color": walletColor(color),
    "--wallet-ink": ink,
    "--wallet-reflect": light ? "#ffffff16" : "#ffffff00",
    "--wallet-shade": light ? "#00000000" : "#0000000f",
    "--wallet-hover-filter": light ? "brightness(1.025)" : "brightness(.97)",
    "--wallet-press-filter": light ? "brightness(1.02)" : "brightness(.96)",
    "--wallet-hold-filter": light ? "brightness(1.015)" : "brightness(.99)",
  };
}
