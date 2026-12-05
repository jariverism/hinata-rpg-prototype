# 日向坂ゲーム・プロトタイプ

複数の独立したブラウザゲームを収録しています。

| ゲーム | 起動ページ | 開発資料 |
|---|---|---|
| アイドル人生スロット | [プレイ](https://jariverism.github.io/hinata-rpg-prototype/idol-slot/) | [仕様・テスト](idol-slot/README.md) |
| 日向坂サクセス LOOP | [ルート](https://jariverism.github.io/hinata-rpg-prototype/) | ルートのHTML/JS |
| 日向三國志 ROGUE | [ROGUE](https://jariverism.github.io/hinata-rpg-prototype/sangokushi/rogue/) | [仕様・テスト](sangokushi/rogue/README.md) |
| 日向三國志 本編 | [本編](https://jariverism.github.io/hinata-rpg-prototype/sangokushi/v24/) | [資産管理](sangokushi/PROJECT.md) |
| 日向戦記 | [日向戦記](https://jariverism.github.io/hinata-rpg-prototype/hinata-senki/) | [README](hinata-senki/README.md) |
| 日向坂クエスト0 | [クエスト0](https://jariverism.github.io/hinata-rpg-prototype/hinata-quest-zero/) | [README](hinata-quest-zero/README.md) |

ゲームごとに保存データを管理します。三國志本編とROGUEは実装を共有するため、両方の回帰テストを確認してください。

## 開発
静的HTTPサーバーから各 index.html を開いて検証します。三國志とROGUEのテストは .github/workflows 内の回帰ワークフローを参照。
日向坂クエスト0の npm テストは同ディレクトリで実行します。
