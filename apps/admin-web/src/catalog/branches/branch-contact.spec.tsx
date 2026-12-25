import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { branchesPath, centro, page } from "../../test/booking-handlers";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

// RW-ajustes-sucursal-editar-contacto and RW-ajustes-sucursal-dos-numeros
// (follow-up 333, owner 2026-12-17): the Maps link behind «Cómo llegar» and
// the WhatsApp numbers behind «Escríbenos por WhatsApp», in today's look.
const reception = { phone: "+59169041516", label: "Recepción" };
const onDuty = { phone: "+59171234567", label: "Instructora de turno" };

const editBranch = async (
  branch: Record<string, unknown>,
  onSave: (body: unknown) => void,
) => {
  server.use(
    http.get(apiUrl(branchesPath), ({ request }) =>
      new URL(request.url).searchParams.get("pageSize") === "100"
        ? undefined
        : jsonResponse(page([branch])),
    ),
    http.put(apiUrl(`${branchesPath}/${centro.id}`), async ({ request }) => {
      onSave(await request.json());
      return jsonResponse(branch);
    }),
  );
  const rendered = renderAdmin("/ajustes/sucursales");
  await rendered.user.click(
    await screen.findByRole("button", { name: "Centro" }),
  );
  const panel = await screen.findByRole("dialog", { name: "Editar sucursal" });
  return { ...rendered, panel };
};

