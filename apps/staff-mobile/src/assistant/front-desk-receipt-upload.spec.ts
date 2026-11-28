import { waitFor } from "@testing-library/react-native";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { chooseTransferReceipt } from "./front-desk-receipt-upload";

jest.mock("expo-crypto", () => ({
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  digest: async () => new Uint8Array(32).buffer,
  randomUUID: () => "idempotency-1",
}));
jest.mock("expo-image-picker", () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));
jest.mock("expo-image-manipulator", () => ({
  SaveFormat: { JPEG: "jpeg" },
  manipulateAsync: jest.fn(),
}));
jest.mock("expo-file-system/legacy", () => ({
  EncodingType: { Base64: "base64" },
  readAsStringAsync: jest.fn(async () => "/9j/4A=="),
}));

// Test session on Android (item 5): the photo took seconds to re-encode and
// the card kept its old state meanwhile, then showed no picture until late.
describe("choosing the front-desk receipt", () => {
  it("shows the picker's own photo the moment it returns, before re-encoding it", async () => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: "content://media/picked.jpg", width: 3000, height: 4000 }],
    } as never);
    let finishEncoding: (() => void) | undefined;
    jest.mocked(ImageManipulator.manipulateAsync).mockImplementation(
      () =>
        new Promise((resolve) => {
          finishEncoding = () =>
            resolve({ uri: "file:///cache/encoded.jpg", width: 1536, height: 2048 });
        }),
    );
    const uploading = jest.fn();
    const fetcher = jest.fn(async () => {
      throw new Error("stop after encoding");
    }) as unknown as typeof globalThis.fetch;

    const chosen = chooseTransferReceipt(fetcher, "library", uploading);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(uploading).toHaveBeenCalledWith({ localUri: "content://media/picked.jpg", progress: 0 });
    // The re-encode starts a frame after the picked photo paints.
    await waitFor(() => expect(finishEncoding).toBeDefined());
    finishEncoding?.();
    await expect(chosen).rejects.toThrow();
    for (const [state] of uploading.mock.calls) {
      expect(state.localUri).toBe("content://media/picked.jpg");
    }
  });
});
