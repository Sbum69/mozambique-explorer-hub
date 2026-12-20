import { upload } from "@/services/media";
import * as Picker from "expo-image-picker";
jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock("expo-image-manipulator", () => ({}));
jest.mock("expo-file-system", () => ({}));
jest.mock("expo-crypto", () => ({}));
jest.mock("expo-sharing", () => ({}));
jest.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
const id = "826b9726-06e1-4f4d-b462-30e2ea381a4c";
test("a denied permission never launches camera or attempts upload", async () => {
  (Picker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
  await expect(upload(id, "route-proofs", true)).rejects.toThrow("denied");
  expect(Picker.launchCameraAsync).not.toHaveBeenCalled();
});
test("library cancellation aborts the upload", async () => {
  (Picker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({ canceled: true });
  await expect(upload(id, "community-photos", false)).resolves.toBeNull();
});
test("reject a remote URI instead of downloading it", async () => {
  (Picker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
    canceled: false,
    assets: [{ uri: "https://unexpected.invalid/pic" }],
  });
  await expect(upload(id, "avatars", false)).rejects.toThrow();
});
