import type { AdminFeedbackDto } from "@pilates/api-contracts";
import { render, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { CommentsList, FilterButton } from "./comments-list";

const comment = (id: string, senderName: string): AdminFeedbackDto =>
  ({
    app: "client",
    createdAt: "2026-11-26T15:20:00.000Z",
    id,
    senderName,
    text: "No encuentro dónde ver mi lista de espera desde Inicio.",
    type: "problem",
  }) as AdminFeedbackDto;

const now = new Date("2026-11-26T18:00:00.000Z");
const noop = () => undefined;

// E-F18, E-F25, E-F26: the comments are rows split by
// full lines, each with two initials, two lines of text and a chevron.
describe("E-F18 comments list", () => {
  it("draws the comments as rows of one card split by hairlines", async () => {
    const screen = await render(
      <CommentsList
        comments={[comment("1", "Ana Pérez"), comment("2", "Daniela Ortiz")]}
        now={now}
        onOpen={noop}
      />,
    );

    const card = screen.getByTestId("comments-card");
    expect(within(card).getAllByRole("button")).toHaveLength(2);
    expect(within(card).getAllByTestId("comments-hairline")).toHaveLength(1);
    // 344u: the filter's line, right over them, is their first one.
    expect(card).toHaveStyle({ borderBottomWidth: 1, borderTopWidth: 0, marginTop: -10 });
  });

  it("shows two initials, the text cut at two lines and a chevron on each row", async () => {
    const screen = await render(
      <CommentsList comments={[comment("1", "Lucía Fernández")]} now={now} onOpen={noop} />,
    );

    const row = within(screen.getByRole("button", { name: /^Lucía Fernández/ }));
    // Board E-F18 (audit E25): the initials white on a filled rosa 600 disc.
    expect(row.getByText("LF")).toHaveStyle({ color: "#4A4A4A" });
    // Audit SE-23 (E-F18): a 40 pt disc, the initials in 14 (audit 2-22).
    let disc: ReturnType<typeof row.getByText> | null = row.getByText("LF");
    while (disc !== null && StyleSheet.flatten(disc.props.style)?.width === undefined) {
      disc = disc.parent;
    }
    expect(disc).toHaveStyle({ height: 40, width: 40 });
    expect(row.getByText("LF")).toHaveStyle({ fontSize: 14 });
    expect(row.getByText(/lista de espera/)).toHaveProp("numberOfLines", 2);
    expect(row.getByTestId("chevron", { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it("puts a tag before «Filtrar»", async () => {
    const screen = await render(<FilterButton count={0} onPress={noop} />);

    const button = within(screen.getByRole("button", { name: "Filtrar" }));
    expect(button.getByTestId("glyph-tag", { includeHiddenElements: true })).toBeOnTheScreen();
  });

  // Audit SE-20 (E-F18): off, «Filtrar» is the kit's small outline button.
  it("draws «Filtrar» off as a 44 pt button with a 1 pt rosa 400 outline", async () => {
    const screen = await render(<FilterButton count={0} onPress={noop} />);

    expect(screen.getByRole("button", { name: "Filtrar" })).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#C8A09D",
      borderWidth: 1,
      minHeight: 44,
    });
  });

  it("fills «Filtrar» rosa profundo once a filter is on", async () => {
    const screen = await render(<FilterButton count={2} onPress={noop} />);

    expect(screen.getByRole("button", { name: "Filtrar · 2" })).toHaveStyle({
      backgroundColor: "#93615D",
      minHeight: 44,
    });
  });

  // Rule 32 (F18T): the comment open beside the list is filled, with no chevron.
  it("fills the chosen comment's row", async () => {
    const screen = await render(
      <CommentsList
        comments={[comment("1", "Lucía Fernández")]}
        now={now}
        onOpen={noop}
        selectedId="1"
      />,
    );

    const row = screen.getByRole("button", { name: /^Lucía Fernández/ });
    expect(row).toHaveStyle({ backgroundColor: "#93615D" });
    expect(within(row).queryByTestId("chevron", { includeHiddenElements: true })).toBeNull();
  });
});
