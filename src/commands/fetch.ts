import { join } from 'node:path';
import { Command } from 'commander';
import { type Config, expandHome, loadConfig, resolveApiKey } from '../config.js';
import {
  buildExistingPhotoIds,
  ensureDir,
  listPhotos,
  manageArchiveDir,
  manageOutputDir,
} from '../fileManager.js';
import {
  buildFilename,
  createUnsplashClient,
  downloadPhoto,
  fetchRandomPhotos,
  type PhotoInfo,
} from '../unsplash.js';

export const fetchCommand = new Command('fetch')
  .description('Fetch images from Unsplash and save to the output directory')
  .option('-c, --config <path>', 'path to config file', '~/wallpaper-curator.config.yaml')
  .option('--dry-run', 'preview without downloading')
  .action(async (options: { config: string; dryRun?: boolean }) => {
    const configPath = options.config;

    let config: Config;
    try {
      config = loadConfig(configPath);
    } catch (err) {
      console.error(`Error: ${(err as Error).message}`);
      process.exit(1);
    }

    const outputDir = config.output.directory;
    const archiveDir = config.output.archive?.directory;

    if (options.dryRun) {
      const outputPhotos = listPhotos(outputDir);
      const archivePhotos = archiveDir ? listPhotos(archiveDir) : [];

      const resolvedConfigPath = expandHome(configPath);
      console.log('=== Dry Run ===');
      console.log('');
      console.log(`設定ファイル: ${resolvedConfigPath}`);
      console.log('');
      console.log('[取得設定]');
      console.log(`  クエリ    : ${config.source.query}`);
      console.log(`  解像度    : ${config.source.resolution.width}x${config.source.resolution.height}`);
      console.log(`  取得枚数  : ${config.source.count}`);
      console.log('');
      console.log('[保存先]');
      console.log(`  ディレクトリ: ${outputDir}`);
      console.log(`  現在の枚数  : ${outputPhotos.length}`);
      console.log(`  上限        : ${config.output.max_count ?? '無制限'}`);
      if (archiveDir) {
        console.log('');
        console.log('[アーカイブ]');
        console.log(`  ディレクトリ: ${archiveDir}`);
        console.log(`  現在の枚数  : ${archivePhotos.length}`);
        console.log(`  上限        : ${config.output.archive?.max_count ?? '無制限'}`);
      }
      console.log('');
      console.log(`ダウンロード予定枚数: ${config.source.count}`);
      return;
    }

    let apiKey: string;
    try {
      apiKey = resolveApiKey(config);
    } catch (err) {
      console.error(`Error: ${(err as Error).message}`);
      process.exit(1);
    }

    const existingIds = buildExistingPhotoIds([outputDir, archiveDir]);
    const client = createUnsplashClient(apiKey);

    let photos: PhotoInfo[];
    try {
      photos = await fetchRandomPhotos(client, {
        query: config.source.query,
        count: config.source.count,
        width: config.source.resolution.width,
        height: config.source.resolution.height,
      });
    } catch (err) {
      console.error(`Error: ${(err as Error).message}`);
      process.exit(1);
    }

    ensureDir(outputDir);

    let downloaded = 0;
    let skipped = 0;

    for (const photo of photos) {
      if (existingIds.has(photo.id)) {
        console.log(`スキップ (重複): ${photo.id}`);
        skipped++;
        continue;
      }

      const downloadedAt = new Date();
      const filename = buildFilename(photo.id, downloadedAt);
      const destPath = join(outputDir, filename);

      try {
        await downloadPhoto(photo.downloadUrl, destPath);
        console.log(`ダウンロード完了: ${filename}`);
        downloaded++;
      } catch (err) {
        console.error(`ダウンロード失敗 (${photo.id}): ${(err as Error).message}`);
      }
    }

    console.log(`\n完了: ${downloaded} 枚ダウンロード, ${skipped} 枚スキップ`);

    manageOutputDir(outputDir, config.output.max_count, archiveDir);
    if (archiveDir) {
      manageArchiveDir(archiveDir, config.output.archive?.max_count);
    }
  });
