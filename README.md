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
| [荷物の重さを調べる](examples/parcel_checks.ceru) | 型の別名、条件を囲む丸括弧、条件に合う重さの抽出（開発版） |
| [配送伝票を作る](examples/parcel_manifest.ceru) | 型制約 `T: Record` と、同じ記録を借りる 2 つの関数（開発版） |

Cerune 0.12.0 と 0.13.0 で `cerune run examples/predicates.ceru` を実行すると、正の数が 3 個、2 より大きい数が 2 個と表示されます。`cerune emit-ir examples/predicates.ceru` の出力で `$capture_0` を探すと、関数が覚えたしきい値の格納先を確認できます。

この作例では、仮引数の `borrow values: [i64]`、呼び出しの `count(borrow samples, keep)`、ループの `in borrow values` で、`borrow` が配列を借りて読み取ることを示します。Cerune 0.14.0 向けの開発版では、`type Batch { readings: [i64] }` のように定義した型の値も `borrow batch: Batch` で受け取れます。

拡張機能は `borrow` に続く名前を同じ行で探します。`count(borrow /* 入力 */ samples, keep)` のように、間にブロックコメントがあっても `borrow` を修飾語として色分けします。`borrow(id)` の `borrow` は関数名、`… = borrow else { … };` の `borrow` は変数名として表示します。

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

次に `show_fare` の中で `bindindent` を選びます。数値を読めたときだけ `age` を使って運賃を表示します。`"?"` のときは `else:` の下の `return;` で、呼び出し元のループに戻ります。パターンと値が同じ行にあるときは、末尾の `else:` で改行すると一段深くなります。

Cerune 0.13.0 では波括弧を使う `fn`、`if`、`forin` などのスニペットを選びます。開発版の `cerune fmt examples/fares.ceru --blocks braces` で、この作例を波括弧で書いた形も確認できます。

### 型に別名を付けて荷物を調べる

[荷物の作例](examples/parcel_checks.ceru)では、500 g 以下の荷物を選びます。Cerune 0.14.0 向けの開発版で試せます。

| 入力 | 作例に入るコードと使い方 |
| --- | --- |
| `typealias` | `type Mass = i64;` で、重さを表す整数に `Mass` という名前を付けます。 |
| `predicate` | `type Predicate<T> = fn(T) -> bool;` で、値を一つ受け取って条件に合うかを返す関数の型に名前を付けます。`Predicate<Mass>` なら重さを調べます。 |
| `fnexpr` | `fn fits(grams: Mass) -> bool => grams <= 500;` で、重さが 500 g 以下なら `true` を返します。引数名を編集すると、`=>` の右側でも名前が変わります。 |
| `ifall` | `std:collections::transform` を `t` として読み込み、`weights` と判定用の関数 `keep` を用意してから使います。`all` で全件、`any` で少なくとも 1 件が条件に合うかを調べ、一部だけが合うときに `filter` で重さを集めます。 |

`cerune run examples/parcel_checks.ceru` では、入力順に `[500, 480, 500]` と表示されます。`fits` の上限を `700` に変えると `all fit`、`400` に変えると `none fit` です。`ifall` の入力中に `weights` を編集すると、3 か所の配列名が一緒に変わります。

`fn` や `const fn` で名前を付けた関数が `return 式;` の一文だけで値を返すときは、`=> 式;` と書けます。`cerune fmt examples/parcel_checks.ceru --function-bodies block` を実行すると、`fits` の中に `return grams <= 500;` を書いた形が表示されます。`--function-bodies expression` を選ぶと `=>` を使う形になります。複数の文を実行する `main` は波括弧のままです。

### 荷物の記録を借りる関数をまとめる

Cerune 0.14.0 向けの開発版で[配送伝票の作例](examples/parcel_manifest.ceru)を試せます。`recordops` を選ぶと、個数を求める `count` と総重量を求める `grams` をまとめた型 `BatchOps<T: Record>` が入ります。`T` を編集すると、両方の `fn(borrow T) -> i64` に同じ名前が入ります。

`T: Record` は、`T` に `Batch<i64>` のような名前付きのレコードを指定するという条件です。拡張機能はこの位置で `Record` を型制約として、`type Record { value: i64 }` では型名として色分けします。`fn(borrow T) -> i64` はレコードを、`fn(borrow [T]) -> i64` は配列の範囲を借りて整数を返す関数の型です。

作例の `manifest` は `invoke(ops.count, borrow batch)` と `invoke(ops.grams, borrow batch)` で同じ荷物一覧を読みます。`cerune run examples/parcel_manifest.ceru --array-heap-limit 24` を実行すると、3 箱で合計 900 g を表す `(3, 900)` が表示されます。元の配列に重さ 3 件を収める 24 バイトで、両方の集計ができます。

### 条件を丸括弧で囲む

`ifindent` は `if age < 12:`、`ifall` は `if (t::all(borrow weights, keep)) {` で始まります。条件全体を囲む丸括弧は、波括弧と字下げのどちらの書き方でも使えます。開発版で次のコマンドを実行すると、整形結果を画面で確認できます。

```sh
cerune fmt examples/fares.ceru --conditions parenthesized
cerune fmt examples/parcel_checks.ceru --conditions bare
```

荷物の作例をアプリの `src/main.ceru` に使い、`Cerune.toml` に次の設定を加えます。プロジェクトのルートで `cerune project check --manifest Cerune.toml --allow-read .` を実行すると、`fits` が `=>` で値を返し、`ifall` が挿入した条件を丸括弧で囲んでいることを確かめられます。

```toml
[syntax]
conditions = "parenthesized"
function_bodies = "expression"
```

`conditions` は `if` 文、`else if`、`while`、`if` 式の条件に適用します。`parenthesized` は条件全体を丸括弧で囲み、`bare` は読み取りに必要な括弧だけを残します。`function_bodies` は `expression` で `=>` を、`block` で `return` 文を使います。どちらも既定の `either` で両方の表記を選べます。単独のファイルで今の表記を保つには `--conditions preserve --function-bodies preserve` を使います。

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
