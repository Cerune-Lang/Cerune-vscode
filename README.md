# Cerune Language Support

[English](README.en.md)

Cerune（`.ceru`）向けの VS Code 言語拡張です。

## 対応機能

- `.ceru` ファイルの言語登録
- TextMate grammar によるシンタックスハイライト
- `//` 行コメント、入れ子にできる `/* ... */` と「ブロック コメントの切り替え」
- 括弧・引用符の自動補完
- `{ ... }` や、関数・条件分岐・ループの行末の `:` に合わせたインデント
- Cerune 向けのスニペット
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

## スニペットを使う

`.ceru` ファイルで `bindelse` などを入力し、`Ctrl+Space` で補完候補を開いてスニペットを選びます。`Tab` で次の編集箇所に進みます。

[作例](examples/packet_blocks.ceru) は `import "std:num" as num;` で数値変換のモジュールを読み込みます。`inspect` 関数では次の 4 つのスニペットを初期値のまま使っています。

| 入力 | 作例での役割 | 実行を確認した Cerune |
| --- | --- | --- |
| `bindelse` | `num::parse_i64(text)` の結果から整数を取り出し、読み取れないときは `else` で関数を抜ける | 0.12.0・開発版 |
| `defer` | 途中で戻る場合も含め、関数を抜けるときに `end` を表示する | 開発版 |
| `unpair` | タプルを分解し、4 で割った商を `full`、余りを `rest` に入れる | 開発版 |
| `ifval` | `if` 式で余りに応じて必要なブロック数を選ぶ | 開発版 |

開発版で `cerune run examples/packet_blocks.ceru` を実行すると、`1`、`end`、`2`、`end`、`end` の順に 1 行ずつ表示されます。4 バイトには 1 ブロック、5 バイトには 2 ブロックが必要です。`"invalid"` では `end` だけが表示されます。

### 字下げで運賃の条件を書く

Cerune 0.14.0 向けの開発版で [運賃の作例](examples/fares.ceru) を試せます。`fn fare(age: i64) -> i64:` の末尾の `:` で改行すると、次の行が一段深くなります。VS Code のインデントにはスペースを選びます。

関数の中で `ifindent` を選ぶと、12 歳未満なら 100、それ以外なら 200 を返す条件が入ります。`else:` は `if` と同じ位置にそろえます。`cerune run examples/fares.ceru` は 8 歳、12 歳、32 歳の運賃を順に `100`、`200`、`200` と表示します。

Cerune 0.13.0 では波括弧を使う `fn`、`if`、`forin` などのスニペットを選びます。開発版の `cerune fmt examples/fares.ceru --blocks braces` で、この作例を波括弧で書いた形も確認できます。

### 計算した値を配列の長さに使う

[ステレオの作例](examples/stereo.ceru) は左右の音を 1 組として、2 組で何個の値が必要かを求めます。[定数関数に対応する開発版](https://github.com/Cerune-Lang/Cerune/pull/746) で試せます。

1. `const` で左右の音を何組使うかを `FRAMES` に指定します。初期値は `2` です。
2. `constfn` で `samples` を作ります。引数名は計算式にも、引数の型は戻り値にも反映されます。
3. `const COUNT: i64 = samples(FRAMES);` で配列に必要な要素数を求めます。
4. `cerune run examples/stereo.ceru` は `4` と `true` を表示します。`cerune emit-ir examples/stereo.ceru` では、配列の長さを決めた呼出しと、実行時に長さを確かめる呼出しを追えます。

## Grammar の回帰テスト

開発時のみ `npm install --ignore-scripts` と `npm test` を実行します。VS Code と同じ TextMate / Oniguruma エンジンでスコープを検査します。名前解決を必要とする曖昧な構文の分類は近似であり、LSP による意味解析ではありません。

## 公開前に

`package.json` の `publisher` を、使用する VS Code Marketplace の Publisher ID に変更してください。
