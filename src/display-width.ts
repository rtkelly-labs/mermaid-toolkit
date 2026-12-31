// One entry per terminal column. A double-width grapheme owns both cells
// but renders only once. Printable ASCII can be indexed directly.
let segmenter: Intl.Segmenter | undefined;

export function displayCells(text: string): string | string[] {
  if (/^[ -~]*$/.test(text)) return text;

  segmenter ??= new Intl.Segmenter();
  const cells: string[] = [];
  let prefix = '';
  for (const { segment } of segmenter.segment(text)) {
    if (
      /^[\p{Mark}\p{Cf}\p{Cc}\p{Default_Ignorable_Code_Point}]+$/u.test(segment)
    ) {
      prefix += segment;
      continue;
    }

    cells.push(prefix + segment);
    prefix = '';
    // Common wide/fullwidth ranges (Unicode UAX #11) and emoji. Treat
    // ambiguous-width characters (including the box borders) as narrow.
    if (
      /^[\u1100-\u115f\u2329\u232a\u2630-\u2637\u268a-\u268f\u2e80-\u303e\u3040-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe19\ufe30-\ufe6f\uff01-\uff60\uffe0-\uffe6\u{16fe0}-\u{18dff}\u{1aff0}-\u{1b2ff}\u{1f200}-\u{1f251}\u{20000}-\u{3fffd}]/u.test(
        segment,
      ) ||
      /\p{Emoji_Presentation}|\p{Emoji}\ufe0f|\u20e3/u.test(segment)
    ) {
      cells.push('');
    }
  }
  if (prefix && cells.length) {
    const last = cells.length - 1;
    cells[cells[last] ? last : last - 1] += prefix;
  }
  return cells;
}

export function displayWidth(text: string): number {
  return displayCells(text).length;
}
