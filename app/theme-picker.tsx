"use client";
import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Check } from "lucide-react";
import {
  applyPaletteThemeColor,
  appearanceChoices,
  PALETTE_KEY,
  readPalette,
} from "../lib/appearance";
import { SettingsChoice, SettingsGroup } from "./settings-list";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // Another window may change the palette (app/glass-backdrop.tsx applies it): refresh the radios too.
  const other = (event: StorageEvent) => {
    if (event.key === PALETTE_KEY) listener();
  };
  window.addEventListener("storage", other);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", other);
  };
};
const applyPalette = (palette: string) => {
  try {
    localStorage.setItem(PALETTE_KEY, palette);
  } catch {}
  document.documentElement.dataset.palette = palette;
  applyPaletteThemeColor(palette);
  listeners.forEach((listener) => listener());
};
const currentPalette = () => readPalette(document.documentElement.dataset.palette ?? null);
/** The light palette chosen on this device, kept in sync with other windows. */
export const usePalette = () => useSyncExternalStore(subscribe, currentPalette, () => "peche" as const);

const modes = [
  { id: "light", label: "Clair", preview: ["#f4f2ee", "#ffffff", "#1d1b19"] },
  { id: "dark", label: "Sombre", preview: ["#000000", "#2c2a27", "#f4f1ec"] },
  { id: "system", label: "Automatique", preview: ["auto", "#c9c3bb", "#8a837c"] },
] as const;

/** Apparence: light, dark or following the iPhone, then the accent colour. Kept on this device, applied at once. */
export default function ThemePicker({ onSaved }: { onSaved?: () => void }) {
  const { theme = "system", setTheme } = useTheme();
  const palette = usePalette();
  const mode = theme === "light" || theme === "dark" ? theme : "system";
  return (
    <>
      <SettingsGroup
        title="Thème"
        label="Thème"
        footer="« Automatique » suit l’iPhone : clair le jour, sombre le soir. Ce choix s’applique à cet appareil."
      >
        <div className="ios-modes">
          {modes.map(({ id, label, preview: [bg, card, ink] }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={mode === id}
              className="ios-mode"
              onClick={() => {
                setTheme(id);
                onSaved?.();
              }}
            >
              <span className="ios-mode-phone" data-preview={id} style={bg === "auto" ? undefined : { background: bg }} aria-hidden="true">
                <i style={{ background: ink, width: "60%" }} />
                <i style={{ background: card, height: 24 }} />
                <i style={{ background: card }} />
                <i style={{ background: card }} />
              </span>
              <span>{label}</span>
              <span className="ios-mode-dot" aria-hidden="true">
                <Check size={13} strokeWidth={3} />
              </span>
            </button>
          ))}
        </div>
      </SettingsGroup>
      <SettingsGroup
        title="Couleur"
        label="Couleur"
        footer="Seule la couleur des boutons et des jauges change. En sombre, l’accent reste cuivré."
      >
        {appearanceChoices.map(({ id, label, swatch }) => (
          <SettingsChoice
            key={id}
            label={label}
            checked={palette === id}
            onChoose={() => {
              applyPalette(id);
              onSaved?.();
            }}
          >
            <span className="ios-swatch" style={{ background: swatch[0] }} aria-hidden="true" />
          </SettingsChoice>
        ))}
      </SettingsGroup>
    </>
  );
}
