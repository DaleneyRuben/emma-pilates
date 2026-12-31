import { screen } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import { emptyPageHandlers } from "../../test/page-handlers";
import {
  acquisitionHandler,
  clientPage,
  clientRow,
  clientsPath,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

// Gift classes count as classes she has left, as on her file.
describe("the classes left in the search", () => {
  useMockServer();

  it.each([
    [7, 0, "7 restantes"],
    [0, 2, "2 restantes"],
    [0, 1, "1 restante"],
    [3, 2, "5 restantes"],
  ])(
    "with %i of her plan and %i as a gift says «%s»",
    async (remaining, extraClasses, line) => {
      const row = clientRow("Valeria Quiroga", {
        planName: "Mensual",
        remainingClassAllowance: remaining,
        originalClassAllowance: 12,
        extraClasses,
      });
      server.use(
        http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([row]))),
        acquisitionHandler(),
        ...signedInHandlers(),
        ...emptyPageHandlers(),
      );
      const { user } = renderAdmin("/");
      await screen.findByRole("heading", { level: 1, name: /^Buen/ });
      await user.type(
        screen.getByRole("combobox", { name: "Buscar una clienta" }),
        "val",
      );

      expect(
        await screen.findByRole("option", { name: /^Valeria Quiroga/ }),
      ).toHaveTextContent(new RegExp(` · ${line}$`));
    },
  );
});
