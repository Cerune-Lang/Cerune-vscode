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
- `defer release(id);` では `defer` を制御用の語、`defer(id);` では関数名として色分け
- `match` や `binding-else` に現れる列挙型の名前とバリアント、入れ子のタプル型のハイライト

## 色分けを試す

| 作例 | 見どころ |
| --- | --- |
| [基本構文](examples/syntax-sample.ceru) | 入れ子のコメント、配列、型変換 |
| [条件に合う数を数える](examples/predicates.ceru) | 読み取り専用のスライス、関数型、しきい値を覚える関数 |

Cerune 0.12.0 で `cerune run examples/predicates.ceru` を実行すると、正の数が 3 個、2 より大きい数が 2 個と表示されます。`cerune emit-ir examples/predicates.ceru` の出力で `$capture_0` を探すと、関数が覚えたしきい値の格納先を確認できます。

## ローカルで試す

1. このフォルダを VS Code で開きます。
2. `F5` を押します。
3. 起動した Extension Development Host で `examples/` の作例を開きます。

ビルドや `npm install` は不要です。

## Grammar の回帰テスト

開発時のみ `npm install --ignore-scripts` と `npm test` を実行します。VS Code と同じ TextMate / Oniguruma エンジンでスコープを検査します。名前解決を必要とする曖昧な構文の分類は近似であり、LSP による意味解析ではありません。

## 公開前に

`package.json` の `publisher` を、使用する VS Code Marketplace の Publisher ID に変更してください。