describe("Sucursales: a Branch's Maps link and WhatsApp numbers", () => {
  useMockServer();
  beforeEach(() => server.use(...signedInHandlers()));

  it("sets the Maps link and numbers in order, each with an optional label", async () => {
    let body: unknown;
    const { user, panel } = await editBranch(
      { ...centro, mapsUrl: null, whatsappNumbers: [] },
      (sent) => (body = sent),
    );

    expect(
      within(panel).getByLabelText("Link de Google Maps"),
    ).toHaveAccessibleDescription(
      expect.stringContaining(
        "Lo abre el botón «Cómo llegar» en la app de clientas.",
      ),
    );
    expect(
      within(panel).getByText(
        "Cada número sale en la app como «Escríbenos por WhatsApp». Con la etiqueta la clienta sabe a quién escribe.",
      ),
    ).toBeInTheDocument();
    await user.type(
      within(panel).getByLabelText("Link de Google Maps"),
      " https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7 ",
    );
    await user.click(
      within(panel).getByRole("button", { name: "Agregar número" }),
    );
    await user.type(within(panel).getByLabelText("Número 1"), "+591 6904 1516");
    expect(
      within(panel).getByLabelText("Etiqueta del número 1"),
    ).toHaveAttribute("placeholder", "Ej.: Recepción");
    await user.type(
      within(panel).getByLabelText("Etiqueta del número 1"),
      "Recepción",
    );
    await user.click(
      within(panel).getByRole("button", { name: "Agregar número" }),
    );
    await user.type(within(panel).getByLabelText("Número 2"), "+591 71234567");
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(body).toEqual({
        name: "Centro",
        address: "Calle Ayacucho 245",
        mapsUrl: "https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7",
        reviewUrl: null,
        whatsappNumbers: [reception, { phone: "+59171234567", label: null }],
      }),
    );
  });

  it("starts from the stored contact, removes a number and clears the link", async () => {
    let body: unknown;
    const { user, panel } = await editBranch(
      {
        ...centro,
        mapsUrl: "https://maps.app.goo.gl/old",
        whatsappNumbers: [reception, onDuty],
      },
      (sent) => (body = sent),
    );

    expect(within(panel).getByLabelText("Link de Google Maps")).toHaveValue(
      "https://maps.app.goo.gl/old",
    );
    expect(within(panel).getByLabelText("Número 1")).toHaveValue(
      "+59169041516",
    );
    expect(within(panel).getByLabelText("Etiqueta del número 2")).toHaveValue(
      "Instructora de turno",
    );
    await user.click(
      within(panel).getByRole("button", { name: "Quitar el número 1" }),
    );
    await user.clear(within(panel).getByLabelText("Link de Google Maps"));
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(body).toEqual({
        name: "Centro",
        address: "Calle Ayacucho 245",
        mapsUrl: null,
        reviewUrl: null,
        whatsappNumbers: [onDuty],
      }),
    );
  });

  it("refuses a link that is not https, a number without its country code and a repeated number", async () => {
    let body: unknown;
    const { user, panel } = await editBranch(
      { ...centro, mapsUrl: null, whatsappNumbers: [reception] },
      (sent) => (body = sent),
    );

    await user.type(
      within(panel).getByLabelText("Link de Google Maps"),
      "maps.app.goo.gl/x",
    );
    await user.click(
      within(panel).getByRole("button", { name: "Agregar número" }),
    );
    await user.type(within(panel).getByLabelText("Número 2"), "+591 6904 1516");
    await user.click(
      within(panel).getByRole("button", { name: "Agregar número" }),
    );
    await user.type(within(panel).getByLabelText("Número 3"), "69041517");
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    expect(
      within(panel).getByLabelText("Link de Google Maps"),
    ).toHaveAccessibleDescription(
      expect.stringContaining("Pega un link que empiece con https://."),
    );
    expect(
      within(panel).getByLabelText("Número 2"),
    ).toHaveAccessibleDescription(
      expect.stringContaining("Este número ya está en la lista."),
    );
    expect(
      within(panel).getByLabelText("Número 3"),
    ).toHaveAccessibleDescription(
      expect.stringContaining(
        "Escribe el número con el código del país, como +591 69041516.",
      ),
    );
    expect(body).toBeUndefined();
  });

  // Idea 16 (owner, 2026-12-23): the link behind «Dejar una reseña en Google».
  it("sets the link for reviews, under the Maps one", async () => {
    let body: unknown;
    const { user, panel } = await editBranch(
      { ...centro, mapsUrl: null, reviewUrl: null, whatsappNumbers: [] },
      (sent) => (body = sent),
    );

    const field = within(panel).getByLabelText("Link para dejar una reseña");
    expect(field).toHaveAccessibleDescription(
      "Opcional. Lo abre el botón del mensaje «Tu primer mes».",
    );
    expect(
      within(panel)
        .getByLabelText("Link de Google Maps")
        .compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await user.type(field, " https://g.page/r/CdEfGh123/review ");
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(body).toMatchObject({
        reviewUrl: "https://g.page/r/CdEfGh123/review",
      }),
    );
  });

  it("starts from the stored link for reviews and clears it", async () => {
    let body: unknown;
    const { user, panel } = await editBranch(
      { ...centro, reviewUrl: "https://g.page/r/old/review" },
      (sent) => (body = sent),
    );

    const field = within(panel).getByLabelText("Link para dejar una reseña");
    expect(field).toHaveValue("https://g.page/r/old/review");
    await user.clear(field);
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(body).toMatchObject({ reviewUrl: null }));
  });

  it.each([
    "http://g.page/r/CdEfGh123/review",
    "https:g.page/r/CdEfGh123/review",
    "https://www.facebook.com/emma/reviews",
    "https://google.com.example.com/review",
    "g.page/r/CdEfGh123/review",
  ])("refuses %s as a link for reviews", async (link) => {
    let body: unknown;
    const { user, panel } = await editBranch(
      { ...centro, reviewUrl: null },
      (sent) => (body = sent),
    );

    const field = within(panel).getByLabelText("Link para dejar una reseña");
    await user.type(field, link);
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    expect(field).toHaveAccessibleDescription(
      expect.stringContaining(
        "Pega un link de Google que empiece con https://.",
      ),
    );
    expect(body).toBeUndefined();
  });

  // Independent review: focus stays in the list after «Quitar», a blank
  // label is no label, and the summary names the row that failed.
  it("keeps the focus after removing a number, drops a blank label and names a failed row", async () => {
    let body: unknown;
    const { user, panel } = await editBranch(
      { ...centro, mapsUrl: null, whatsappNumbers: [reception, onDuty] },
      (sent) => (body = sent),
    );

    await user.click(
      within(panel).getByRole("button", { name: "Quitar el número 1" }),
    );
    expect(within(panel).getByLabelText("Número 1")).toHaveFocus();
    await user.click(
      within(panel).getByRole("button", { name: "Quitar el número 1" }),
    );
    expect(
      within(panel).getByRole("button", { name: "Agregar número" }),
    ).toHaveFocus();

    await user.click(
      within(panel).getByRole("button", { name: "Agregar número" }),
    );
    await user.type(within(panel).getByLabelText("Número 1"), "591");
    await user.type(
      within(panel).getByLabelText("Etiqueta del número 1"),
      "   ",
    );
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    // Written, though not a number: the field says it, nothing is missing.
    await waitFor(() =>
      expect(within(panel).getByLabelText("Número 1")).toBeInvalid(),
    );
    expect(within(panel).queryByRole("alert")).toBeNull();

    await user.clear(within(panel).getByLabelText("Número 1"));
    await user.type(within(panel).getByLabelText("Número 1"), "+59169041516");
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    await waitFor(() =>
      expect(body).toMatchObject({
        whatsappNumbers: [{ phone: "+59169041516", label: null }],
      }),
    );
  });

  it("allows up to five numbers", async () => {
    const five = [1, 2, 3, 4, 5].map((n) => ({
      phone: `+5916904151${n}`,
      label: null,
    }));
    const { panel } = await editBranch(
      { ...centro, mapsUrl: null, whatsappNumbers: five },
      () => undefined,
    );

    expect(within(panel).getByLabelText("Número 5")).toHaveValue(
      "+59169041515",
    );
    expect(
      within(panel).queryByRole("button", { name: "Agregar número" }),
    ).not.toBeInTheDocument();
    expect(within(panel).getByText("Hasta 5 números.")).toBeInTheDocument();
  });
});
