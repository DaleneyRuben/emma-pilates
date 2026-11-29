import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { AppState } from "react-native";

import { pickImage } from "./image-upload";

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
  readAsStringAsync: jest.fn(),
}));

// Test session, #405 retest on Android: the first pick kept the buttons for
// seconds and jumped to «listo». The picked photo now gets a frame to paint
// before the re-encode starts.
describe("picking an image", () => {
  it("lets the picked photo paint before re-encoding it", async () => {
    const order: string[] = [];
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: "content://picked.jpg", width: 1080, height: 1080 }],
    } as never);
    jest.mocked(ImageManipulator.manipulateAsync).mockImplementation(async () => {
      order.push("encode");
      return { uri: "file:///picked.jpg", width: 1080, height: 1080 };
    });
    jest.mocked(FileSystem.readAsStringAsync).mockResolvedValue("AAAA");
    const frame = jest.spyOn(globalThis, "requestAnimationFrame").mockImplementation((paint) => {
      order.push("frame");
      setTimeout(() => paint(0), 0);
      return 0;
    });

    await pickImage({ onPicked: (uri) => order.push(`picked ${uri}`) });

    expect(order).toEqual(["picked content://picked.jpg", "frame", "encode"]);
    frame.mockRestore();
  });

  // Test session, Android: the system picker closes about 0.6 s after
  // «Done», but its promise resolves seconds later. The screen hears the
  // return at once, so it can say «Preparando foto…» meanwhile.
  it("says the picker returned before its result arrives", async () => {
    const order: string[] = [];
    let listener: ((state: string) => void) | undefined;
    const remove = jest.fn();
    const subscribe = jest.spyOn(AppState, "addEventListener").mockImplementation(((
      _type: string,
      handler: (state: string) => void,
    ) => {
      listener = handler;
      return { remove };
    }) as never);
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockImplementation(async () => {
      listener?.("background");
      listener?.("active");
      order.push("resolved");
      return { canceled: true, assets: null } as never;
    });

    await expect(pickImage({ onReturned: () => order.push("returned") })).resolves.toBeNull();

    expect(order).toEqual(["returned", "resolved"]);
    expect(remove).toHaveBeenCalled();
    subscribe.mockRestore();
  });
});
