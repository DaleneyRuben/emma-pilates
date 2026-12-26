import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react-native";

import { ClientBanner } from "./client-banner";

describe("ClientBanner", () => {
  // v2 S07: a Lino strip with her initials and her name in bold.
  it("names the Client beside her initials on Lino", async () => {
    const screen = await render(
      <QueryClientProvider client={new QueryClient()}>
        <ClientBanner
          action="Reservando para"
          clientName="Lucía Fernández"
          clientPhoto={null}
          detail="8 clases en su plan"
        />
      </QueryClientProvider>,
    );

    expect(screen.getByText("LF")).toBeOnTheScreen();
    expect(screen.getByText("Reservando para Lucía Fernández · 8 clases en su plan")).toHaveStyle({
      color: "#4A4A4A",
    });
    expect(screen.getByText("Lucía Fernández")).toHaveStyle({ color: "#4A4A4A" });
    expect(screen.getByTestId("client-banner")).toHaveStyle({ backgroundColor: "transparent" });
    // Audit SB-16 (E-R12 para-quien): padding 8, a 14 pt sentence with the name in 600.
    expect(screen.getByTestId("client-banner")).toHaveStyle({ paddingVertical: 8 });
    // 344u: her face and the sentence start and end with the lines.
    expect(screen.getByTestId("client-banner")).not.toHaveStyle({ paddingHorizontal: 12 });
    expect(screen.getByText("Reservando para Lucía Fernández · 8 clases en su plan")).toHaveStyle({
      fontFamily: "FiraSans_400Regular",
      fontSize: 14,
    });
    expect(screen.getByText("Lucía Fernández")).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 14,
    });
  });
});
