/** Appearance: a light palette (stored apart) plus the light/dark/system mode owned by next-themes. */
export type LightPalette = "peche" | "lavande" | "menthe" | "ocean";
export const PALETTE_KEY = "pecule-palette";
export const MODE_KEY = "pecule-theme";
/** "reduced": solid surfaces instead of glass, no drifting wash (Safari does not expose the iPhone setting). */
export const TRANSPARENCY_KEY = "pecule-transparency";

const lightPalettes: LightPalette[] = ["peche", "lavande", "menthe", "ocean"];

/** Swatches show each choice's accent on the shared warm grey ground (see app/theme.css). */
export const appearanceChoices: { id: LightPalette; label: string; swatch: [string, string, string] }[] = [
  { id: "peche", label: "Cuivre", swatch: ["#9a5126", "#f4f2ee", "#ffffff"] },
  { id: "lavande", label: "Lavande", swatch: ["#5a3bbf", "#f4f2ee", "#ffffff"] },
  { id: "menthe", label: "Menthe", swatch: ["#1a6b5f", "#f4f2ee", "#ffffff"] },
  { id: "ocean", label: "Océan", swatch: ["#2a55c9", "#f4f2ee", "#ffffff"] },
];

export function readPalette(value: string | null): LightPalette {
  return lightPalettes.includes(value as LightPalette) ? (value as LightPalette) : "peche";
}

const themeColors: Record<LightPalette, string> = {
  peche: "#f4f2ee",
  lavande: "#f4f2ee",
  menthe: "#f4f2ee",
  ocean: "#f4f2ee",
};
/** The iPhone status bar colour of a light palette (its --bg). Nuit keeps the dark meta tag. */
export function paletteThemeColor(palette: string | null): string {
  return themeColors[readPalette(palette)];
}
/** Points the light theme-color meta tag at the palette's ground. */
export function applyPaletteThemeColor(palette: string | null) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][media*="light"]');
  if (meta) meta.content = paletteThemeColor(palette);
}

/** Inline, before the first paint: the light palette and its status bar colour, without a flash. Never throws. */
export const paletteBootstrap = `try{var p=localStorage.getItem("${PALETTE_KEY}")}catch(e){}var c=${JSON.stringify(
  themeColors,
)};p=c.hasOwnProperty(p)?p:"peche";document.documentElement.dataset.palette=p;try{var m=document.querySelector('meta[name="theme-color"][media*="light"]');if(m)m.content=c[p]}catch(e){}try{if(localStorage.getItem("${TRANSPARENCY_KEY}")==="reduced")document.documentElement.dataset.transparency="reduced"}catch(e){}`;
