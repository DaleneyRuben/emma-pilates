import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { StaffFetcherContext } from "../staff-fetcher";
import { jsonResponse, routeFetcher } from "../test-support";
import { loggedContact } from "../test-support/usability-fixtures";
import { LogContactSheet } from "./log-contact-sheet";

jest.setTimeout(20_000);

const carla = { clientId: "client-carla", name: "Carla Mendoza", phone: "+591 70077007" };
const note = "Paga el trimestral el lunes en efectivo";

function renderSheet(routes: Parameters<typeof routeFetcher>[0]) {
  const fetcher = routeFetcher(routes);
  const onLogged = jest.fn();
  const onClose = jest.fn();
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const wrap = (children: ReactNode) => (
    <SafeAreaProvider
      initialMetrics={{
        frame: { height: 844, width: 390, x: 0, y: 0 },
        insets: { bottom: 0, left: 0, right: 0, top: 0 },
      }}
    >
      <QueryClientProvider client={client}>
        <StaffFetcherContext.Provider value={fetcher}>{children}</StaffFetcherContext.Provider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
  return { fetcher, onClose, onLogged, wrap };
}

describe("E-K07 Anotar contacto", () => {
  afterEach(async () => {
    await cleanup();
  });

  it("asks what happened before it saves, and counts the note", async () => {
    const { onClose, onLogged, wrap } = renderSheet({});
    const screen = await render(
      wrap(<LogContactSheet onClose={onClose} onLogged={onLogged} target={carla} />),
    );

    expect(screen.getByText("Anotar contacto")).toBeOnTheScreen();
    expect(screen.getByText("Carla Mendoza · 🇧🇴 +591 70077007")).toBeOnTheScreen();
    expect(screen.getByText("¿Qué pasó?")).toBeOnTheScreen();
    for (const outcome of [
      "Respondió",
      "No respondió",
      "Va a renovar",
      "No le interesa",
      "Va a reservar",
    ]) {
      expect(screen.getByRole("radio", { name: outcome })).toBeOnTheScreen();
    }
    // The disabled button says why (OQ, resolved: «Elige qué pasó»).
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
    expect(screen.getByText("Elige qué pasó")).toBeOnTheScreen();
    expect(screen.queryByText(/Ej\./)).toBeNull();
    expect(screen.getByText("0/500")).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText("Nota (opcional)"), note);
    expect(screen.getByText("39/500")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("radio", { name: "Respondió" }));
    expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled();
  });

  it("saves the outcome and the trimmed note", async () => {
    const posted = jest.fn();
    const contact = loggedContact({ outcome: "will_renew", note });
    const { onLogged, wrap } = renderSheet({
      "POST /api/v1/administrator/clients/client-carla/contacts": (init) => {
        posted(JSON.parse(String(init?.body)));
        return jsonResponse(contact, 201);
      },
    });
    const screen = await render(
      wrap(<LogContactSheet onClose={jest.fn()} onLogged={onLogged} target={carla} />),
    );

    await fireEvent.press(screen.getByRole("radio", { name: "Va a renovar" }));
    await fireEvent.changeText(screen.getByLabelText("Nota (opcional)"), `  ${note}  `);
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(onLogged).toHaveBeenCalledWith(carla, contact));
    expect(posted).toHaveBeenCalledWith({ outcome: "will_renew", note });
  });

  // E-K07a.
  it("says so in red and keeps her choice when saving fails", async () => {
    const { onLogged, wrap } = renderSheet({
      "POST /api/v1/administrator/clients/client-carla/contacts": () =>
        jsonResponse({ message: "boom" }, 500),
    });
    const screen = await render(
      wrap(<LogContactSheet onClose={jest.fn()} onLogged={onLogged} target={carla} />),
    );

    await fireEvent.press(screen.getByRole("radio", { name: "No respondió" }));
    await fireEvent.press(screen.getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText("No pudimos anotar el contacto. Inténtalo de nuevo."),
    ).toHaveStyle({ color: "#A04640" });
    expect(screen.getByRole("radio", { name: "No respondió" })).toBeChecked();
    expect(onLogged).not.toHaveBeenCalled();
  });

  it("names only her when she has no usable phone", async () => {
    const { wrap } = renderSheet({});
    const screen = await render(
      wrap(
        <LogContactSheet
          onClose={jest.fn()}
          onLogged={jest.fn()}
          target={{ ...carla, phone: null }}
        />,
      ),
    );
    expect(screen.getByText("Carla Mendoza")).toBeOnTheScreen();
  });

  it("closes on its X", async () => {
    const { onClose, wrap } = renderSheet({});
    const screen = await render(
      wrap(<LogContactSheet onClose={onClose} onLogged={jest.fn()} target={carla} />),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenCalled();
  });
});
