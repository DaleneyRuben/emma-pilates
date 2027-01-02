/** Words a line may not part, as «a las 14:00»: the whole goes down together. */
export const tied = (words: string) => words.replaceAll(" ", "\u00a0");
