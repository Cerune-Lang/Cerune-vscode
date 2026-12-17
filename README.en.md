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

The [sample](examples/syntax-sample.ceru) contains nested comments. To run it, use a development build with support for [Cerune #198](https://github.com/Cerune-Lang/Cerune/issues/198).

## Try it locally

1. Open this folder in VS Code.
2. Press `F5`.
3. In the Extension Development Host, open `examples/syntax-sample.ceru`.

No build step or `npm install` is required.

## Before publishing

Update `publisher` in `package.json` to the VS Code Marketplace Publisher ID you want to use.

## Grammar regression tests

For development only, run `npm install --ignore-scripts` and `npm test` to check token scopes using TextMate / Oniguruma. Ambiguous syntax requiring name resolution is highlighted heuristically; this is not LSP semantic analysis.
