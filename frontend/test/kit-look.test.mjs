// The suite look: <html> is data-app="media" and loads the kit first; every Tailwind colour name is a kit
// token; no component or stylesheet writes a colour literal or a stock Tailwind hue (those ignore the theme).
import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const files = dir => readdirSync(join(root, dir), { recursive: true }).filter(f => /\.(tsx?|css)$/.test(f)).map(f => join(dir, f));

test('the layout loads the kit before globals.css and sets data-app="media"', () => {
  const s = read('app/layout.tsx');
  assert.match(s, /<html lang="en" data-app="media"/);
  const order = ['octopus-kit/tokens/tokens.css', 'octopus-kit/tokens/accents.css', 'octopus-kit/ui/base.css', 'octopus-kit/ui/components.css', 'octopus-kit/ui/layout.css', './globals.css'];
  let at = -1;
  for (const m of order) { const i = s.indexOf(`import '${m}'`); assert.ok(i > at, `${m} missing or out of order`); at = i; }
  assert.match(s, /OCTOPUS_THEME_BOOT/);
  assert.match(read('next.config.mjs'), /env: \{ OCTOPUS_THEME_BOOT: themeBoot \}/);
});

test('every Tailwind colour is a kit token (or the one music pair)', () => {
  const s = read('tailwind.config.ts');
  const block = s.slice(s.indexOf('colors: {'), s.indexOf('fontFamily'));
  for (const m of block.matchAll(/^\s+'?([\w-]+)'?:\s+(.+),$/gm)) {
    if (m[1] === 'pink') continue;
    assert.match(m[2], /^(solid\('[\w-]+'\)|withAlpha\(`color-mix\(in srgb, \$\{tok\('[\w-]+'\)\} \d+%, \$\{tok\('[\w-]+'\)\}\)`\))$/, m[1]);
  }
});

test('no colour literals or stock Tailwind hues in the app', () => {
  const bad = [];
  for (const f of [...files('app'), ...files('components')]) {
    const s = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of s.matchAll(/#[0-9a-fA-F]{3,8}\b|\b(?:bg|text|border)-(?:red|green|blue|yellow|purple|pink|gray|zinc|neutral|orange)-\d{2,3}\b/g)) bad.push(`${f}: ${m[0]}`);
  }
  assert.deepStrictEqual(bad, []);
});
