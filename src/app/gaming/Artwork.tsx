import type { Theme } from "@/lib/game-library";
import type { CSSProperties } from "react";

export const cover = (theme: Theme, photo?: string) => ({
  backgroundImage: 'url("' + (photo || "/games/" + theme + ".webp") + '")',
});

// Steam ids come from the local manifest scan. The theme image stays underneath if the cover is missing.
export function artwork(id: string, theme: Theme, photo?: string, tile = false) {
  const local = "/games/" + theme + ".webp";
  const app = /^steam-([1-9]\d{0,9})$/.exec(id)?.[1];
  if (photo) return { backgroundImage: 'url("' + photo + '")' };
  if (!app) return cover(theme);
  const remote =
    "https://cdn.akamai.steamstatic.com/steam/apps/" +
    app +
    (tile ? "/header.jpg" : "/library_hero.jpg");
  return { backgroundImage: 'url("' + remote + '"), url("' + local + '")' };
}

// Photo blobs are local to this origin. Game IDs and browser-supplied filenames never become paths.
export async function photoStore(
  id: string,
  change?: Blob | null,
): Promise<Blob | undefined> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open("cm-game-photos", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("photos");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => resolve(open.result);
  });
  try {
    return await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(
        "photos",
        change === undefined ? "readonly" : "readwrite",
      );
      const store = tx.objectStore("photos");
      const op =
        change === undefined
          ? store.get(id)
          : change
            ? store.put(change, id)
            : store.delete(id);
      tx.oncomplete = () =>
        resolve(op.result instanceof Blob ? op.result : undefined);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export function Atmosphere({ theme }: { theme: Theme }) {
  return (
    <div className="atmosphere" aria-hidden="true">
      {Array.from({ length: 22 }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: ((i * 37) % 100) + "%",
              top: ((i * 59) % 96) + "%",
              animationDelay: -(i * 0.93) + "s",
              animationDuration: 5 + (i % 8) + "s",
              "--size": 2 + (i % 4) + "px",
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function Mark() {
  return (
    <svg
      width="38"
      height="32"
      viewBox="0 0 42 33"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M0 28 14 4h8L8 28zM12 28 26 4h14l-4 7h-6l-6 10h6l2-3h-4l3-5h11L33 28z" />
    </svg>
  );
}
