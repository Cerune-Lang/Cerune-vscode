# Cerune Language Support

[日本語](README.md)

VS Code language support for Cerune (`.ceru`).

## Features

- `.ceru` language registration
- TextMate syntax highlighting
- `//` line comments, nested `/* ... */` comments and the Toggle Block Comment command
- bracket and quote auto-closing
- brace-based indentation
- basic Cerune snippets
- highlighting for keywords, primitive types, literals, built-ins, declarations, function calls, enum variants, and field access
- contextual highlighting of `defer` as a keyword in `defer release(id);` and a function name in `defer(id);`
- highlighting for enum names and variants in `match` and `binding-else`, and for nested tuple types

## Try the highlighting

| Sample | Look for |
| --- | --- |
| [Basic syntax](examples/syntax-sample.ceru) | Nested comments, arrays and conversions |
| [Count matches](examples/predicates.ceru) | A borrowed slice, a function type and a function that remembers a threshold |

With Cerune 0.12.0, `cerune run examples/predicates.ceru` prints `3` for the positive numbers and `2` for those greater than two. Look for `$capture_0` in the output of `cerune emit-ir examples/predicates.ceru` to see where the function stores its threshold.

## Try it locally

1. Open this folder in VS Code.
2. Press `F5`.
3. In the Extension Development Host, open either file in `examples/`.

No build step or `npm install` is required.

## Before publishing

Update `publisher` in `package.json` to the VS Code Marketplace Publisher ID you want to use.

## Grammar regression tests

For development only, run `npm install --ignore-scripts` and `npm test` to check token scopes using TextMate / Oniguruma. Ambiguous syntax requiring name resolution is highlighted heuristically; this is not LSP semantic analysis.
