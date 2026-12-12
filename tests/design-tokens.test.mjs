import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import postcss from "postcss";

// app/reference.css is the compiled base sheet and stays as it is; theme.css owns the values.
const sheets = (await readdir(new URL("../app/", import.meta.url))).filter(
  (f) => f.endsWith(".css") && f !== "reference.css" && f !== "theme.css",
);
const declarations = async (prop) => {
  const out = [];
  for (const file of sheets) {
    const css = postcss.parse(await readFile(new URL("../app/" + file, import.meta.url), "utf8"));
    css.walkDecls((d) => {
      if (
        d.parent?.parent?.type === "atrule" &&
        d.parent.parent.name === "media" &&
        /print/.test(d.parent.parent.params)
      )
        return;
      if (prop.test(d.prop)) out.push({ file, selector: d.parent.selector, prop: d.prop, value: d.value });
    });
  }
  return out;
};

test("text sizes never follow the screen width (no clamp, no vw)", async () => {
  const fluid = (await declarations(/^font(-size)?$/)).filter((d) => /clamp\(|vw/.test(d.value));
  assert.deepEqual(fluid, []);
});

test("no 14 px text: the scale goes 12, 13, 15, 17, 20, 28, 34", async () => {
  const fourteen = (await declarations(/^font(-size)?$/)).filter((d) => /(^|\s)14px/.test(d.value));
  assert.deepEqual(fourteen, []);
});

test("rounded corners use the --radius-* tokens, never a size in px or rem", async () => {
  const raw = (await declarations(/^border(-[a-z]+)*-radius$/)).filter(
    (d) => /\d(px|rem)/.test(d.value) && !/^0px$/.test(d.value),
  );
  assert.deepEqual(raw, []);
});

test("globals.css takes every colour from the theme (only shadows keep their own)", async () => {
  const css = postcss.parse(await readFile(new URL("../app/globals.css", import.meta.url), "utf8"));
  const raw = [];
  css.walkDecls((d) => {
    if (d.prop.startsWith("--") || /shadow/.test(d.prop)) return;
    if (/#[0-9a-f]{3,8}\b/i.test(d.value)) raw.push(`${d.parent.selector} ${d.prop}: ${d.value}`);
  });
  assert.deepEqual(raw, []);
});
