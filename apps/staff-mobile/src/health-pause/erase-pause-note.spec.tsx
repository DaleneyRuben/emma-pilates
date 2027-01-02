import { ApiReadError } from "@pilates/mobile-core";
import { fireEvent, render, waitFor, within } from "@testing-library/react-native";
import type { FreezeReviewDto } from "@pilates/api-contracts";

import { Dimensions } from "react-native";

import App from "../../App";
import { approvedFreeze } from "../administrator/freeze-fixtures";
import { createStaffRuntime, jsonResponse } from "../test-support";
import { activePause } from "./health-pause-fixtures";
import { pauseFetcher, pausesOf, pausesPath, useBoardDay } from "./health-pause-test-support";

jest.setTimeout(30_000);

const erasePath = "/api/v1/administrator/health-pauses/pause-1/note";
const noteText = "Operación de rodilla. Reposo de cuatro semanas.";

const healthRow: FreezeReviewDto = {
  ...approvedFreeze,
  id: "pause-1",
  kind: "health",
  clientId: "client-andrea",
  clientName: "Andrea Rocha",
};

async function openPause(
  role: "administrator" | "coordinator",
  {
    readsAfter = true,
    state = "ended",
    status = 200,
  }: { readsAfter?: boolean; state?: "active" | "ended"; status?: number } = {},
) {
  let note: string | null = noteText;
  const fetcher = pauseFetcher(role, {
    "/api/v1/administrator/payments/pending": () => jsonResponse([]),
    "/api/v1/administrator/freezes": () => jsonResponse([]),
    "/api/v1/administrator/freezes/decided": () => jsonResponse([healthRow]),
    [pausesPath]: () => {
      if (note === null && !readsAfter) throw new ApiReadError(500, "internal_error");
      return jsonResponse(pausesOf([{ ...activePause, note, state }]));
    },
    [`DELETE ${erasePath}`]: () => {
      if (status === 200) note = null;
      return jsonResponse({ id: "pause-1" }, status);
    },
  });
  const screen = await render(<App runtime={createStaffRuntime(fetcher, role)} />);
  await fireEvent.press(await screen.findByRole("button", { name: /^Pausas/ }));
  await fireEvent.press(
    await screen.findByRole("button", { name: "Ver la pausa de Andrea Rocha" }),
  );
  await waitFor(() => expect(screen.getByText(noteText)).toBeOnTheScreen());
  return { fetcher, screen };
}

const erasures = (fetcher: ReturnType<typeof pauseFetcher>) =>
  (fetcher.mock.calls as [string, RequestInit | undefined][]).filter(
    ([path, init]) => path === erasePath && init?.method === "DELETE",
  ).length;

// Audit 4-20 (answers R8 and R17): boards NP-boton, NP-pregunta and NP-borrada.
describe("the note of a health pause that is over", () => {
  useBoardDay();

  it("is erased by administration after the question", async () => {
    const { fetcher, screen } = await openPause("administrator");
    await fireEvent.press(screen.getByRole("button", { name: "Borrar nota" }));

    const sheet = within(await screen.findByTestId("erase-pause-note"));
    expect(sheet.getByText("¿Borrar esta nota?")).toBeOnTheScreen();
    expect(sheet.getByText("Las fechas de la pausa no cambian.")).toBeOnTheScreen();
    expect(erasures(fetcher)).toBe(0);
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, borrar nota" }));

    expect(await screen.findByText("Nota borrada")).toBeOnTheScreen();
    expect(erasures(fetcher)).toBe(1);
    expect(screen.queryByText(noteText)).toBeNull();
    expect(screen.queryByRole("header", { name: "Nota" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Borrar nota" })).toBeNull();
    expect(screen.getByTestId("health-pause-facts")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(screen.queryByText("Nota borrada")).toBeNull();
  });

  it("stays when it could not be erased, and the sheet says so", async () => {
    const { screen } = await openPause("administrator", { status: 500 });
    await fireEvent.press(screen.getByRole("button", { name: "Borrar nota" }));
    const sheet = within(await screen.findByTestId("erase-pause-note"));
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, borrar nota" }));

    expect(await sheet.findByText("No pudimos borrar la nota.")).toBeOnTheScreen();
    expect(sheet.getByRole("button", { name: "Sí, borrar nota" })).toBeEnabled();
    expect(screen.getByText(noteText)).toBeOnTheScreen();
    expect(screen.queryByText("Nota borrada")).toBeNull();
  });

  it("does not come back when her pauses cannot be read again", async () => {
    const { screen } = await openPause("administrator", { readsAfter: false });
    await fireEvent.press(screen.getByRole("button", { name: "Borrar nota" }));
    const sheet = within(await screen.findByTestId("erase-pause-note"));
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, borrar nota" }));
    expect(await screen.findByText("Nota borrada")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Volver a Pausas" }));
    await fireEvent.press(
      await screen.findByRole("button", { name: "Ver la pausa de Andrea Rocha" }),
    );
    expect(await screen.findByTestId("health-pause-facts")).toBeOnTheScreen();
    expect(screen.queryByText(noteText)).toBeNull();
  });

  it("is erased beside the list on a tablet", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const { screen } = await openPause("administrator");
    await fireEvent.press(screen.getByRole("button", { name: "Borrar nota" }));
    const sheet = within(await screen.findByTestId("erase-pause-note"));
    await fireEvent.press(sheet.getByRole("button", { name: "Sí, borrar nota" }));

    expect(await screen.findByText("Nota borrada")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Pausas" })).toBeOnTheScreen();
    expect(screen.queryByText(noteText)).toBeNull();
    jest.restoreAllMocks();
  });

  // The role is the one seen, so administration viewing as coordination has none either.
  it("is only read by coordination", async () => {
    const { screen } = await openPause("coordinator");

    expect(screen.queryByRole("button", { name: "Borrar nota" })).toBeNull();
  });

  it("is changed with the pause while it runs", async () => {
    const { screen } = await openPause("administrator", { state: "active" });

    expect(screen.getByRole("button", { name: "Cambiar pausa" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Borrar nota" })).toBeNull();
  });
});
