import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { imageFile, useImageDimensions } from "../test/image-stubs";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import {
  promotionList,
  promotionRow,
  promotionsPath,
  reformer,
} from "../test/promotion-fixtures";
import { renderAdmin } from "../test/render-admin";
import { signedInHandlers } from "../test/session-handlers";
import {
  uploadedAssetId,
  uploadHandlers,
  uploadsPath,
} from "../test/upload-fixtures";

// 3-A8-01: saving while the image goes up used to keep the old one, or none,
// and say the Promotion was saved.
describe("Saving a Promotion while its image goes up", () => {
  useMockServer();
  useImageDimensions({ "portada.png": [1600, 900] });

  let finish: (state: "ready" | "failed") => void;
  const saves: unknown[] = [];

  beforeEach(() => {
    saves.length = 0;
    const verdict = new Promise<"ready" | "failed">((resolve) => {
      finish = resolve;
    });
    server.use(
      ...signedInHandlers(),
      promotionList([reformer]),
      ...uploadHandlers({ polls: 0 }),
      http.post(apiUrl(promotionsPath), async ({ request }) => {
        saves.push(await request.json());
        return jsonResponse(promotionRow("07", "Sala nueva"), 201);
      }),
    );
    server.use(
      http.get(apiUrl(`${uploadsPath}/${uploadedAssetId}`), async () =>
        jsonResponse({
          id: uploadedAssetId,
          state: await verdict,
          mediaType: null,
        }),
      ),
    );
  });

  const saveWhileUploading = async () => {
    const { user } = renderAdmin("/promociones");
    await user.click(
      await screen.findByRole("button", { name: "Nueva promoción" }),
    );
    const panel = await screen.findByRole("region", {
      name: "Nueva promoción",
    });
    await user.type(within(panel).getByLabelText("Título"), "Sala nueva");
    await user.type(within(panel).getByLabelText("Descripción"), "Estrenamos.");
    await user.upload(
      within(panel).getByLabelText("Archivo de imagen"),
      imageFile("portada.png"),
    );
    await within(panel).findByText("Subiendo la imagen…");
    const save = within(panel).getByRole("button", {
      name: "Guardar borrador",
    });
    await user.click(save);
    await waitFor(() => expect(save).toHaveAttribute("aria-busy", "true"));
    expect(saves).toEqual([]);
    return { panel, save };
  };

  it("waits for the image and saves the new one", async () => {
    await saveWhileUploading();

    finish("ready");
    await waitFor(() =>
      expect(saves).toEqual([
        expect.objectContaining({ imageAssetId: uploadedAssetId }),
      ]),
    );
  });

  it("asks again before a new image takes a published one off the app", async () => {
    server.use(
      http.put(apiUrl(`${promotionsPath}/${reformer.id}`), async (info) => {
        saves.push(await info.request.json());
        return jsonResponse(reformer);
      }),
    );
    const { user } = renderAdmin("/promociones");
    await user.click(
      await screen.findByRole("button", { name: reformer.headline }),
    );
    const panel = await screen.findByRole("region", {
      name: "Editar promoción",
    });
    await user.click(
      within(panel).getByRole("button", { name: "Cambiar imagen" }),
    );
    await user.upload(
      within(panel).getByLabelText("Archivo de imagen"),
      imageFile("portada.png"),
    );
    await within(panel).findByText("Subiendo la imagen…");
    await user.click(
      within(panel).getByRole("button", { name: "Guardar cambios" }),
    );

    finish("ready");
    expect(
      await within(panel).findByText(/la promoción deja de publicarse/),
    ).toBeVisible();
    expect(
      within(panel).getByRole("button", { name: "Publicar" }),
    ).toBeEnabled();
    expect(saves).toEqual([]);
  });

  it("saves nothing when the image is refused, and says why in its field", async () => {
    const { panel, save } = await saveWhileUploading();

    finish("failed");
    await within(panel).findByRole("alert");
    await waitFor(() => expect(save).not.toHaveAttribute("aria-busy", "true"));
    expect(saves).toEqual([]);
  });
});
