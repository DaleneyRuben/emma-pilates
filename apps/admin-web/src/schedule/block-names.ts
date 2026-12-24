import { shortTypeName } from "./session-labels";

/**
 * 4A: how much of a name the week's columns have room for. `whole` from
 * 1280 px, `initial` («Daniela O.») on a tablet on its side, and `first`
 * («Daniela») while a class is open beside the week.
 */
export type NameRoom = "whole" | "initial" | "first";

const words = (name: string) => name.trim().split(/\s+/);

const withInitial = (name: string) => {
  const [first = "", second] = words(name);
  return second === undefined ? first : `${first} ${second.charAt(0)}.`;
};

/** Names each person of the week in the room there is. */
export function namesFor(
  room: NameRoom,
  everyone: readonly string[],
): (name: string) => string {
  if (room === "whole") return (name) => name;
  if (room === "initial") return withInitial;
  const people = new Map<string, Set<string>>();
  for (const name of everyone) {
    const first = words(name)[0] ?? "";
    people.set(first, (people.get(first) ?? new Set()).add(name));
  }
  return (name) => {
    const first = words(name)[0] ?? "";
    // Two people with one first name need the initial to be told apart.
    return (people.get(first)?.size ?? 0) > 1 ? withInitial(name) : first;
  };
}

/** The types the studio teaches, in the key's order, with their colour. */
export const typeColours = [
  { name: "Reformer", className: "bg-clase-reformer" },
  { name: "Mat", className: "bg-clase-mat" },
  { name: "Barre", className: "bg-clase-barre" },
] as const;

/** A type the key does not name is white. */
export const typeColour = (classTypeName: string): string => {
  const short = shortTypeName(classTypeName).trim().toLowerCase();
  return (
    typeColours.find(({ name }) => name.toLowerCase() === short)?.className ??
    "bg-superficie"
  );
};
