import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable } from "react-native";

import { clearMobileQueryCache, MobileQueryProvider } from "./provider";
import { useConnectionLost } from "../ui/offline-banner";
import { Text } from "../ui/text";

// What a phone's fetch rejects with (`FetchError`, expo/src/winter/fetch): a
// plain Error, never a TypeError, around the native module's own words.
const expoFetchError = (native: string) =>
  new Error(
    `fetch failed: Call to function 'NativeRequest.start' has been rejected.\n→ Caused by: ${native}`,
  );
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

const banner = "Sin conexión. Mostrando lo último guardado.";

function Screen({
  load,
  name = "unreachable-spec",
}: {
  load: () => Promise<string>;
  name?: string;
}) {
  const query = useQuery({ queryFn: load, queryKey: [name] });
  return (
    <Pressable accessibilityRole="button" onPress={() => void query.refetch()}>
      <Text variant="cuerpo">{query.data ?? "Cargando"}</Text>
    </Pressable>
  );
}

// FIX-090 (states review Y7): the device can say it is online while the API
// cannot be reached. Inicio drew its own banner then, and every other screen
// only «No pudimos cargar…». The one banner now shows on every screen.
// Review of #439: Inicio reads the connection itself and its header starts
// queries while it renders; the cache's news must not update Inicio mid-render.
function Home() {
  const connectionLost = useConnectionLost();
  const [headers, setHeaders] = useState(0);
  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setHeaders((count) => count + 1)}>
        <Text variant="cuerpo">{connectionLost ? "Inicio sin conexión" : "Inicio"}</Text>
      </Pressable>
      {Array.from({ length: headers }, (_, index) => (
        <Screen
          key={index}
          load={() => new Promise<string>(() => undefined)}
          name={`header-${index}`}
        />
      ))}
    </>
  );
}

describe("the offline banner when the API cannot be reached", () => {
  afterEach(() => clearMobileQueryCache());

  it("does not update a screen while another one renders a new query", async () => {
    const errors = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const screen = await render(
      <MobileQueryProvider>
        <Screen load={() => Promise.reject(new TypeError("Network request failed"))} />
        <Home />
      </MobileQueryProvider>,
    );
    await waitFor(() => expect(screen.getByText("Inicio sin conexión")).toBeOnTheScreen());

    for (let tap = 0; tap < 3; tap += 1) {
      await fireEvent.press(screen.getByText(/^Inicio/));
    }

    expect(errors.mock.calls.flat().join(" ")).not.toMatch(/Cannot update a component/);
    errors.mockRestore();
  });

  it("shows after a request fails to connect and goes once one gets through", async () => {
    let reachable = false;
    const load = () =>
      reachable
        ? Promise.resolve("Inicio")
        : Promise.reject(new TypeError("Network request failed"));
    const screen = await render(
      <MobileQueryProvider>
        <Screen load={load} />
      </MobileQueryProvider>,
    );

    await waitFor(() => expect(screen.getByText(banner)).toBeOnTheScreen());

    reachable = true;
    await fireEvent.press(screen.getByRole("button", { name: "Cargando" }));

    await waitFor(() => expect(screen.getByText("Inicio")).toBeOnTheScreen());
    expect(screen.queryByText(banner)).toBeNull();
  });

  it("stays away when the API answers with an error of its own", async () => {
    const screen = await render(
      <MobileQueryProvider>
        <Screen load={() => Promise.reject(new Error("problem"))} />
      </MobileQueryProvider>,
    );

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.getByText("Cargando")).toBeOnTheScreen();
    expect(screen.queryByText(banner)).toBeNull();
  });

  it("stays away when a screen fails on a bug, not on the network", async () => {
    const screen = await render(
      <MobileQueryProvider>
        <Screen
          load={() => Promise.reject(new TypeError("Cannot read property 'x' of undefined"))}
        />
      </MobileQueryProvider>,
    );

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.queryByText(banner)).toBeNull();
  });

  it("stays while a screen's request still fails, though another got through", async () => {
    const screen = await render(
      <MobileQueryProvider>
        <Screen load={() => Promise.reject(new TypeError("Network request failed"))} />
        <Screen
          load={() => new Promise((resolve) => setTimeout(() => resolve("Reglas"), 20))}
          name="other-spec"
        />
      </MobileQueryProvider>,
    );

    await waitFor(() => expect(screen.getByText("Reglas")).toBeOnTheScreen());
    expect(screen.getByText(banner)).toBeOnTheScreen();
  });

  it.each([
    ["an iPhone", "Could not connect to the server."],
    ["an iPhone that waits too long", "The request timed out."],
    ["an Android phone", "java.net.ConnectException: Failed to connect to /127.0.0.1:3170"],
    [
      "an Android phone that loses it",
      "java.net.SocketException: Software caused connection abort",
    ],
  ])("shows on %s when the server cannot be reached", async (_phone, native) => {
    const screen = await render(
      <MobileQueryProvider>
        <Screen load={() => Promise.reject(expoFetchError(native))} />
      </MobileQueryProvider>,
    );

    await waitFor(() => expect(screen.getByText(banner)).toBeOnTheScreen());
  });

  it("shows over the saved data when only its refresh cannot connect", async () => {
    let reachable = true;
    const screen = await render(
      <MobileQueryProvider>
        <Screen
          load={() =>
            reachable
              ? Promise.resolve("Tus reservas")
              : Promise.reject(expoFetchError("Could not connect to the server."))
          }
        />
      </MobileQueryProvider>,
    );
    await waitFor(() => expect(screen.getByText("Tus reservas")).toBeOnTheScreen());
    expect(screen.queryByText(banner)).toBeNull();

    reachable = false;
    await fireEvent.press(screen.getByRole("button"));

    await waitFor(() => expect(screen.getByText(banner)).toBeOnTheScreen());
    expect(screen.getByText("Tus reservas")).toBeOnTheScreen();
  });

  it.each([
    ["the app cancels the request", expoFetchError("Fetch request has been canceled")],
    [
      "the request was aborted before it left",
      new Error("fetch failed: The operation was aborted."),
    ],
    [
      "the server answers with a redirect",
      expoFetchError("Redirect is not allowed when redirect mode is 'error'"),
    ],
  ])("stays away when %s", async (_case, error) => {
    const screen = await render(
      <MobileQueryProvider>
        <Screen load={() => Promise.reject(error)} />
      </MobileQueryProvider>,
    );

    await settle();
    expect(screen.queryByText(banner)).toBeNull();
  });

  // The API's client keeps a 502 as an answer; a proxy's HTML page breaks its JSON.
  it.each([
    ["as an answer", () => Promise.resolve("502")],
    ["as a page", () => Promise.resolve("<html>").then((page) => JSON.parse(page) as string)],
  ])("stays away on a 502 that comes %s", async (_shape, load) => {
    const screen = await render(
      <MobileQueryProvider>
        <Screen load={load} />
      </MobileQueryProvider>,
    );

    await settle();
    expect(screen.queryByText(banner)).toBeNull();
  });
});
