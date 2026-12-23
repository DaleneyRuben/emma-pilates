export const firstWeekLine = (classes: number): string =>
  classes === 1
    ? "Hay 1 clase en la primera semana."
    : `Hay ${classes} clases en la primera semana.`;

export const buyersLine = (buyers: number): string =>
  buyers === 1
    ? "Avisaremos a la clienta que ya compró."
    : `Avisaremos a las ${buyers} que ya compraron.`;

/** «Carla, Rosa y Lucía»; past three, «Carla, Rosa y 4 más». */
const namesOf = (names: readonly string[]): string => {
  const first = names.map((name) => name.trim().split(/\s+/)[0]);
  if (first.length <= 1) return first.join("");
  const shown = first.length > 3 ? first.slice(0, 2) : first.slice(0, -1);
  const last =
    first.length > 3 ? `${first.length - 2} más` : first[first.length - 1];
  return `${shown.join(", ")} y ${last}`;
};

export const withoutNoticesLine = (names: readonly string[]): string =>
  names.length === 1
    ? `${namesOf(names)} no recibe avisos en el teléfono. Escríbele.`
    : `${namesOf(names)} no reciben avisos en el teléfono. Escríbeles.`;
