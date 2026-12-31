import { describe, expect, it } from 'vitest';
import { ASCII_CHARS } from '../src/constants';
import { Grid } from '../src/grid';
import { mermaidToAscii } from '../src/index';

describe('terminal display columns', () => {
  // Use independent column counts, not the renderer to measure its own output.
  it.each([
    ['日本語テキスト', 14],
    ['ＡＢＣ', 6],
    ['🚀', 2],
    ['👩‍💻', 2],
    ['e\u0301', 1],
    ['𝔸', 1],
    ['a\u200bb', 2],
    ['🇨🇦', 2],
    ['a中👩🏽‍💻e\u0301', 6],
    ['ｶﾅ', 2],
    ['中\u200b', 2],
    ['a\u200b', 1],
    ['한글', 4],
    ['กำ', 2],
    ['ກຳ', 2],
    ['각', 2],
    ['1️⃣', 2],
    ['┌→', 2],
    ['\u200bA', 1],
    ['✈️', 2],
    ['𠀀', 2],
  ] as const)('aligns both boxes around %s (%i columns)', (label, width) => {
    const [top, middle, bottom] = mermaidToAscii(
      `graph LR\n A[${label}] --> B[B]`,
      { asciiOnly: true },
    ).split('\n');
    expect(top).toBe(`+${'-'.repeat(width + 2)}+     +---+`);
    expect(middle).toBe(`| ${label} |-----> B |`);
    expect(bottom).toBe(top);
  });

  it('centres an edge label by display columns', () => {
    const [top] = mermaidToAscii('graph LR\n A -->|界| B').split('\n');
    expect(top).toBe('┌───┐ 界  ┌───┐');
  });

  it('widens only the gap that needs extra columns', () => {
    const [top] = mermaidToAscii('graph LR\n A -->|日本語| B\n B --> C', {
      asciiOnly: true,
    }).split('\n');
    expect(top).toBe('+---+日本語+---+     +---+');
  });

  it.each([
    ['A[A] -->|retry| A', 'retry'],
    ['A --> B\n B -->|back to start 🚀| A', 'back to start 🚀'],
  ])('preserves a returning edge label in %s', (input, label) => {
    const [top] = mermaidToAscii(`graph LR\n ${input}`, {
      asciiOnly: true,
    }).split('\n');
    expect(top).toContain(label);
    expect(top.startsWith('+---+')).toBe(true);
  });

  it('measures a zero-width label without allocating a visible column', () => {
    const [top] = mermaidToAscii('graph LR\n A[\u200b]').split('\n');
    expect(top).toBe('┌──┐');
  });

  it('retains a vertical edge label and its combining marks', () => {
    const lines = mermaidToAscii('graph TD\n A -->| e\u0301中 | B').split('\n');
    expect(lines[5]).toBe('  │  e\u0301中');
  });

  it('reserves the second column of a wide grapheme even at the end of a row', () => {
    const grid = new Grid(ASCII_CHARS);
    grid.drawText(0, 0, 'x👩‍💻');
    expect(grid.getDimensions().width).toBe(3);
    expect(grid.render()).toBe('x👩‍💻');
  });

  it('leaves a whole grapheme out if only one column fits', () => {
    const grid = new Grid(ASCII_CHARS);
    grid.drawBox(0, 0, 4, 3, 'x👩‍💻');
    expect(grid.render()).toBe('+--+\n|x |\n+--+');
  });
});
