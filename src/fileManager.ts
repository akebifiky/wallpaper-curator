import { existsSync, mkdirSync, readdirSync, renameSync, unlinkSync } from 'fs';
import { join } from 'path';

export interface PhotoFile {
  photoId: string;
  filename: string;
  filepath: string;
  downloadedAt: Date;
}

function parsePhotoFilename(filename: string): { photoId: string; downloadedAt: Date } | null {
  // 形式: <photo_id>.<yyyyMMddHHmmss>.<ext>
  // 末尾の拡張子を除き、残りを photo_id と datetime に分割する
  const parts = filename.split('.');
  if (parts.length < 3) return null;

  const ext = parts[parts.length - 1];
  const datetimeStr = parts[parts.length - 2];
  const photoId = parts.slice(0, parts.length - 2).join('.');

  if (!ext || !datetimeStr || !photoId) return null;
  if (!/^\d{14}$/.test(datetimeStr)) return null;

  const year = parseInt(datetimeStr.slice(0, 4));
  const month = parseInt(datetimeStr.slice(4, 6)) - 1;
  const day = parseInt(datetimeStr.slice(6, 8));
  const hour = parseInt(datetimeStr.slice(8, 10));
  const minute = parseInt(datetimeStr.slice(10, 12));
  const second = parseInt(datetimeStr.slice(12, 14));

  const downloadedAt = new Date(year, month, day, hour, minute, second);
  return { photoId, downloadedAt };
}

export function listPhotos(dir: string): PhotoFile[] {
  if (!existsSync(dir)) return [];

  return readdirSync(dir)
    .map((filename): PhotoFile | null => {
      const parsed = parsePhotoFilename(filename);
      if (!parsed) return null;
      return {
        photoId: parsed.photoId,
        filename,
        filepath: join(dir, filename),
        downloadedAt: parsed.downloadedAt,
      };
    })
    .filter((f): f is PhotoFile => f !== null)
    .sort((a, b) => a.downloadedAt.getTime() - b.downloadedAt.getTime());
}

export function buildExistingPhotoIds(dirs: (string | undefined)[]): Set<string> {
  const ids = new Set<string>();
  for (const dir of dirs) {
    if (!dir) continue;
    for (const photo of listPhotos(dir)) {
      ids.add(photo.photoId);
    }
  }
  return ids;
}

export function ensureDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
}

export function manageOutputDir(
  outputDir: string,
  maxCount: number | undefined,
  archiveDir: string | undefined,
): void {
  if (maxCount === undefined) return;

  const photos = listPhotos(outputDir);
  const excess = photos.length - maxCount;
  if (excess <= 0) return;

  for (const photo of photos.slice(0, excess)) {
    if (archiveDir) {
      ensureDir(archiveDir);
      renameSync(photo.filepath, join(archiveDir, photo.filename));
    } else {
      unlinkSync(photo.filepath);
    }
  }
}

export function manageArchiveDir(archiveDir: string, maxCount: number | undefined): void {
  if (maxCount === undefined) return;

  const photos = listPhotos(archiveDir);
  const excess = photos.length - maxCount;
  if (excess <= 0) return;

  for (const photo of photos.slice(0, excess)) {
    unlinkSync(photo.filepath);
  }
}
