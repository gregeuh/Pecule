import test from "node:test";
import assert from "node:assert/strict";
import {
  appearanceChoices,
  paletteBootstrap,
  readPalette,
} from "../lib/appearance.ts";

test("unknown palettes fall back to Pêche; choices are listed in order", () => {
  assert.equal(readPalette("rose"), "peche");
  assert.equal(readPalette(null), "peche");
  assert.equal(readPalette("ocean"), "ocean");
  assert.deepEqual(
    appearanceChoices.map((c) => c.label),
    ["Cuivre", "Lavande", "Menthe", "Océan"],
  );
});

test("the bootstrap sets the palette and never throws without storage", () => {
  const doc = { documentElement: { dataset: {} } };
  assert.doesNotThrow(() => new Function("document", "localStorage", paletteBootstrap)(doc, undefined));
  assert.equal(doc.documentElement.dataset.palette, "peche");
  const doc2 = { documentElement: { dataset: {} } };
  new Function("document", "localStorage", paletteBootstrap)(doc2, { getItem: () => "lavande" });
  assert.equal(doc2.documentElement.dataset.palette, "lavande");
});

test("light palettes share the warm grey status bar; the bootstrap applies it", async () => {
  const { paletteThemeColor } = await import("../lib/appearance.ts");
  assert.equal(paletteThemeColor("lavande"), "#f4f2ee");
  assert.equal(paletteThemeColor("ocean"), "#f4f2ee");
  assert.equal(paletteThemeColor("rose"), "#f4f2ee");
  const meta = { content: "#000000" };
  const doc = {
    documentElement: { dataset: {} },
    querySelector: (s) => (/theme-color/.test(s) && /light/.test(s) ? meta : null),
  };
  new Function("document", "localStorage", paletteBootstrap)(doc, { getItem: () => "menthe" });
  assert.equal(meta.content, "#f4f2ee");
});

test("reduced transparency is remembered per device and applied before the first paint", async () => {
  const { TRANSPARENCY_KEY } = await import("../lib/appearance.ts");
  assert.equal(TRANSPARENCY_KEY, "pecule-transparency");
  const doc = { documentElement: { dataset: {} }, querySelector: () => null };
  new Function("document", "localStorage", paletteBootstrap)(doc, {
    getItem: (k) => (k === TRANSPARENCY_KEY ? "reduced" : null),
  });
  assert.equal(doc.documentElement.dataset.transparency, "reduced");
  const plain = { documentElement: { dataset: {} }, querySelector: () => null };
  new Function("document", "localStorage", paletteBootstrap)(plain, { getItem: () => null });
  assert.equal(plain.documentElement.dataset.transparency, undefined);
});
