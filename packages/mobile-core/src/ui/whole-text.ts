const noBreak = "\u00a0";
/** A line may end after a dash even before a no-break space: this joins them, and draws nothing. */
const joiner = "\u2060";

const weekdays = "lun|mar|mié|jue|vie|sáb|dom";
const shortMonths = "ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic";
const months =
  "enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre";
const units = "min|minutos|h|horas?|días?|mes|meses|clases?|lugar|lugares";
const wordEnd = "(?![a-záéíóúñ])";

/** Each pair a line may never part: the words on both sides of the space. */
const pairs: readonly RegExp[] = [
  // «Bs 476»
  /(Bs) (?=\d)/gi,
  // «15 %», «50 min», «6 lugares», «20 ene»
  new RegExp(`(\\d) (?=%|(?:${units}|${shortMonths})${wordEnd})`, "gi"),
  // «2 h 30»
  /(\d[ \u00a0]h) (?=\d)/g,
  // «mié 20»
  new RegExp(`((?:^|[^a-záéíóúñ])(?:${weekdays})) (?=\\d)`, "gi"),
  // «Reformer 3»: a piece of equipment and its number.
  /(Reformer|Cadillac|Silla) (?=\d)/gi,
  // «¡Llevas 2 clases esta semana! 💪», «¡Tu primera clase es hoy! ✨»: a drawing never stands alone on a line.
  /(\S) (?=[\ud83c-\ud83e\u2728])/g,
  // «09:00 – 10:00»
  /(\d:\d\d) (?=–\u2060?[ \u00a0]\d)/g,
  // «NIT 4567890»
  /\b(NIT|CI) (?=\d)/g,
  // «a las 08:00»
  /(\ba las?) (?=\d)/g,
  /(\ba) (?=las?\u00a0\d)/g,
];
/** The end of «09:00 – 10:00» */
const rangeEnd = /(\d:\d\d[ \u00a0]–)[ \u00a0](?=\d)/g;
/** «1 de 2», «20 de enero» */
const ofPair = new RegExp(`(\\d) de (?=\\d|(?:${months})${wordEnd})`, "gi");

/**
 * Ties a figure to its unit, and a date's parts together, so a line that wraps
 * never leaves half of one behind (UI audit: «Bs / 476», «mié 20 / ene»).
 */
export function wholeFigures(text: string): string {
  return pairs.reduce(
    (tied, pair) => tied.replace(pair, `$1${noBreak}`),
    text.replace(ofPair, `$1${noBreak}de${noBreak}`).replace(rangeEnd, `$1${joiner}${noBreak}`),
  );
}

/**
 * The same text with a new line in place of each « · » that its drawn `lines`
 * leave at the end or the start of a line. Unchanged when the lines are not
 * the text's own (cut with «…»).
 */
export function breakAtDots(text: string, lines: readonly string[]): string {
  const source = text.toLowerCase();
  const places: { end: number; start: number }[] = [];
  let from = 0;
  for (const line of lines) {
    // A line comes back in capitals where its style draws them.
    const words = line.toLowerCase().trim();
    if (words === "") continue;
    const start = source.indexOf(words, from);
    if (start < 0) return text;
    from = start + words.length;
    places.push({ end: from, start });
  }
  let result = "";
  let kept = 0;
  places.slice(0, -1).forEach(({ end }, index) => {
    const next = places[index + 1]!.start;
    const ends = text[end - 1] === "·";
    if (!ends && text[next] !== "·") return;
    result += `${text.slice(kept, ends ? end - 1 : end).trimEnd()}\n`;
    kept = ends ? next : next + 1;
    while (/\s/.test(text[kept] ?? "")) kept += 1;
  });
  return result + text.slice(kept);
}
