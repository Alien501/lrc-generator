/** A song file, and where lyrics for it can go. */
export interface SongFile {
  /** Where it is inside what was picked, e.g. `Album/Song.mp3`. */
  path: string;
  getFile: () => Promise<File>;
  hasLyrics: boolean;
  /** Writes `<song name>.<extension>` beside the song. Missing where the browser cannot. */
  save?: (extension: string, content: string) => Promise<void>;
}

interface PickedFolder extends FileSystemDirectoryHandle {
  values(): AsyncIterableIterator<FileSystemFileHandle | FileSystemDirectoryHandle>;
}

declare global {
  interface Window {
    showDirectoryPicker?: (options?: { mode?: "read" | "readwrite"; id?: string }) => Promise<PickedFolder>;
  }
}

const AUDIO = /\.(mp3|flac|m4a|aac|ogg|oga|opus|wav|wma|aiff?|alac)$/i;
const LYRICS = /\.(lrc|ttml)$/i;
const baseOf = (name: string) => name.replace(/\.[^.]+$/, "");

/** Chrome and Edge, over https or localhost, can write into a folder the user picks. */
export const canSaveToFolder = () => typeof window !== "undefined" && !!window.showDirectoryPicker;

/** Lets the user pick a folder, and lists the songs in it and its subfolders. Null if they cancel. */
export async function pickFolder(): Promise<SongFile[] | null> {
  let folder: PickedFolder;
  try {
    folder = await window.showDirectoryPicker!({ mode: "readwrite", id: "music" });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return null;
    throw e;
  }
  return listSongs(folder);
}

export async function listSongs(folder: PickedFolder, prefix = ""): Promise<SongFile[]> {
  const songs: FileSystemFileHandle[] = [];
  const withLyrics = new Set<string>();
  const inner: SongFile[] = [];

  for await (const entry of folder.values()) {
    if (entry.name.startsWith(".")) continue;
    if (entry.kind === "directory") {
      inner.push(...(await listSongs(entry as PickedFolder, `${prefix}${entry.name}/`)));
    } else if (AUDIO.test(entry.name)) songs.push(entry as FileSystemFileHandle);
    else if (LYRICS.test(entry.name)) withLyrics.add(baseOf(entry.name));
  }

  const here = songs.map((handle): SongFile => ({
    path: prefix + handle.name,
    getFile: () => handle.getFile(),
    hasLyrics: withLyrics.has(baseOf(handle.name)),
    save: async (extension, content) => {
      const target = await folder.getFileHandle(`${baseOf(handle.name)}.${extension}`, { create: true });
      const writer = await target.createWritable();
      await writer.write(content);
      await writer.close();
    },
  }));
  return [...here, ...inner].sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
}

/** Songs from a file input. Lyrics picked along with them count as already there. */
export function songsFromFiles(files: File[]): SongFile[] {
  const pathOf = (file: File) => file.webkitRelativePath || file.name;
  const withLyrics = new Set(files.filter((f) => LYRICS.test(f.name)).map((f) => baseOf(pathOf(f))));
  return files
    .filter((f) => AUDIO.test(f.name))
    .map((file) => ({ path: pathOf(file), getFile: async () => file, hasLyrics: withLyrics.has(baseOf(pathOf(file))) }))
    .sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
}
