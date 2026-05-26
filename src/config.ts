import { readFileSync } from 'fs';
import { load } from 'js-yaml';
import { homedir } from 'os';
import { resolve } from 'path';

export interface Config {
  source: {
    unsplash: {
      api_key?: string;
    };
    query: string;
    resolution: {
      width: number;
      height: number;
    };
    count: number;
  };
  output: {
    directory: string;
    max_count?: number;
    archive?: {
      directory: string;
      max_count?: number;
    };
  };
}

export function expandHome(p: string): string {
  if (p === '~' || p.startsWith('~/') || p.startsWith('~\\')) {
    return homedir() + p.slice(1);
  }
  return p;
}

function validateConfig(raw: unknown): Config {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('設定ファイルの形式が不正です');
  }

  const obj = raw as Record<string, unknown>;

  if (typeof obj.source !== 'object' || obj.source === null) {
    throw new Error('source が設定されていません');
  }
  const source = obj.source as Record<string, unknown>;

  if (typeof source.query !== 'string' || source.query.trim() === '') {
    throw new Error('source.query が設定されていません');
  }

  if (typeof source.resolution !== 'object' || source.resolution === null) {
    throw new Error('source.resolution が設定されていません');
  }
  const resolution = source.resolution as Record<string, unknown>;

  if (typeof resolution.width !== 'number' || resolution.width <= 0) {
    throw new Error('source.resolution.width は正の数値で設定してください');
  }
  if (typeof resolution.height !== 'number' || resolution.height <= 0) {
    throw new Error('source.resolution.height は正の数値で設定してください');
  }

  if (typeof source.count !== 'number' || !Number.isInteger(source.count) || source.count <= 0) {
    throw new Error('source.count は正の整数で設定してください');
  }
  if (source.count > 30) {
    throw new Error('source.count は 30 以下で設定してください');
  }

  if (typeof obj.output !== 'object' || obj.output === null) {
    throw new Error('output が設定されていません');
  }
  const output = obj.output as Record<string, unknown>;

  if (typeof output.directory !== 'string' || output.directory.trim() === '') {
    throw new Error('output.directory が設定されていません');
  }

  const unsplash = (source.unsplash ?? {}) as Record<string, unknown>;

  const config: Config = {
    source: {
      unsplash: {
        api_key: typeof unsplash.api_key === 'string' ? unsplash.api_key : undefined,
      },
      query: source.query,
      resolution: {
        width: resolution.width,
        height: resolution.height,
      },
      count: source.count,
    },
    output: {
      directory: resolve(expandHome(output.directory)),
      max_count: typeof output.max_count === 'number' ? output.max_count : undefined,
    },
  };

  if (typeof output.archive === 'object' && output.archive !== null) {
    const archive = output.archive as Record<string, unknown>;
    if (typeof archive.directory === 'string' && archive.directory.trim() !== '') {
      config.output.archive = {
        directory: resolve(expandHome(archive.directory)),
        max_count: typeof archive.max_count === 'number' ? archive.max_count : undefined,
      };
    }
  }

  return config;
}

export function loadConfig(configPath: string): Config {
  const fullPath = resolve(expandHome(configPath));

  let raw: unknown;
  try {
    const content = readFileSync(fullPath, 'utf-8');
    raw = load(content);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error(`設定ファイルが見つかりません: ${fullPath}`);
    }
    throw err;
  }

  return validateConfig(raw);
}

export function resolveApiKey(config: Config): string {
  const key = process.env.UNSPLASH_ACCESS_KEY ?? config.source.unsplash.api_key;
  if (!key) {
    throw new Error(
      'Unsplash の API キーが設定されていません。環境変数 UNSPLASH_ACCESS_KEY または設定ファイルの source.unsplash.api_key に設定してください',
    );
  }
  return key;
}
