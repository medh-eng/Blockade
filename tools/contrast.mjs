import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { cssPalette, themes } from "../packages/client/src/theme/palettes.ts";

function luminance(hex) {
  const channels = hex
    .slice(1)
    .match(/../g)
    .map((part) => Number.parseInt(part, 16) / 255);
  const linear = channels.map((value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

function contrast(a, b) {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

for (const theme of Object.values(themes)) {
  const colors = cssPalette(theme);
  const backgrounds = ["bg", "halo", "surface", "control"];
  const normalText = ["text", "quiet", "amber-text", "mint-text"];
  const pairs = backgrounds.flatMap((background) => normalText.map((text) => [text, background, 4.5]));
  pairs.push(["dark-ink", "amber", 4.5], ["detour-green", "surface", 4.5], ["detour-gold", "surface", 4.5]);
  for (const background of backgrounds) pairs.push(["highlight", background, 3]);

  for (const [text, background, minimum] of pairs) {
    const ratio = contrast(colors[text], colors[background]);
    assert.ok(
      ratio >= minimum,
      `${theme.name} ${text} against ${background}: ${ratio.toFixed(2)}:1 (requires ${minimum}:1)`,
    );
  }
  const hex = (color) => `#${color.toString(16).padStart(6, "0")}`;
  assert.ok(
    contrast(hex(theme.board.label), hex(theme.board.slab)) >= 4.5,
    `${theme.name} board coordinates`,
  );
  console.log(`${theme.name} passes WCAG AA contrast for text and focus outlines.`);
}

const literal =
  /#[\da-f]{3,8}\b|\b0x[\da-f]{6,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\s*\(|(?:[:(,]\s*|["'])(?:black|white|transparent|red|green|blue|gold)(?=\s*[;),}"'])/i;
const client = new URL("../packages/client/", import.meta.url);
const sources = (await readdir(new URL("src/", client), { recursive: true }))
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => !path.startsWith("theme/") && /\.(?:css|tsx?|html)$/.test(path))
  .map((path) => `src/${path}`);
for (const file of ["index.html", ...sources]) {
  const content = await readFile(new URL(file, client), "utf8");
  const hit = literal.exec(content);
  assert.ok(!hit, `Move the color literal "${hit?.[0]}" in ${file} into the theme.`);
}
