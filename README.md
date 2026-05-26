# Wallpaper Curator

Wallpaper Curator は、デスクトップの壁紙に相当する画像を収集・管理するためのツールです。

## 背景と目的

普段、 Unsplash などのサイトから壁紙をダウンロードしている人が多いですが、壁紙画像は一度ダウンロードすると満足してしまうことが多く、
一方で新鮮な壁紙を定期的に探すのは面倒なこともあります。Wallpaper Curator は、定期的に新しい壁紙を自動で収集し、ユーザーが簡単にアクセスできるようにすることを目的としています。

## 主な機能

- **自動収集**: Unsplash などのサイトから新しい壁紙を収集します。
- **収集設定**: ユーザーは収集する壁紙のカテゴリや解像度を設定できます。

## インストール

**動作環境**: Node.js 18 以上

リポジトリをクローンし、依存パッケージをインストールしてビルドします。

```bash
git clone <リポジトリの URL>
cd wallpaper-curator
npm install
npm run build
```

グローバルインストールすることで、`wallpaper-curator` コマンドが使用可能になります。

```bash
npm install -g .
```

## セットアップ

### 1. Unsplash API キーを取得する

[Unsplash Developers](https://unsplash.com/developers) でアカウントを作成し、アプリケーションを登録して Access Key を発行します。

### 2. 設定ファイルを生成する

以下のコマンドで設定ファイルのひな形を生成します。

```bash
wallpaper-curator init
```

デフォルトでは `~/wallpaper-curator.config.yaml` に生成されます。出力先を変更するには `--output` オプションを指定します。

### 3. 設定ファイルを編集する

生成された設定ファイルを開き、取得条件や保存先を設定します。

```yaml
source:
  unsplash:
    api_key: YOUR_ACCESS_KEY   # 環境変数 UNSPLASH_ACCESS_KEY が優先される
  query: "landscape nature"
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

API キーは設定ファイルへの直接記載のほか、環境変数 `UNSPLASH_ACCESS_KEY` でも設定できます (環境変数が優先されます)。

## 使い方

```bash
# 設定に基づいて画像を取得する
wallpaper-curator fetch

# 実際にダウンロードせず取得予定の内容を確認する
wallpaper-curator fetch --dry-run
```

## 定期実行の設定

OS のスケジューラで `wallpaper-curator fetch` を定期実行することで、壁紙を自動的に更新できます。
収集した画像は、OS のスライドショー機能で壁紙フォルダとして設定することで活用できます。

### Windows (タスクスケジューラ)

PowerShell で以下のコマンドを実行します (「毎日午前9時に実行」の例)。

```powershell
# wallpaper-curator のパスを取得する
$cmd = (Get-Command wallpaper-curator).Source

# タスクを登録する
$action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c `"$cmd`" fetch"
$trigger = New-ScheduledTaskTrigger -Daily -At "9:00AM"
Register-ScheduledTask -Action $action -Trigger $trigger -TaskName "WallpaperCurator"
```

> **注意**: 環境変数 `UNSPLASH_ACCESS_KEY` を使用している場合、タスクスケジューラから起動した際に参照されない場合があります。
> 設定ファイルの `source.unsplash.api_key` に直接記載することを推奨します。

登録したタスクを削除するには以下を実行します。

```powershell
Unregister-ScheduledTask -TaskName "WallpaperCurator" -Confirm:$false
```

### macOS (launchd)

launchd は macOS 標準のジョブスケジューラです。

`~/Library/LaunchAgents/com.wallpaper-curator.plist` を以下の内容で作成します。
`<コマンドのフルパス>` の部分は `which wallpaper-curator` で確認できます。

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.wallpaper-curator</string>
  <key>ProgramArguments</key>
  <array>
    <string><コマンドのフルパス></string>
    <string>fetch</string>
  </array>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>9</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
</dict>
</plist>
```

plist を登録します。

```bash
launchctl load ~/Library/LaunchAgents/com.wallpaper-curator.plist
```

登録を解除するには以下を実行します。

```bash
launchctl unload ~/Library/LaunchAgents/com.wallpaper-curator.plist
```

#### cron を使う場合

`crontab -e` で crontab を開き、以下を追記します。
`<コマンドのフルパス>` の部分は `which wallpaper-curator` で確認できます。

```
# 毎日午前9時に実行
0 9 * * * <コマンドのフルパス> fetch
```
