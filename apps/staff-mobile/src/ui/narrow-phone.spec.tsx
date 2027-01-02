import { render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { ChannelGrid } from "../assistant/channel-grid";
import { DayStrip } from "./day-strip";
import { RootHeader } from "./root-header";
import { useRoleDayEyebrow } from "./role-day-eyebrow";
import { ValueRow } from "./value-row";

const window = (width: number, fontScale = 1) =>
  jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: 844, scale: 2, fontScale });

function Header() {
  return <RootHeader eyebrow={useRoleDayEyebrow("Instructora", "2026-12-31")} title="Hola, Emma" />;
}

// UI audit, 2026-12-31: what broke or was cut on a 320 pt phone.
describe("a narrow phone", () => {
  afterEach(() => jest.restoreAllMocks());

  it("shortens the date over the greeting (STB-030)", async () => {
    window(320);
    const screen = await render(<Header />);

    expect(screen.getByText("Instructora · jue 31 dic")).toBeOnTheScreen();
  });

  it("keeps the whole date on the boards' phone", async () => {
    window(390);
    const screen = await render(<Header />);

    expect(screen.getByText("Instructora · Jueves 31 de diciembre")).toBeOnTheScreen();
  });

  it("keeps «¿Cómo nos conoció?» in two columns (STA-030)", async () => {
    const screen = await render(
      <ChannelGrid label="¿Cómo nos conoció?" onChange={jest.fn()} value={null} />,
    );

    expect(screen.getAllByTestId("acquisition-channel-row")).toHaveLength(4);
    expect(screen.getByTestId("acquisition-channel-instagram")).toHaveStyle({ flex: 1 });
  });

  it("keeps «Recomendación» whole with large letters (STA-031)", async () => {
    window(320);
    const screen = await render(
      <ChannelGrid label="¿Cómo nos conoció?" onChange={jest.fn()} value={null} />,
    );

    expect(screen.getByText("Recomendación de una amiga")).toHaveProp("maxFontSizeMultiplier", 1);
  });

  it("holds the days' names inside their tiles (STA-044)", async () => {
    const screen = await render(
      <DayStrip
        dates={["2026-12-31", "2027-01-01"]}
        onSelect={jest.fn()}
        selected="2026-12-31"
        testIDPrefix="day"
        today="2026-12-31"
      />,
    );

    expect(screen.getByText("vie")).toHaveProp("maxFontSizeMultiplier", 1.1);
  });

  it("wraps the value, never the key's word (STA-031)", async () => {
    const screen = await render(<ValueRow label="Vence" value="mar 2 feb (antes lun 18 ene)" />);

    expect(screen.getByText("Vence")).toHaveStyle({ flexShrink: 0 });
    expect(screen.getByText("mar 2 feb (antes lun 18 ene)")).toHaveStyle({ flexShrink: 1 });
  });
});
