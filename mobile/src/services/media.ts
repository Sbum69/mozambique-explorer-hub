import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { File, Paths } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import * as Sharing from "expo-sharing";
import { supabase as db } from "@/integrations/supabase/client";
import { uuid } from "@/utils/guards";
import { check } from "./account";
export async function upload(
  uid: string,
  bucket: "avatars" | "community-photos" | "route-proofs" | "game-proofs",
  camera: boolean,
) {
  uuid.parse(uid);
  if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) throw Error("denied");
  const options: Picker.ImagePickerOptions = {
    mediaTypes: ["images"],
    allowsMultipleSelection: false,
    exif: false,
    quality: 0.85,
  };
  const result = await (camera
    ? Picker.launchCameraAsync(options)
    : Picker.launchImageLibraryAsync(options));
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (
    !asset ||
    !asset.uri.startsWith("file://") ||
    asset.width * asset.height > 40000000 ||
    !asset.width ||
    !asset.height ||
    (asset.fileSize ?? 0) > 25000000
  )
    throw Error();
  const ctx = ImageManipulator.manipulate(asset.uri);
  const edge = bucket === "avatars" ? 600 : 1440;
  if (Math.max(asset.width, asset.height) > edge)
    ctx.resize(asset.width > asset.height ? { width: edge } : { height: edge });
  const pic = await ctx.renderAsync();
  const output = await pic.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  const file = new File(output.uri);
  try {
    if (!file.size || file.size > 2 * 1024 * 1024) throw Error();
    const bytes = await file.arrayBuffer();
    const path = uid + "/" + randomUUID() + ".jpg";
    if ((await db.auth.getUser()).data.user?.id !== uid) throw Error();
    check(
      await db.storage
        .from(bucket)
        .upload(path, bytes, { contentType: "image/jpeg", upsert: false }),
    );
    return path;
  } finally {
    if (file.exists) file.delete();
    if (asset.uri.startsWith(Paths.cache.uri) && asset.uri !== output.uri) {
      const original = new File(asset.uri);
      if (original.exists) original.delete();
    }
  }
}
export async function shareFile(file: File, mimeType: string) {
  try {
    if (!(await Sharing.isAvailableAsync())) throw Error();
    await Sharing.shareAsync(file.uri, { mimeType });
  } finally {
    if (file.exists) file.delete();
  }
}
