import { describe, expect, it } from 'vitest';
import raw from './styles.css?raw';

/** The stylesheet without comments, which may name light-dark() in prose. */
const css = raw.replace(/\/\*[\s\S]*?\*\//g, '');
const SUPPORTS = '@supports (color: light-dark(#000, #fff))';

/** The text of the block that opens at the first "{" after `start`, braces included. */
function blockAt(text: string, start: number): string {
  const open = text.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth += 1;
    if (text[i] === '}' && --depth === 0) return text.slice(start, i + 1);
  }
  return text.slice(start);
}

// Browsers without light-dark() (Safari before 17.5, Chrome before 123) drop every
// var() that holds it, which leaves white header and button text on a white page.
describe('colour variables', () => {
  const at = css.indexOf(SUPPORTS);

  it('use light-dark() only inside a feature check', () => {
    expect(at).toBeGreaterThan(-1);
    const outside = css.replace(blockAt(css, at), '');
    expect(outside).not.toContain('light-dark(');
  });

  it('each have a plain colour for browsers that skip the feature check', () => {
    const names = [...css.matchAll(/(--[\w-]+):\s*light-dark\(/g)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(0);
    const before = css.slice(0, Math.max(at, 0));
    for (const name of names) expect(before).toMatch(new RegExp(`${name}:\\s*#[0-9a-f]{6};`));
  });
});
