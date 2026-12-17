# Cerune Language Support

[English](README.en.md)

Cerune（`.ceru`）向けの VS Code 言語拡張です。

## 対応機能

- `.ceru` ファイルの言語登録
- TextMate grammar によるシンタックスハイライト
- `//` 行コメント、入れ子にできる `/* ... */` と「ブロック コメントの切り替え」
- 括弧・引用符の自動補完
- `{ ... }` に合わせたインデント
- Cerune 向けの基本 snippets
- キーワード、プリミティブ型、リテラル、組み込み関数、宣言、関数呼び出し、enum variant、フィールドアクセスのハイライト

[サンプル](examples/syntax-sample.ceru)には入れ子のコメントがあります。実行するには [Cerune #198](https://github.com/Cerune-Lang/Cerune/issues/198) に対応した開発版を使ってください。

## ローカルで試す

1. このフォルダを VS Code で開きます。
2. `F5` を押します。
3. 起動した Extension Development Host で `examples/syntax-sample.ceru` を開きます。

ビルドや `npm install` は不要です。

## Grammar の回帰テスト

開発時のみ `npm install --ignore-scripts` と `npm test` を実行します。VS Code と同じ TextMate / Oniguruma エンジンでスコープを検査します。名前解決を必要とする曖昧な構文の分類は近似であり、LSP による意味解析ではありません。

## 公開前に

`package.json` の `publisher` を、使用する VS Code Marketplace の Publisher ID に変更してください。
