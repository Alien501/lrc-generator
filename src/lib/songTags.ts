export interface SongTags {
  title?: string;
  artist?: string;
  cover?: Blob;
}

/** Title, artist and cover art from the file's tags. The tag reader is loaded only when a song is opened. */
export async function readSongTags(file: File): Promise<SongTags> {
  try {
    const { parseBlob } = await import("music-metadata");
    const { common } = await parseBlob(file, { skipPostHeaders: true });
    const picture = common.picture?.[0];
    return {
      title: common.title,
      artist: common.artist,
      cover: picture ? new Blob([new Uint8Array(picture.data)], { type: picture.format }) : undefined,
    };
  } catch {
    return {};
  }
}
