/**
 * Files a person uploaded, removed from Storage when they delete their account (/apagar-conta).
 *
 * Every personal bucket keeps a person's files in a folder named after their user id (the storage
 * policies check `foldername(name)[1] = auth.uid()`), so the files are found by listing that folder.
 *
 * Kept on purpose, because they belong to the business, which stays suspended with its records:
 * - business-proofs: documents that prove the business is real;
 * - content-photos: the business's photos;
 * - reward-images: the business's reward images.
 */

// Literal names keep this server module light; account-deletion.test.ts checks them against the
// constants the upload code uses (settings avatars, COMMUNITY_PHOTOS_BUCKET, ROUTE_PROOFS_BUCKET,
// GAME_PROOFS_BUCKET).
export const COMMUNITY_PHOTOS = "community-photos";
export const PERSONAL_BUCKETS = [
  "avatars",
  COMMUNITY_PHOTOS,
  "route-proofs",
  "game-proofs",
] as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE = 100;
const MAX_DEPTH = 3;

type StorageError = { message: string } | null;
type Entry = { name: string; id: string | null };

/** The part of the Storage client this module uses (the service-role client in production). */
export type StorageLike = {
  from(bucket: string): {
    list(
      prefix: string,
      options: { limit: number; offset: number; sortBy?: { column: string; order: string } },
    ): PromiseLike<{ data: Entry[] | null; error: StorageError }>;
    remove(paths: string[]): PromiseLike<{ data: unknown; error: StorageError }>;
  };
};

/** Every file under `<userId>/` in one bucket, sub-folders included. */
export async function listUserFiles(
  storage: StorageLike,
  bucket: string,
  userId: string,
): Promise<string[]> {
  if (!UUID.test(userId)) throw new Error("INVALID_USER_ID");
  const files: string[] = [];
  const walk = async (prefix: string, depth: number): Promise<void> => {
    for (let offset = 0; ; offset += PAGE) {
      const { data, error } = await storage
        .from(bucket)
        .list(prefix, { limit: PAGE, offset, sortBy: { column: "name", order: "asc" } });
      if (error) throw new Error(`LIST_FAILED:${bucket}`);
      const page = data ?? [];
      for (const entry of page) {
        const path = `${prefix}/${entry.name}`;
        // A folder comes back without an id.
        if (entry.id === null) {
          if (depth < MAX_DEPTH) await walk(path, depth + 1);
        } else {
          files.push(path);
        }
      }
      if (page.length < PAGE) return;
    }
  };
  await walk(userId, 1);
  return files;
}

export type RemovalReport = {
  removed: Record<string, string[]>;
  failed: string[];
};

/**
 * Removes the person's files from every personal bucket. A bucket that fails is reported and does
 * not stop the others, so one Storage error does not leave every file behind.
 */
export async function removeUserFiles(
  storage: StorageLike,
  userId: string,
): Promise<RemovalReport> {
  const report: RemovalReport = { removed: {}, failed: [] };
  for (const bucket of PERSONAL_BUCKETS) {
    try {
      const paths = await listUserFiles(storage, bucket, userId);
      const done: string[] = [];
      for (let i = 0; i < paths.length; i += PAGE) {
        const batch = paths.slice(i, i + PAGE);
        const { error } = await storage.from(bucket).remove(batch);
        if (error) throw new Error(`REMOVE_FAILED:${bucket}`);
        done.push(...batch);
      }
      report.removed[bucket] = done;
    } catch {
      report.failed.push(bucket);
    }
  }
  return report;
}

/**
 * User folders in a bucket whose account is gone (no profile) or deleted (profiles.deleted_at):
 * files left by deletions before deleteMyAccount removed them, or by one where Storage failed.
 */
export async function listUserFolders(storage: StorageLike, bucket: string): Promise<string[]> {
  const folders: string[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await storage
      .from(bucket)
      .list("", { limit: PAGE, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(`LIST_FAILED:${bucket}`);
    const page = data ?? [];
    for (const entry of page)
      if (entry.id === null && UUID.test(entry.name)) folders.push(entry.name);
    if (page.length < PAGE) return folders;
  }
}

export type LeftoverFile = { bucket: string; path: string };

/** Every file of deleted accounts in the personal buckets. `isGone(id)` says if the account is gone. */
export async function listLeftoverFiles(
  storage: StorageLike,
  isGone: (userIds: string[]) => Promise<Set<string>>,
): Promise<LeftoverFile[]> {
  const files: LeftoverFile[] = [];
  for (const bucket of PERSONAL_BUCKETS) {
    const folders = await listUserFolders(storage, bucket);
    const gone = folders.length ? await isGone(folders) : new Set<string>();
    for (const userId of folders.filter((f) => gone.has(f))) {
      for (const path of await listUserFiles(storage, bucket, userId)) files.push({ bucket, path });
    }
  }
  return files;
}
