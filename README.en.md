# Cerune Language Support

[日本語](README.md)

VS Code language support for Cerune (`.ceru`).

## Features

- `.ceru` language registration
- TextMate syntax highlighting
- `//` line comments, nested `/* ... */` comments and the Toggle Block Comment command
- bracket and quote auto-closing
- indentation after opening braces and after a final `:` on function, branch and loop headers
- basic Cerune snippets
- highlighting for keywords, primitive types, literals, built-ins, declarations, function calls, enum variants, and field access
- contextual highlighting of `defer` as a keyword in `defer release(id);` and a function name in `defer(id);`
- highlighting for enum names and variants in `match` and `binding-else`, and for nested tuple types

## Try the highlighting

| Sample | Look for |
| --- | --- |
| [Basic syntax](examples/syntax-sample.ceru) | Nested comments, arrays and conversions |
| [Count matches](examples/predicates.ceru) | A borrowed slice, a function type and a function that remembers a threshold |
| [Check parcel weights](examples/parcel_checks.ceru) | Type aliases, parenthesized conditions and filtering by weight (development build) |
| [Prepare a shipping manifest](examples/parcel_manifest.ceru) | The `T: Record` constraint and two functions that borrow the same record (development build) |

With Cerune 0.12.0 and 0.13.0, `cerune run examples/predicates.ceru` prints `3` for the positive numbers and `2` for those greater than two. Look for `$capture_0` in the output of `cerune emit-ir examples/predicates.ceru` to see where the function stores its threshold.

In this example, `borrow` marks read-only access to the array in the parameter `borrow values: [i64]`, the call `count(borrow samples, keep)` and the loop clause `in borrow values`. A development build for Cerune 0.14.0 also lets you declare a record such as `type Batch { readings: [i64] }` and accept it as `borrow batch: Batch`.

The extension looks for a name after `borrow` on the same line. It highlights `borrow` as a modifier even with an intervening block comment, as in `count(borrow /* input */ samples, keep)`. It treats `borrow` as a function name in `borrow(id)` and a variable in `… = borrow else { … };`.

## Try it locally

1. Open this folder in VS Code.
2. Press `F5`.
3. In the Extension Development Host, open a file in `examples/`.

No build step or `npm install` is required.

## Use snippets

Type a prefix in a `.ceru` file and select the snippet from the suggestions. Press `Ctrl+Space` to open the list and `Tab` to move to the next field after insertion.

The [example](examples/packet_blocks.ceru) imports the number parser with `import "std:num" as num;`. Its `inspect` function uses the default values of all four snippets.

| Prefix | Role in the example | Tested with Cerune |
| --- | --- | --- |
| `bindelse` | Extract the integer returned by `num::parse_i64(text)` or return through `else` if parsing fails. | 0.12.0 and development build |
| `defer` | Print `end` when the function exits, including on an early return. | Development build |
| `unpair` | Unpack the quotient and remainder from division by four into `full` and `rest`. | Development build |
| `ifval` | Use an `if` expression to select the block count based on the remainder. | Development build |

With the development build, `cerune run examples/packet_blocks.ceru` prints `1`, `end`, `2`, `end`, `end` on successive lines. Four bytes need one block and five bytes need two. The input `"invalid"` produces only `end`.

### Use indentation to choose a fare

Try the [fare example](examples/fares.ceru) with a development build for Cerune 0.14.0. Set VS Code to insert spaces. Pressing Enter after the final `:` in `fn fare(age: i64) -> i64:` indents the next line.

Inside the function, select `ifindent` to return 100 for ages below 12 and 200 for everyone else. Align `else:` with `if`. Run `cerune run examples/fares.ceru` to see the fares for ages 8, 12 and 32 in order, one per line. The amounts are `100`, `200` and `200`.

In `show_fare`, choose `bindindent`. A successful conversion binds `age` and the function prints the fare. For `"?"`, the `return;` under `else:` hands control back to the loop. With the pattern and the value on one line, pressing Enter after `else:` indents the next line.

For Cerune 0.13.0, choose the brace snippets such as `fn`, `if` and `forin`. To see the same example with braces, run `cerune fmt examples/fares.ceru --blocks braces` with the development build.

### Give a type a name and check parcel weights

Try the [parcel example](examples/parcel_checks.ceru) with a development build for Cerune 0.14.0. It selects parcels weighing at most 500 g.

