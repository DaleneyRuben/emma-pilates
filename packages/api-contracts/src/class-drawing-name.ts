type KnownClass = "barre" | "mat" | "prenatal" | "reformer" | "senior";

/**
 * The studio's five classes, by a whole word of the name, so that neither
 * «Matinal» nor «Matías» is Mat. In this order: a «Mat Prenatal» is Prenatal.
 */
const knownWords: readonly [string, KnownClass][] = [
  ["prenatal", "prenatal"],
  ["60+", "senior"],
  ["barre", "barre"],
  ["reformer", "reformer"],
  ["mat", "mat"],
];

export function knownClass(name: string): KnownClass | undefined {
  const words = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9+]+/);
  return knownWords.find(([word]) => words.includes(word))?.[1];
}

const generalNames = [
  "general1",
  "general2",
  "general3",
  "general4",
  "general5",
] as const;

export type ClassDrawingName = KnownClass | (typeof generalNames)[number];

/**
 * Which of the ten drawings a class takes, the same in both apps and on the
 * web. One outside the five takes a general drawing, by the sum of its name's
 * character codes: always the same one. By the name because the history and the
 * bookings carry no id.
 */
export function classDrawingName(classType: string): ClassDrawingName {
  const known = knownClass(classType);
  if (known !== undefined) return known;
  let sum = 0;
  for (const letter of classType.trim().toLowerCase())
    sum += letter.charCodeAt(0);
  return generalNames[sum % generalNames.length]!;
}
