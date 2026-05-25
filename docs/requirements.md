# Wallpaper Curator 要求仕様

## 概要

Wallpaper Curator は、デスクトップ壁紙用の画像を Unsplash から定期的に収集する CLI ツールです。
OS のスライドショー機能と組み合わせて使用することを前提としており、ツール自体は壁紙の適用を行いません。

## 動作環境

- Windows
- macOS

## ツールの責務

- 設定に基づいて Unsplash から画像を取得し、指定ディレクトリに保存する
- 壁紙の適用・切り替えは OS のスライドショー機能に委ねる

## 実行方法

CLI ツールとして実装し、OS のスケジューラ（Windows タスクスケジューラ / macOS の launchd や cron）で定期実行する。

## CLI コマンド体系

### `fetch` — 画像取得

設定ファイルに基づいて Unsplash から画像を取得し、指定ディレクトリに保存する。

```
wallpaper-curator fetch [options]
```

| オプション | 短縮形 | デフォルト | 説明 |
|---|---|---|---|
| `--config` | `-c` | `~/wallpaper-curator.config.yaml` | 設定ファイルのパス |
| `--dry-run` | | | ダウンロードせず取得予定内容を表示する |

### `init` — 設定ファイル生成

設定ファイルのひな形を生成する。

```
wallpaper-curator init [options]
```

| オプション | 短縮形 | デフォルト | 説明 |
|---|---|---|---|
| `--output` | `-o` | `~/wallpaper-curator.config.yaml` | 出力先パス |

## 画像ソース

### Unsplash API

画像の取得元として Unsplash API を使用する。利用には Unsplash Developer ポータルでのアプリケーション登録と Access Key の発行が必要。

**レート制限（デモ枠）:** 50リクエスト / 時間

個人利用・定期実行のユースケースではデモ枠で十分。

### API キーの管理

Access Key はアカウントに紐付く秘密情報として扱う。以下の優先順位で参照する。

1. 環境変数 `UNSPLASH_ACCESS_KEY`
2. 設定ファイルの `source.unsplash.api_key`

環境変数が設定されている場合は設定ファイルの値より優先される。

## 設定

設定ファイルで以下の項目を定義する。

### サンプル

```yaml
source:
  unsplash:
    api_key: YOUR_ACCESS_KEY   # 環境変数 UNSPLASH_ACCESS_KEY が優先される
  keywords:
    - landscape
    - abstract
  resolution:
    width: 2560
    height: 1440
  count: 10

output:
  directory: ~/Pictures/Wallpapers
  max_count: 50
  archive:
    directory: ~/Pictures/Wallpapers/Archive
    max_count: 200
```

### `source` — 取得条件

| キー | 必須 | 説明 |
|---|---|---|
| `unsplash.api_key` | － | Unsplash Access Key。環境変数 `UNSPLASH_ACCESS_KEY` が優先される。 |
| `keywords` | ○ | 検索キーワード（複数指定可） |
| `resolution.width` | ○ | 取得する画像の横解像度（px） |
| `resolution.height` | ○ | 取得する画像の縦解像度（px） |
| `count` | ○ | 1回の実行で取得する枚数 |

### `output` — 保存・管理

| キー | 必須 | 説明 |
|---|---|---|
| `directory` | ○ | 画像の保存先ディレクトリ |
| `max_count` | － | `directory` 内の最大保存枚数。省略時は無制限。 |
| `archive.directory` | － | 超過画像の退避先ディレクトリ。省略時は超過分を削除。 |
| `archive.max_count` | － | アーカイブディレクトリの最大保存枚数。省略時は無制限。 |

## 画像管理の挙動

### `output.directory` の上限超過

1. `archive.directory` が指定されている場合 — 古い画像から順に `archive.directory` へ移動する
2. `archive.directory` が指定されていない場合 — 古い画像から順に削除する

「古い」の基準はダウンロード日時とする。

### `archive.directory` の上限超過

`archive.max_count` を超えた場合、ダウンロード日時が古い画像から順に削除する。
アーカイブにはそれ以上の退避先がないため、削除のみ行う。
