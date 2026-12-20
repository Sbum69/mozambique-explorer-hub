import * as Location from "expo-location";
export async function locateDevice(timeoutMs = 15000) {
  try {
    if (!(await Location.requestForegroundPermissionsAsync()).granted)
      return { ok: false } as const;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const { coords } = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(Error()), timeoutMs);
        }),
      ]);
      if (coords.accuracy === null) return { ok: false } as const;
      return {
        ok: true,
        lat: coords.latitude,
        lng: coords.longitude,
        accuracy: coords.accuracy,
      } as const;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return { ok: false } as const;
  }
}
