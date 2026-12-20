// Two banks keep the previous session intact until the last write succeeds.
// Use small Unicode chunks below the Keychain's historical 2 KiB value limit.
export interface Vault {
  getItem: (k: string) => Promise<string | null>;
  setItem: (k: string, v: string) => Promise<void>;
  removeItem: (k: string) => Promise<void>;
}
export function chunked(store: Vault): Vault {
  const marker = /^[ab]:[1-9]\d?$/;
  const meta = async (k: string) => {
    const v = await store.getItem(k);
    if (v === null) return null;
    if (!marker.test(v)) throw Error("invalid session");
    return { bank: v[0], count: Number(v.slice(2)) };
  };
  const clear = async (k: string, bank: string, count: number) => {
    for (let i = 0; i < count; i++) await store.removeItem(k + "." + bank + i);
  };
  return {
    async getItem(k) {
      const m = await meta(k);
      if (!m) return null;
      let result = "";
      for (let i = 0; i < m.count; i++) {
        const part = await store.getItem(k + "." + m.bank + i);
        if (part === null) throw Error("incomplete session");
        result += part;
      }
      return result;
    },
    async setItem(k, v) {
      const old = await meta(k);
      const bank = old?.bank === "a" ? "b" : "a";
      const pieces = v.match(/[\s\S]{1,480}/gu) ?? [""];
      if (pieces.length > 99) throw Error("session too large");
      try {
        for (const [i, p] of pieces.entries()) await store.setItem(k + "." + bank + i, p);
        await store.setItem(k, bank + ":" + pieces.length);
      } catch (e) {
        await clear(k, bank, pieces.length);
        throw e;
      }
      if (old) await clear(k, old.bank, old.count);
    },
    async removeItem(k) {
      const value = await store.getItem(k);
      if (value === null) return;
      await store.removeItem(k);
      if (marker.test(value)) return clear(k, value[0], Number(value.slice(2)));
      // Recovery only. A damaged marker cannot identify the active bank or its size.
      await clear(k, "a", 99);
      await clear(k, "b", 99);
    },
  };
}