| Prefix | How to use it in the example |
| --- | --- |
| `typealias` | `type Mass = i64;` gives the integer type a name that describes a weight. |
| `predicate` | `type Predicate<T> = fn(T) -> bool;` names the type of a function that tests one value. `Predicate<Mass>` tests a weight. |
| `fnexpr` | `fn fits(grams: Mass) -> bool => grams <= 500;` returns `true` for parcels up to 500 g. Editing the parameter name also updates the expression after `=>`. |
| `ifall` | Import `std:collections::transform` as `t` and define the array `weights` and the test function `keep`. The snippet checks whether all parcels fit with `all`, then whether any fit with `any`. If only some fit, `filter` collects their weights. |

Run `cerune run examples/parcel_checks.ceru` to see `[500, 480, 500]` in input order. Change the limit in `fits` to `700` to see `all fit` or to `400` to see `none fit`. Editing `weights` while filling in `ifall` updates all three uses of the array name.

When a named `fn` or `const fn` contains only `return expression;`, you can write `=> expression;` after the return type. Run `cerune fmt examples/parcel_checks.ceru --function-bodies block` to see `fits` written with `return grams <= 500;`. Use `--function-bodies expression` to see the `=>` form. The `main` function keeps its braces because it runs several statements.

### Group functions that borrow a shipment record

Try the [shipping manifest example](examples/parcel_manifest.ceru) with a development build for Cerune 0.14.0. Select `recordops` to insert `BatchOps<T: Record>` with two fields, `count` for the number of boxes and `grams` for the total weight. Editing `T` updates both occurrences of `fn(borrow T) -> i64`.

`T: Record` requires a named record such as `Batch<i64>` for `T`. The extension highlights `Record` as a constraint here and as a type name in `type Record { value: i64 }`. A function of type `fn(borrow T) -> i64` borrows a record. A function of type `fn(borrow [T]) -> i64` borrows a slice of an array. Both return an integer.

The `manifest` function reads the same list of parcels with `invoke(ops.count, borrow batch)` and `invoke(ops.grams, borrow batch)`. Run `cerune run examples/parcel_manifest.ceru --array-heap-limit 24` to see `(3, 900)` for three boxes weighing 900 g in total. Both calls fit in the 24 bytes used by the array of three weights.

### Put parentheses around conditions

`ifindent` starts with `if age < 12:` and `ifall` starts with `if (t::all(borrow weights, keep)) {`. You can put parentheses around the whole condition with either braces or indentation. Preview the formatted source with these development compiler commands.

```sh
cerune fmt examples/fares.ceru --conditions parenthesized
cerune fmt examples/parcel_checks.ceru --conditions bare
```

Use the parcel program as the application’s `src/main.ceru` and add the settings below to `Cerune.toml`. Run `cerune project check --manifest Cerune.toml --allow-read .` from the project root to check that `fits` uses `=>` and the conditions inserted by `ifall` have parentheses.

```toml
[syntax]
conditions = "parenthesized"
function_bodies = "expression"
```

`conditions` applies to `if` statements, `else if`, `while` and `if` expressions. `parenthesized` encloses the whole condition. `bare` keeps parentheses needed to parse the expression. For `function_bodies`, choose `expression` to use `=>` or `block` to write a `return` statement. Both settings default to `either`, which allows both forms. For a single file, `--conditions preserve --function-bodies preserve` keeps the current spelling.

### Compute the length of an array

The [stereo example](examples/stereo.ceru) counts the samples in two frames with a left and a right channel. Use a [development build with constant functions](https://github.com/Cerune-Lang/Cerune/pull/746).

1. Insert `const` to set `FRAMES` to `2`. Each frame contains a pair of samples.
2. Insert `constfn` to define `samples`. Editing the parameter name updates its use in the calculation. Changing its type also updates the return type.
3. Use `const COUNT: i64 = samples(FRAMES);` to compute the array length.
4. Run `cerune run examples/stereo.ceru` to see `4` and `true`. Use `cerune emit-ir examples/stereo.ceru` to find the call that sets the array length and the runtime call that checks it.

## Before publishing

Update `publisher` in `package.json` to the VS Code Marketplace Publisher ID you want to use.

## Grammar regression tests

For development only, run `npm install --ignore-scripts` and `npm test` to check token scopes using TextMate / Oniguruma. Ambiguous syntax requiring name resolution is highlighted heuristically; this is not LSP semantic analysis.
