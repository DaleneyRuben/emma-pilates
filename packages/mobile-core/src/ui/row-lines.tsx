import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { colors } from "./tokens";

/**
 * Where a row's words start, which is where the line over it starts; or
 * `fact`, a label and its value, which take no lines (follow-up 370).
 */
export type RowLine = number | "fact";

export type RowLineProps = {
  children: ReactNode;
  /** For rows that do not say it themselves in `rowLine`. */
  inset?: RowLine;
  testID?: string;
};

/** What a row component may carry: `SomeRow.rowLine = 50`. */
type RowType = { rowLine?: RowLine | ((props: never) => RowLine) };

type RowElement = ReactElement<{ children?: ReactNode; selected?: boolean }>;

function lineOf(row: RowElement): RowLine {
  const { rowLine } = typeof row.type === "string" ? {} : (row.type as RowType);
  if (rowLine === undefined) {
    // A plain `View` around one row, such as its spoken label, is that row.
    const inside = Children.toArray(row.props.children);
    const [only] = inside;
    return row.type === View && inside.length === 1 && isValidElement(only)
      ? lineOf(only as RowElement)
      : 0;
  }
  return typeof rowLine === "function" ? rowLine(row.props as never) : rowLine;
}

/** The one soft line between two rows of a list. */
export function SoftLine({ inset = 0, testID }: { inset?: number; testID?: string }) {
  return <View style={[styles.line, { marginLeft: inset }]} testID={testID} />;
}

/**
 * The rows of one list (follow-up 370, owner 2026-12-25): a soft line between
 * two of them, from where the words start; none over the first, under the
 * last, beside the chosen one, or between two facts.
 */
export function RowLines({ children, inset, testID }: RowLineProps) {
  const rows = Children.toArray(children).filter((row): row is RowElement => isValidElement(row));
  const lines = rows.map((row) => inset ?? lineOf(row));
  const facts = (index: number) => lines[index] === "fact" && lines[index - 1] === "fact";
  const chosen = (index: number) => rows[index]?.props.selected === true;
  return (
    <>
      {rows.map((row, index) => {
        const line = lines[index];
        const drawn = index > 0 && !facts(index) && !chosen(index) && !chosen(index - 1);
        return (
          <Fragment key={row.key ?? index}>
            {drawn ? (
              <SoftLine inset={typeof line === "number" ? line : 0} testID={testID} />
            ) : null}
            {row}
          </Fragment>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  line: { backgroundColor: colors.rowLine, height: 1 },
});
