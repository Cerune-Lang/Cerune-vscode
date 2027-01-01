# Change Log

## Unreleased

- Highlight `Record` and numeric constraints in type parameters and `borrow` in function types. Try `recordops` in the [shipping manifest example](examples/parcel_manifest.ceru) with the Cerune 0.14 development build.
- Highlight function values such as `fn items::key::<T>` and chained calls such as `fn add::<2>.invoke(3)` in the Cerune 0.14 development build.
- Highlight `borrow` across inline block comments in parameters, calls and loops. Keep `borrow` as a variable in bindings that end with `else`.
- Highlight expressions after `=>` in named functions and constant functions. Use `fnexpr` in the [parcel example](examples/parcel_checks.ceru) with the Cerune 0.14 development compiler.
- Indent the next line after a single-line binding ending in `else:`. Use `bindindent` in the [fare example](examples/fares.ceru) with the Cerune 0.14 development compiler.
- Highlight type aliases and nested type arguments. Try `typealias`, `predicate` and `ifall` in the [parcel example](examples/parcel_checks.ceru) with the development compiler.
- Highlight indented blocks and add `ifindent` with a [fare example](examples/fares.ceru). Keep brace snippets available for Cerune 0.13.0.
- Highlight `array_empty::<T>()` and `array_repeat::<T>(value, count)` as built-in calls.
- Highlight calls such as `x.add(3)` and keep `x.add` as a field.
- Add `constfn` and `const` snippets with a [stereo array example](examples/stereo.ceru) for the development compiler.
- Add `bindelse`, `defer`, `unpair` and `ifval` snippets with a [packet sizing example](examples/packet_blocks.ceru) for the Cerune development build.
- Highlight contextual `defer`, generic enum variants and nested tuple types in signatures, bindings and type arguments.
- Keep nested function types inside their parameter lists. Highlight function references, captures, borrowed slices, array operations, extern declarations and error propagation.
- Highlight nested block comments and enable Toggle Block Comment for Cerune files.
- Highlight contextual bindings, qualified types and calls, nested array types, and generic arguments.
- Distinguish conversion syntax from ordinary calls and comparisons; recognize `flush` and `array_repeat`.
- Recover highlighting after unterminated strings and add automated TextMate token tests.

## 0.0.1

- Initial Cerune language registration.
- Initial TextMate grammar for `.ceru`.
- Basic editor configuration and snippets.
