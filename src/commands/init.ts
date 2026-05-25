import { Command } from 'commander';

export const initCommand = new Command('init')
  .description('Generate a config file template')
  .option('-o, --output <path>', 'output path', '~/wallpaper-curator.config.yaml')
  .action(async (_options) => {
    // TODO: implement
  });
