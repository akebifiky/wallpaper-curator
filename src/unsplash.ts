import { writeFileSync } from 'fs';
import { createApi } from 'unsplash-js';

type UnsplashApi = ReturnType<typeof createApi>;

export interface PhotoInfo {
  id: string;
  downloadUrl: string;
}

export function createUnsplashClient(accessKey: string): UnsplashApi {
  return createApi({ accessKey });
}

export async function fetchRandomPhotos(
  client: UnsplashApi,
  params: {
    query: string;
    count: number;
    width: number;
    height: number;
  },
): Promise<PhotoInfo[]> {
  const result = await client.photos.getRandom({
    query: params.query,
    count: params.count,
  });

  if (result.type === 'error') {
    throw new Error(`Unsplash API エラー: ${result.errors.join(', ')}`);
  }

  const photos = Array.isArray(result.response) ? result.response : [result.response];

  return photos.map((photo) => ({
    id: photo.id,
    // urls.raw は imgix ベース URL。w/h/fit/fm を付与して指定解像度の JPEG を取得する
    downloadUrl: `${photo.urls.raw}&w=${params.width}&h=${params.height}&fit=crop&fm=jpg&q=85`,
  }));
}

export async function downloadPhoto(url: string, destPath: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  writeFileSync(destPath, buffer);
}

export function buildFilename(photoId: string, downloadedAt: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const datetime =
    String(downloadedAt.getFullYear()) +
    pad(downloadedAt.getMonth() + 1) +
    pad(downloadedAt.getDate()) +
    pad(downloadedAt.getHours()) +
    pad(downloadedAt.getMinutes()) +
    pad(downloadedAt.getSeconds());
  return `${photoId}.${datetime}.jpg`;
}
