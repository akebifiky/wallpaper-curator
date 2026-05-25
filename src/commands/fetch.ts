import { Command } from 'commander';

export const fetchCommand = new Command('fetch')
  .description('Fetch images from Unsplash and save to the output directory')
  .option('-c, --config <path>', 'path to config file', '~/wallpaper-curator.config.yaml')
  .option('--dry-run', 'preview without downloading')
  .action(async (_options) => {
    // TODO: implement
  });
