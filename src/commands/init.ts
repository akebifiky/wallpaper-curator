import { Command } from 'commander';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { dump } from 'js-yaml';
import { homedir } from 'os';
import { dirname, resolve } from 'path';

function expandHome(p: string): string {
  if (p === '~' || p.startsWith('~/') || p.startsWith('~\\')) {
    return homedir() + p.slice(1);
  }
  return p;
}

function buildConfig(): object {
  return {
    source: {
      unsplash: {
        api_key: process.env.UNSPLASH_ACCESS_KEY ?? 'YOUR_ACCESS_KEY',
      },
      keywords: ['landscape', 'abstract'],
      resolution: {
        width: 2560,
        height: 1440,
      },
      count: 10,
    },
    output: {
      directory: '~/Pictures/Wallpapers',
      max_count: 50,
      archive: {
        directory: '~/Pictures/Wallpapers/Archive',
        max_count: 200,
      },
    },
  };
}

export const initCommand = new Command('init')
  .description('Generate a config file template')
  .option('-o, --output <path>', 'output path', '~/wallpaper-curator.config.yaml')
  .action(async (options) => {
    const outputPath = resolve(expandHome(options.output));

    if (existsSync(outputPath)) {
      console.error(`Error: Config file already exists: ${outputPath}`);
      process.exit(1);
    }

    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, dump(buildConfig()), 'utf-8');

    console.log(`Config file generated: ${outputPath}`);
  });
