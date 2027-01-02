// One entry per terminal column. A double-width grapheme owns both cells
// but renders only once. Printable ASCII can be indexed directly.
let segmenter: Intl.Segmenter | undefined;

// Emoji sequences occupy a single pair of columns. Other graphemes can
// contain multiple spacing characters (for example, Thai ก + ำ).
function clusterWidth(segment: string): number {
  if (/\p{Emoji_Presentation}|\p{Emoji}\ufe0f|[0-9#*]\u20e3/u.test(segment))
    return 2;

  let width = 0;
  for (const char of segment) {
    if (
      /[\p{Mark}\p{Cf}\p{Cc}\p{Default_Ignorable_Code_Point}\u1160-\u11ff\ud7b0-\ud7ff]/u.test(
        char,
      )
    )
      continue;
    // Common wide and fullwidth ranges from Unicode UAX #11. Ambiguous
    // characters, including the box borders, are narrow.
    width +=
      /[\u1100-\u115f\u2329\u232a\u2630-\u2637\u268a-\u268f\u2e80-\u303e\u3040-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe19\ufe30-\ufe6f\uff01-\uff60\uffe0-\uffe6\u{16fe0}-\u{18dff}\u{1aff0}-\u{1b2ff}\u{1f200}-\u{1f251}\u{20000}-\u{3fffd}]/u.test(
        char,
      )
        ? 2
        : 1;
  }
  return width;
}

export function displayCells(text: string): string | string[] {
  if (/^[ -~]*$/.test(text)) return text;

  segmenter ??= new Intl.Segmenter();
  const cells: string[] = [];
  let prefix = '';
  let last = -1;
  for (const { segment } of segmenter.segment(text)) {
    const width = clusterWidth(segment);
    if (!width) {
      if (last < 0) prefix += segment;
      else cells[last] += segment;
      continue;
    }
    last = cells.length;
    cells.push(prefix + segment);
    prefix = '';
    for (let i = 1; i < width; i++) cells.push('');
  }
  return cells;
}

export function displayWidth(text: string): number {
  return displayCells(text).length;
}
