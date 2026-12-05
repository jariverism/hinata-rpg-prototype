# 日向三國志 ROGUE — Prototype 0.16.1

[プレイ](https://jariverism.github.io/hinata-rpg-prototype/sangokushi/rogue/)

三期生4人で旗揚げし、日向坂メンバーを登用しながら都市を攻略するブラウザゲーム。
歴史武将は恒久配下にならず装備・強化素材・秘伝に変換する。

- 通常：12か月決戦。最終決戦都市の攻略または全都市制覇でクリア。
- 無期限：12月決戦なし。13か月目から3か月ごとに成長機会。任意終了時に既存スコア式で陽だまりポイントを精算し、全都市制覇済みならクリア数にも加算。
- 保存キー：`hinataSangokushiRogueV1`、周回：`hinataSangokushiRogueMetaV1`。本編と分離。
- v0.16から選択中の報酬と強化候補も保存。旧セーブに既に欠落した報酬は復元不可。

## 開発・テスト
リポジトリルートで `node sangokushi/rogue/tests/stability_v16_test.cjs`。
全テストは GitHub Actions の Sangokushi ROGUE regression を参照。
本編 v24 の読み込み順は index.html に定義。既存パッチを変更する場合は本編とROGUEの双方を検証する。

## 未検証・次の作業
Chromium/WebKitのモバイル相当環境で、開始・報酬の保存/再開・精算・モード変更をCIで検証。iPhone実機、長期プレイ（24/36/60か月）、全戦闘・捕縛・登用経路のブラウザ統合テスト、パッチ統合は残課題。
