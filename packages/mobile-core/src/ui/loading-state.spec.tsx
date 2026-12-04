import { render } from "@testing-library/react-native";

import { LoadingState } from "./loading-state";
import { BoneList } from "./skeleton";
import { BoneButton, BoneTitle } from "./skeleton-pieces";

// Owner decision 9 (2026-12-01): a screen that loads draws its own shape in
// rosa tones (rule 26); the logo appears only when the app opens.
describe("LoadingState", () => {
  it("is announced as progress with the screen's label and shows no text", async () => {
    const screen = await render(<LoadingState label="Cargando clases" />);

    expect(screen.getByRole("progressbar", { name: "Cargando clases" })).toBeOnTheScreen();
    expect(screen.queryByText(/Cargando/)).toBeNull();
  });

  it("never draws the logo", async () => {
    const screen = await render(<LoadingState label="Cargando clases" />);

    expect(screen.queryByTestId("loading-state-logo")).toBeNull();
  });

  it("draws a list of rows by default", async () => {
    const screen = await render(<LoadingState label="Cargando clases" />);

    expect(screen.getByTestId("skeleton-list")).toBeOnTheScreen();
    expect(screen.getAllByTestId("skeleton-row")).toHaveLength(4);
    expect(screen.queryByTestId("skeleton-main-card")).toBeNull();
  });

  it("puts the main card over the list when the screen opens with one", async () => {
    const screen = await render(<LoadingState label="Cargando inicio" shape="main-card-list" />);

    expect(screen.getByTestId("skeleton-main-card")).toHaveStyle({
      backgroundColor: "#E7CCBF",
      borderRadius: 24,
    });
    expect(screen.getAllByTestId("skeleton-row")).toHaveLength(3);
  });

  it("draws labelled fields and a button for a form", async () => {
    const screen = await render(<LoadingState label="Cargando datos" shape="form" />);

    expect(screen.getAllByTestId("skeleton-field")).toHaveLength(3);
    expect(screen.getByTestId("skeleton-button")).toBeOnTheScreen();
  });

  it("draws the main card and a block of facts for a detail", async () => {
    const screen = await render(<LoadingState label="Cargando clase" shape="detail" />);

    expect(screen.getByTestId("skeleton-main-card")).toBeOnTheScreen();
    expect(screen.getByTestId("skeleton-facts")).toBeOnTheScreen();
  });

  it("draws a board's own bones instead of a shape when the screen passes them", async () => {
    const screen = await render(
      <LoadingState label="Cargando alternativas">
        <BoneTitle width={170} />
        <BoneList rows={3} />
        <BoneButton />
      </LoadingState>,
    );

    expect(screen.getByRole("progressbar", { name: "Cargando alternativas" })).toHaveStyle({
      gap: 10,
    });
    expect(screen.getByTestId("skeleton-title")).toHaveStyle({ marginTop: 6 });
    expect(screen.getAllByTestId("skeleton-row")).toHaveLength(3);
    expect(screen.getByTestId("skeleton-button")).toBeOnTheScreen();
  });

  it("lets a list draw the board's own row", async () => {
    const screen = await render(
      <LoadingState label="Cargando planes">
        <BoneList row={() => <BoneTitle width={64} />} rows={2} />
      </LoadingState>,
    );

    expect(screen.queryByTestId("skeleton-row")).toBeNull();
    expect(screen.getAllByTestId("skeleton-title")).toHaveLength(2);
  });
});
