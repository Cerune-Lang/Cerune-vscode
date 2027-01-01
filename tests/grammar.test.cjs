const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tm = require('vscode-textmate');
const onig = require('vscode-oniguruma');

const grammarPath = path.join(__dirname, '..', 'syntaxes', 'cerune.tmLanguage.json');
const grammar = (async () => {
  const bytes = fs.readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm'));
  await onig.loadWASM(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  return new tm.Registry({
    onigLib: Promise.resolve({
      createOnigScanner: patterns => new onig.OnigScanner(patterns),
      createOnigString: s => new onig.OnigString(s),
    }),
    loadGrammar: async scope => scope === 'source.cerune'
      ? tm.parseRawGrammar(fs.readFileSync(grammarPath, 'utf8'), grammarPath) : null,
  }).loadGrammar('source.cerune');
})();

async function tokens(source) {
  const g = await grammar;
  assert.ok(g);
  let stack = tm.INITIAL;
  return source.split('\n').map(line => {
    const result = g.tokenizeLine(line, stack);
    stack = result.ruleStack;
    return { line, tokens: result.tokens };
  });
}

function check(lines, line, word, scope, occurrence = 0) {
  const entry = lines[line];
  let pos = -1;
  for (let i = 0; i <= occurrence; i++) pos = entry.line.indexOf(word, pos + 1);
  assert.ok(pos >= 0, word);
  for (let i = pos; i < pos + word.length; i++) {
    const t = entry.tokens.find(t => t.startIndex <= i && i < t.endIndex);
    assert.ok(t?.scopes.includes(scope + '.cerune'), word + ' at ' + line + ':' + i + ' expected ' + scope + ', got ' + JSON.stringify(t?.scopes));
  }
}

test('Nerune-shaped type declarations, parameters, module calls and array accesses', async () => {
  const lines = await tokens([
    'pub type MLPModel {',
    '    layers: [dense::DenseLayer],',
    '}',
    'pub fn forward(model: MLPModel, x: [f64]) -> [f64] {',
    '    layer: dense::DenseLayer = model.layers[i];',
    '    cur: [f64] = dense::dense_forward(model.layers[i], x);',
    '    return cur;',
    '}',
  ].join('\n'));
  check(lines, 1, 'layers', 'variable.other.property');
  check(lines, 1, 'dense', 'entity.name.namespace');
  check(lines, 1, 'DenseLayer', 'entity.name.type');
  check(lines, 3, 'forward', 'entity.name.function');
  check(lines, 3, 'model', 'variable.parameter');
  check(lines, 4, 'DenseLayer', 'entity.name.type');
  check(lines, 4, 'i', 'variable.other.readwrite');
  check(lines, 5, 'dense_forward', 'entity.name.function.call');
});

test('type aliases reuse function, array and nested type arguments without changing record fields', async () => {
  const lines = await tokens([
    'pub type Mass = i64;',
    'type Predicate<T> =',
    '    fn(T) -> bool;',
    'type Readings<T, U> = ([T; 3], units::Pair<T, U>);',
    'type Batch { total: Mass, keep: Predicate<Mass> }',
    'keep: Predicate<units::Mass> = fn fits;',
    'fn check(pair: Pair<Predicate<Mass>, bool>, next: Mass) -> Mass { return next; }',
    'state: = State { all: price < limit, any: value >= 1 };',
    'type Unfinished = Mass',
    'fn retry() -> void { print(0); }',
  ].join('\n'));
  check(lines, 0, 'Mass', 'entity.name.type');
  check(lines, 0, '=', 'keyword.operator');
  check(lines, 0, 'i64', 'support.type.primitive');
  check(lines, 1, 'Predicate', 'meta.type.alias');
  check(lines, 1, 'T', 'entity.name.type.parameter');
  check(lines, 2, 'fn', 'storage.type.function');
  check(lines, 2, 'T', 'entity.name.type');
  check(lines, 2, 'bool', 'meta.type.alias');
  check(lines, 3, '3', 'meta.type.array');
  check(lines, 3, 'units', 'entity.name.namespace');
  check(lines, 3, 'U', 'meta.type.arguments', 1);
  check(lines, 4, 'Batch', 'meta.type.declaration');
  check(lines, 4, 'keep', 'variable.other.property');
  check(lines, 5, 'keep', 'meta.binding');
  check(lines, 5, 'Mass', 'meta.type.arguments');
  check(lines, 5, 'fits', 'variable.function');
  check(lines, 6, 'bool', 'meta.type.arguments');
  check(lines, 6, 'next', 'variable.parameter');
  check(lines, 7, 'all', 'variable.other.property');
  check(lines, 7, '<', 'keyword.operator');
  check(lines, 7, 'any', 'variable.other.property');
  check(lines, 7, '>=', 'keyword.operator');
  check(lines, 9, 'retry', 'entity.name.function');
});

test('expression field labels and indexing are not type annotations', async () => {
  const lines = await tokens('result: Lookup = Lookup::Found { text: message };\nvalues[index] = other[index];\nimport "std:io" as io;\nvalue: io::ReadLine = io::read_line(8);');
  check(lines, 0, 'Lookup', 'entity.name.type');
  check(lines, 0, 'Found', 'constant.other.enum');
  check(lines, 0, 'text', 'variable.other.property');
  check(lines, 0, 'message', 'variable.other.readwrite');
  check(lines, 1, 'index', 'variable.other.readwrite');
  check(lines, 2, 'io', 'entity.name.namespace', 1);
  check(lines, 3, 'ReadLine', 'entity.name.type');
  check(lines, 3, 'read_line', 'entity.name.function.call');
});

test('contextual let, infer, conversion and generic calls', async () => {
  const lines = await tokens('let mut x: infer = 0;\nlet: i64 = 1;\nlet y: = convert<f64>(x);\nconvert(x);\nconvert < limit;\nconvert::<[f64; 2]>(x);\narray_repeat::<dense::DenseLayer>(x, 3);\nflush();\nlet z: [i64; N] = [1, 2];');
  check(lines, 0, 'let', 'storage.modifier');
  check(lines, 0, 'infer', 'storage.type');
  check(lines, 1, 'let', 'variable.other.readwrite');
  check(lines, 2, 'convert', 'support.function.builtin');
  check(lines, 3, 'convert', 'entity.name.function.call');
  check(lines, 4, 'convert', 'variable.other.readwrite');
  check(lines, 5, 'convert', 'entity.name.function.call');
  check(lines, 5, 'f64', 'support.type.primitive');
  check(lines, 6, 'array_repeat', 'support.function.builtin');
  check(lines, 6, 'DenseLayer', 'entity.name.type');
  check(lines, 7, 'flush', 'support.function.builtin');
  check(lines, 8, 'N', 'variable.other.constant');
});

test('tuple declarations distinguish the let prefix from calls to let', async () => {
  const lines = await tokens([
    'let (quotient, (remainder, _)): (i64, (i64, bool)) = divide(a, b);',
    'let mut (left, right): infer = pair();',
    'let(single,): = (1,);',
    'let(single);',
    'let (left, (right, single));',
  ].join('\n'));
  check(lines, 0, 'let', 'storage.modifier');
  check(lines, 0, 'remainder', 'variable.other.readwrite');
  check(lines, 0, 'bool', 'support.type.primitive');
  check(lines, 0, 'divide', 'entity.name.function.call');
  check(lines, 1, 'let', 'storage.modifier');
  check(lines, 1, 'mut', 'storage.modifier');
  check(lines, 2, 'let', 'storage.modifier');
  check(lines, 3, 'let', 'entity.name.function.call');
  check(lines, 4, 'let', 'entity.name.function.call');
});

test('defer prefixes a call while defer itself stays a legal name', async () => {
  const lines = await tokens([
    'defer release(1);',
    'defer jobs::finish(2);',
    'defer cleanup::<i64>(3);',
    'fn defer(code: i64) -> void { print(code); }',
    'defer(4);',
    'defer: i64 = 5;',
    'print("defer release(6);"); // defer release(7);',
  ].join('\n'));
  for (const i of [0, 1, 2]) check(lines, i, 'defer', 'keyword.control');
  check(lines, 0, 'release', 'entity.name.function.call');
  check(lines, 1, 'jobs', 'entity.name.namespace');
  check(lines, 1, 'finish', 'entity.name.function.call');
  check(lines, 2, 'cleanup', 'entity.name.function.call');
  check(lines, 3, 'defer', 'entity.name.function');
  check(lines, 4, 'defer', 'entity.name.function.call');
  check(lines, 5, 'defer', 'variable.other.readwrite');
  check(lines, 6, 'defer', 'string.quoted.double');
  check(lines, 6, 'defer', 'comment.line.double-slash', 1);
});

test('nested tuple fields in a match and binding-else retain the variant and names', async () => {
  const lines = await tokens([
    'match item {',
    '    Choice::Hit { value: (start, (end, _)) } if end > start => { print(end); },',
    '    Choice::Miss {} => {},',
    '}',
    'let opt::Option::<(u8, (i64, bool))>::Some { value: (first, (last, _)) } = item else { return; };',
    'Choice::Hit { value: (left, (right, _)) } = item else { return; };',
    'print(right);',
  ].join('\n'));
  check(lines, 1, 'Hit', 'constant.other.enum');
  check(lines, 1, 'value', 'variable.other.property');
  for (const name of ['start', 'end', '_']) check(lines, 1, name, 'variable.other.readwrite');
  check(lines, 1, 'if', 'keyword.control');
  check(lines, 2, 'Miss', 'constant.other.enum');
  check(lines, 4, 'let', 'storage.modifier');
  check(lines, 4, 'opt', 'entity.name.namespace');
  check(lines, 4, 'Option', 'entity.name.type.enum');
  check(lines, 4, 'bool', 'meta.type.arguments');
  check(lines, 4, 'Some', 'constant.other.enum');
  check(lines, 4, 'last', 'variable.other.readwrite');
  check(lines, 5, 'right', 'variable.other.readwrite');
  check(lines, 5, 'else', 'keyword.control');
  check(lines, 6, 'print', 'support.function.builtin');
});

test('resolve a variant before binding its tuple without coloring nearby calls as enums', async () => {
  const lines = await tokens([
    'opt::Option::<(Label, bool)>::Some { value: pair } = item else { return; };',
    'let (name, _): (Label, bool) = pair;',
    'echo::<bool>(opt::Option::<bool>::Some { value: true });',
    'print(name);',
  ].join('\n'));
  check(lines, 0, 'Some', 'constant.other.enum');
  check(lines, 0, 'pair', 'variable.other.readwrite');
  check(lines, 1, 'name', 'variable.other.readwrite');
  check(lines, 1, 'Label', 'entity.name.type');
  check(lines, 1, 'pair', 'variable.other.readwrite');
  check(lines, 2, 'echo', 'entity.name.function.call');
  check(lines, 2, 'Option', 'entity.name.type.enum');
  check(lines, 3, 'print', 'support.function.builtin');
});

test('tuple types retain the rest of a signature and generic calls', async () => {
  const lines = await tokens([
    'fn select(pair: (u8, (Label, bool)), limit: i64) -> (Label, bool) {',
    '    result: (Label, bool) = echo::<(Label, bool)>(pair._1);',
    '    return result;',
    '}',
  ].join('\n'));
  check(lines, 0, 'Label', 'meta.type.annotation');
  check(lines, 0, 'limit', 'variable.parameter');
  check(lines, 0, 'bool', 'meta.function.return-type', 1);
  check(lines, 1, 'result', 'variable.other.readwrite');
  check(lines, 1, 'Label', 'entity.name.type');
  check(lines, 1, 'echo', 'entity.name.function.call');
  check(lines, 1, 'bool', 'meta.type.arguments', 1);
  check(lines, 1, '_1', 'variable.other.property');
  check(lines, 2, 'return', 'keyword.control');
});

test('multiline signature, nested fixed arrays, enum payloads and string recovery', async () => {
  const lines = await tokens('fn first<T, const N: i64>(\n  values: [[T; N]; 2],\n) -> T {\n  return values[0][0];\n}\nenum Lookup { Found { text: string }, Missing }\nprint("unfinished\nflush();\n// let x: f64 = 1.0;');
  check(lines, 0, 'N', 'variable.parameter');
  check(lines, 1, 'values', 'variable.parameter');
  check(lines, 1, 'T', 'entity.name.type');
  check(lines, 1, 'N', 'variable.other.constant');
  check(lines, 2, 'T', 'entity.name.type');
  check(lines, 5, 'Found', 'constant.other.enum');
  check(lines, 5, 'text', 'variable.other.property');
  check(lines, 5, 'Missing', 'constant.other.enum');
  check(lines, 7, 'flush', 'support.function.builtin');
  check(lines, 8, 'let', 'comment.line.double-slash');
});

test('nested block comments keep their own delimiters and resume code on the same line', async () => {
  const lines = await tokens([
    '/* 港 // opening',
    '  /* inner */ "end" */ print(12 / /* divisor */ 3);',
    'print("/* // */"); // /*',
    'fn read(/* name */ value: /* type */ i64) -> i64 { return value; }',
    '/**/flush();/* open',
    'print(0);',
  ].join('\n'));
  check(lines, 0, 'opening', 'comment.block');
  check(lines, 1, 'inner', 'comment.block');
  check(lines, 1, '"end"', 'comment.block');
  check(lines, 1, 'print', 'support.function.builtin');
  check(lines, 1, '/', 'keyword.operator', 3);
  check(lines, 1, 'divisor', 'comment.block');
  check(lines, 1, '3', 'constant.numeric.integer');
  check(lines, 2, '/* // */', 'string.quoted.double');
  check(lines, 2, '/*', 'comment.line.double-slash', 1);
  check(lines, 3, 'name', 'comment.block');
  check(lines, 3, 'type', 'comment.block');
  check(lines, 3, 'i64', 'support.type.primitive');
  check(lines, 4, 'flush', 'support.function.builtin');
  check(lines, 5, 'print', 'comment.block');
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'language-configuration.json'), 'utf8'));
  assert.deepEqual(config.comments.blockComment, ['/*', '*/']);
});

test('function types retain parameters on both sides of the inner parentheses', async () => {
  const lines = await tokens([
    'fn apply(borrow data: [i64], f: fn(i64, i64) -> bool, last: i64) -> bool {',
    '    return invoke(f, data[0], last);',
    '}',
    'fn nested(f: fn(fn(i64) -> bool, i64) -> bool, tail: bool) -> bool {',
    '    return tail;',
    '}',
    'fn multiline(',
    '    check: fn(i64,',
    '              i64) -> bool,',
    '    next: i64',
    ') -> bool {',
  ].join('\n'));
  check(lines, 0, 'borrow', 'storage.modifier');
  check(lines, 0, 'data', 'variable.parameter');
  check(lines, 0, 'fn', 'storage.type.function', 1);
  check(lines, 0, 'bool', 'meta.type.annotation');
  check(lines, 0, 'last', 'variable.parameter');
  check(lines, 0, 'bool', 'meta.function.return-type', 1);
  check(lines, 1, 'invoke', 'support.function.builtin');
  check(lines, 3, 'tail', 'variable.parameter');
  check(lines, 8, 'bool', 'meta.type.annotation');
  check(lines, 9, 'next', 'variable.parameter');
});

test('record operations keep borrowed parameter types and fields in the manifest', async () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'examples', 'parcel_manifest.ceru'), 'utf8');
  const lines = await tokens(source);
  const line = text => {
    const index = lines.findIndex(entry => entry.line.includes(text));
    assert.notEqual(index, -1, text);
    return index;
  };
  const declaration = line('type BatchOps');
  check(lines, declaration, 'BatchOps', 'entity.name.type');
  check(lines, declaration, 'T', 'entity.name.type.parameter');
  check(lines, declaration, 'Record', 'support.type.constraint');
  for (const field of ['count', 'grams']) {
    const row = line(field + ': fn(');
    check(lines, row, field, 'variable.other.property');
    check(lines, row, 'fn', 'storage.type.function');
    check(lines, row, 'borrow', 'storage.modifier');
    check(lines, row, 'T', 'meta.type.function');
    check(lines, row, 'i64', 'meta.type.declaration');
  }
  const signature = line('fn manifest');
  check(lines, signature, 'Record', 'support.type.constraint');
  check(lines, signature, 'batch', 'variable.parameter');
  check(lines, signature, 'ops', 'variable.parameter');
  check(lines, line('invoke('), 'borrow', 'storage.modifier', 1);
  check(lines, line('ops: ='), 'count', 'variable.function', 1);
  check(lines, line('ops: ='), 'total', 'variable.function');
  check(lines, line('print('), 'shipment', 'variable.other.readwrite');
});

test('constraints only apply after the colon of a type parameter', async () => {
  const lines = await tokens([
    'type Record { value: i64 }',
    'type Wrapper<Record> { row: Record }',
    'enum Event<T: Record> { Found { item: T }, Missing }',
    'fn read<T: /* input */ Record, I: Integer, F: Float, N: Number>(',
    '    borrow row: T, a: I, b: F, c: N) -> Record {',
    '    return Record { value: 1 };',
    '}',
    'row: Record = Record { value: 2 };',
    'print(row.value);',
  ].join('\n'));
  check(lines, 0, 'Record', 'entity.name.type');
  check(lines, 1, 'Record', 'entity.name.type.parameter');
  check(lines, 1, 'Record', 'entity.name.type', 1);
  check(lines, 2, 'Record', 'support.type.constraint');
  check(lines, 2, 'Found', 'constant.other.enum');
  check(lines, 2, 'item', 'variable.other.property');
  check(lines, 3, 'input', 'comment.block');
  for (const constraint of ['Record', 'Integer', 'Float', 'Number']) {
    check(lines, 3, constraint, 'support.type.constraint');
  }
  check(lines, 4, 'Record', 'entity.name.type');
  check(lines, 7, 'Record', 'entity.name.type');
  check(lines, 8, 'value', 'variable.other.property');
});

test('multiline record and enum headers end at the outer opening brace', async () => {
  const lines = await tokens([
    'type Ops<',
    '    T: Record, const N: i64',
    '> { read: fn(borrow T, [i64; N]) -> i64 }',
    'enum Result<',
    '    T: /* input */',
    '    Record>',
    '{ Found { data: T }, Missing }',
    'print(1);',
  ].join('\n'));
  check(lines, 1, 'Record', 'support.type.constraint');
  check(lines, 1, 'N', 'variable.parameter');
  check(lines, 2, '{', 'punctuation.section.block.begin');
  check(lines, 2, 'read', 'variable.other.property');
  check(lines, 2, 'borrow', 'storage.modifier');
  check(lines, 2, 'N', 'variable.other.constant');
  check(lines, 5, 'Record', 'support.type.constraint');
  check(lines, 6, 'Found', 'constant.other.enum');
  check(lines, 6, 'data', 'variable.other.property');
  check(lines, 6, 'Missing', 'constant.other.enum');
  check(lines, 7, 'print', 'support.function.builtin');
});

test('function types can borrow records and slices without reserving the name borrow', async () => {
  const lines = await tokens([
    'type Read<T> = fn(borrow /* outer /* inner */ */ [T]) -> i64;',
    'fn run(f: fn(borrow data::Batch<i64>, borrow [u8], bool) -> i64, last: i64) -> i64 {',
    '    return last;',
    '}',
    'reader: fn(borrow [i64]) -> i64 = fn size;',
    'type Keep = fn(borrow, borrow::Item, borrow<i64>) -> borrow;',
    'print(borrow[0]);',
  ].join('\n'));
  check(lines, 0, 'borrow', 'storage.modifier');
  check(lines, 0, 'inner', 'comment.block');
  check(lines, 0, 'T', 'meta.type.array', 1);
  check(lines, 1, 'borrow', 'storage.modifier');
  check(lines, 1, 'data', 'entity.name.namespace');
  check(lines, 1, 'borrow', 'storage.modifier', 1);
  check(lines, 1, 'u8', 'meta.type.array');
  check(lines, 1, 'last', 'variable.parameter');
  check(lines, 4, 'borrow', 'storage.modifier');
  check(lines, 4, 'size', 'variable.function');
  check(lines, 5, 'borrow', 'entity.name.type');
  check(lines, 5, 'borrow', 'entity.name.namespace', 1);
  check(lines, 5, 'borrow', 'entity.name.type', 2);
  check(lines, 5, 'borrow', 'entity.name.type', 3);
  check(lines, 6, 'borrow', 'variable.other.readwrite');
});

test('function values, typed captures and borrowed slices in the running example', async () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'examples', 'predicates.ceru'), 'utf8');
  const lines = await tokens(source);
  const line = text => {
    const index = lines.findIndex(entry => entry.line.includes(text));
    assert.notEqual(index, -1, text);
    return index;
  };
  const closure = line('return fn [');
  check(lines, closure, 'limit', 'variable.parameter');
  check(lines, closure, 'n:', 'meta.function.parameters');
  check(lines, closure, 'bool', 'meta.function.return-type');
  check(lines, line('in borrow'), 'borrow', 'storage.modifier');
  check(lines, line('mut keep'), 'keep', 'variable.other.readwrite');
  check(lines, line('mut keep'), 'bool', 'meta.binding');
  check(lines, line('mut keep'), 'positive', 'variable.function');
  check(lines, line('print(count'), 'borrow', 'storage.modifier');
  check(lines, line('keep = above'), 'above', 'entity.name.function.call');
});

test('function values keep generic arguments, chained calls and following expressions', async () => {
  const lines = await tokens([
    'fn same<T>(a: T, b: T) -> bool => a == b;',
    'equal: = fn same::<u64>;',
    'print(same::<u64>(1, 2));',
    'print(invoke(fn items::key::<T>, row));',
    'print(fn add::<N>.invoke(3));',
    'ops: = Ops::<K> { key: fn items::utils::key::<',
    '    Row<(u8, [string; sizes::WIDTH])>, 2',
    '>, keep: fn fits };',
    'print(fn positive.invoke(5));',
  ].join('\n'));
  check(lines, 0, 'same', 'entity.name.function');
  check(lines, 0, 'T', 'entity.name.type.parameter');
  check(lines, 1, 'same', 'variable.function');
  check(lines, 1, 'u64', 'support.type.primitive');
  check(lines, 2, 'same', 'entity.name.function.call');
  check(lines, 3, 'items', 'entity.name.namespace');
  check(lines, 3, 'key', 'variable.function');
  check(lines, 3, 'T', 'meta.type.arguments');
  check(lines, 3, 'row', 'variable.other.readwrite');
  check(lines, 4, 'N', 'meta.type.arguments');
  check(lines, 4, 'invoke', 'entity.name.function.call');
  check(lines, 4, '3', 'constant.numeric.integer');
  check(lines, 5, 'items', 'entity.name.namespace');
  check(lines, 5, 'utils', 'entity.name.namespace');
  check(lines, 5, '::', 'punctuation.accessor', 2);
  check(lines, 5, 'key', 'variable.function', 1);
  check(lines, 6, 'u8', 'meta.type.tuple');
  check(lines, 6, 'WIDTH', 'variable.other.constant');
  check(lines, 6, '2', 'constant.numeric.integer');
  check(lines, 7, 'keep', 'variable.other.property');
  check(lines, 7, 'fits', 'variable.function');
  check(lines, 8, 'positive', 'variable.function');
  check(lines, 8, 'invoke', 'entity.name.function.call');
});

test('borrow looks past inline block comments before record and array names', async () => {
  const lines = await tokens([
    'fn sum(borrow/* source */batch: Batch<i64>, borrow /* weight */ weights: [i64]) -> i64 {',
    '    for (n: i64 in borrow /* readings */ batch.readings) { print(n); }',
    '    return weights[0];',
    '}',
    'print(sum(borrow /* first /* nested */ */ report.batch, borrow/**/weights));',
  ].join('\n'));
  for (const i of [0, 4]) {
    check(lines, i, 'borrow', 'storage.modifier');
    check(lines, i, 'borrow', 'storage.modifier', 1);
  }
  check(lines, 0, 'source', 'comment.block');
  check(lines, 0, 'batch', 'variable.parameter');
  check(lines, 0, 'Batch', 'entity.name.type');
  check(lines, 0, 'weights', 'variable.parameter');
  check(lines, 1, 'borrow', 'storage.modifier');
  check(lines, 1, 'readings', 'variable.other.property', 1);
  check(lines, 4, 'nested', 'comment.block');
  check(lines, 4, 'report', 'variable.other.readwrite');
  check(lines, 4, 'batch', 'variable.other.property');
});

test('borrow stays a name in types, fields and the value before else', async () => {
  const lines = await tokens([
    'type borrow { borrow: i64 }',
    'fn read(borrow: borrow) -> i64 { return borrow.borrow; }',
    'for (row: borrow in borrow rows) { print(row.borrow); }',
    'Choice::Found { value: x } = borrow else { return 0; };',
    'print(borrow /* outer /* inner */ value */);',
    'for (row: borrow /* row type */ in borrow input) { print(row.borrow); }',
  ].join('\n'));
  check(lines, 0, 'borrow', 'entity.name.type');
  check(lines, 0, 'borrow', 'variable.other.property', 1);
  check(lines, 1, 'borrow', 'variable.parameter');
  check(lines, 1, 'borrow', 'entity.name.type', 1);
  check(lines, 1, 'borrow', 'variable.other.readwrite', 2);
  check(lines, 1, 'borrow', 'variable.other.property', 3);
  check(lines, 2, 'borrow', 'entity.name.type');
  check(lines, 2, 'borrow', 'storage.modifier', 1);
  check(lines, 3, 'borrow', 'variable.other.readwrite');
  check(lines, 4, 'borrow', 'variable.other.readwrite');
  check(lines, 5, 'borrow', 'storage.modifier', 1);
  assert.equal(lines[5].tokens.filter(t => t.scopes.includes('storage.modifier.cerune')).length, 1);
});

test('indented function and control headers keep types, conditions and statements distinct', async () => {
  const lines = await tokens([
    'pub fn first<T, const N: i64>(',
    '    items: [T; N], key: data::Key',
    ') -> data::Entry: // first match',
    '    for (item: T in borrow items):',
    '        if item.key == key:',
    '            return item;',
    '    return fallback(key);',
    'while ready: // next:',
    '    print("go");',
    'if url == "https://":',
    '    print(url);',
    'else if retries < 2:',
    '    retry();',
    'else:',
    '    stop();',
  ].join('\n'));
  check(lines, 0, 'N', 'variable.parameter');
  check(lines, 1, 'Key', 'entity.name.type');
  check(lines, 2, 'Entry', 'meta.function.return-type');
  check(lines, 2, ':', 'punctuation.accessor');
  check(lines, 2, ':', 'punctuation.section.block.begin', 2);
  check(lines, 2, 'first match', 'comment.line.double-slash');
  check(lines, 3, 'for', 'keyword.control');
  check(lines, 3, 'borrow', 'storage.modifier');
  check(lines, 3, ':', 'punctuation.separator.type');
  check(lines, 3, ':', 'punctuation.section.block.begin', 1);
  check(lines, 4, 'key', 'variable.other.property');
  check(lines, 4, 'key', 'variable.other.readwrite', 1);
  check(lines, 5, 'return', 'keyword.control');
  check(lines, 6, 'fallback', 'entity.name.function.call');
  check(lines, 7, 'next:', 'comment.line.double-slash');
  check(lines, 9, 'https://', 'string.quoted.double');
  check(lines, 9, ':', 'punctuation.section.block.begin', 1);
  for (const i of [4, 7, 11, 13]) check(lines, i, ':', 'punctuation.section.block.begin');
  check(lines, 11, 'if', 'keyword.control');
});

test('parenthesized conditions and borrowed predicate calls keep their ordinary scopes', async () => {
  const lines = await tokens([
    'if (t::all(borrow weights, keep)):',
    'else if (t::any(borrow weights, keep)):',
    '    print(t::filter::<Mass>(borrow weights, keep));',
    'while (remaining > 0):',
    'value: = if (ready) { 1 } else { 2 };',
    'filter: = any && all;',
    'parenthesized: = bare;',
    'print(settings.conditions);',
    'print(orders.filter);',
  ].join('\n'));
  ['all', 'any', 'filter'].forEach((name, i) => {
    check(lines, i, name, 'entity.name.function.call');
    check(lines, i, 'borrow', 'storage.modifier');
    check(lines, 5, name, 'variable.other.readwrite');
  });
  for (const i of [0, 1]) check(lines, i, ':', 'punctuation.section.block.begin', 2);
  check(lines, 2, 'Mass', 'meta.type.arguments');
  check(lines, 3, '>', 'keyword.operator');
  check(lines, 3, ':', 'punctuation.section.block.begin');
  check(lines, 4, 'if', 'keyword.control');
  check(lines, 4, 'ready', 'variable.other.readwrite');
  check(lines, 6, 'parenthesized', 'variable.other.readwrite');
  check(lines, 6, 'bare', 'variable.other.readwrite');
  check(lines, 7, 'conditions', 'variable.other.property');
  check(lines, 8, 'filter', 'variable.other.property');
});

test('indent on block headers and align else while preserving brace rules', () => {
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'language-configuration.json'), 'utf8'));
  const increase = new RegExp(config.indentationRules.increaseIndentPattern);
  const decrease = new RegExp(config.indentationRules.decreaseIndentPattern);
  for (const line of [
    'fn f(x: i64) -> i64 {', 'if ready {', 'pub const fn f(x: i64) -> i64:',
    ') -> data::Entry: // result', '    for (item: i64 in items):', 'while ready:',
    'if (ok) {', 'else if (count > 1):', 'while (remaining > 0):',
    '    num::ParseI64::Value { value: age } = num::parse_i64(text) else:',
    'let E::Some{x:n} = if ok { a } else { b } else: // fallback',
    '    opt::Option::<string>::Some { value: text } = load("https://") else:',
    'if url == "https://":', 'else:', '    else if count > 1: // again',
  ]) assert.match(line, increase);
  for (const line of [
    'let x:', 'fn f(x:', 'name::', 'if module::', 'if ok // later:',
    '// if ready:', 'print("while ready:");', 'result: = value;',
    'let E::Some {x:n} = "else:";', 'E::A {} = value // else:',
    'E::A {} == e else:', 'E::A {} = value else::', 'E::A {} = somelse:',
    '// E::A {} = value else:', 'x: = f() else:', 'E::A {} = x;',
  ]) assert.doesNotMatch(line, increase);
  for (const line of ['}', '    else:', '    else if ready:', 'else if (ok):']) assert.match(line, decrease);
  for (const line of ['elsewhere:', 'else {', 'if ready:']) assert.doesNotMatch(line, decrease);
});

test('generic array creation and standard module calls', async () => {
  const lines = await tokens([
    'items: = array_empty::<data::Entry>();',
    'counts: = array_repeat::<i64>(0, 2);',
    'weights: = t::map(borrow items, weigh);',
    'total: = t::fold(borrow weights, 0, fn add);',
    'print(fmt::decimal_i64_padded(-3, 3));',
    'print(fmt::decimal_u64_padded(7u64, 4));',
    'print(fmt::hex_u64_padded(10u64, 2));',
  ].join('\n'));
  check(lines, 0, 'array_empty', 'support.function.builtin');
  check(lines, 0, 'Entry', 'meta.type.arguments');
  check(lines, 1, 'array_repeat', 'support.function.builtin');
  check(lines, 3, 'add', 'variable.function');
  const calls = ['map', 'fold', 'decimal_i64_padded', 'decimal_u64_padded', 'hex_u64_padded'];
  calls.forEach((name, i) => check(lines, i + 2, name, 'entity.name.function.call'));
});

test('context-sensitive markers, array operations and propagation', async () => {
  const lines = await tokens([
    'borrow: i64 = 1; extern: i64 = borrow;',
    'extern "C" fn hypot(x: f64, y: f64) -> f64;',
    'array_reserve(xs, 3); print(array_try_push(xs, 2));',
    'print(array_capacity(array_append(xs, 3)));',
    'value: = read(borrow xs[1 .. 3])?;',
    'keep: fn(i64) -> bool = fn predicates::even;',
    'fn borrow(extern: i64) -> i64 { return extern; }',
    'print(borrow(1));',
  ].join('\n'));
  check(lines, 0, 'borrow', 'variable.other.readwrite');
  check(lines, 0, 'extern', 'variable.other.readwrite');
  check(lines, 1, 'extern', 'storage.modifier');
  check(lines, 1, 'hypot', 'entity.name.function');
  for (const name of ['array_reserve', 'array_try_push']) check(lines, 2, name, 'support.function.builtin');
  for (const name of ['array_capacity', 'array_append']) check(lines, 3, name, 'support.function.builtin');
  check(lines, 4, 'borrow', 'storage.modifier');
  check(lines, 4, '?', 'keyword.operator');
  check(lines, 5, 'predicates', 'entity.name.namespace');
  check(lines, 5, 'even', 'variable.function');
  check(lines, 6, 'borrow', 'entity.name.function');
  check(lines, 6, 'extern', 'variable.parameter');
  check(lines, 7, 'borrow', 'entity.name.function.call');
});

test('snippet defaults match the running examples', async () => {
  const snippets = Object.values(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'snippets', 'cerune.json'), 'utf8')));
  const example = name => fs.readFileSync(path.join(__dirname, '..', 'examples', name), 'utf8');
  const lines = await tokens([
    'packet_blocks.ceru', 'stereo.ceru', 'fares.ceru', 'parcel_checks.ceru', 'parcel_manifest.ceru',
  ].map(example).join('\n'));
  const code = lines.map(({ line }) => line.trim());
  for (const [prefix, word, scope] of [
    ['typealias', 'Mass', 'entity.name.type'],
    ['predicate', 'T', 'entity.name.type.parameter'],
    ['recordops', 'Record', 'support.type.constraint'],
    ['fnexpr', '=>', 'keyword.operator'],
    ['ifall', 'all', 'entity.name.function.call'],
    ['constfn', 'samples', 'entity.name.function'],
    ['const', 'FRAMES', 'constant.other'],
    ['bindelse', 'Value', 'constant.other.enum'],
    ['bindindent', 'Value', 'constant.other.enum'],
    ['defer', 'defer', 'keyword.control'],
    ['unpair', 'rest', 'variable.other.readwrite'],
    ['ifval', 'if', 'keyword.control'],
    ['ifindent', 'if', 'keyword.control'],
  ]) {
    const matches = snippets.filter(snippet => snippet.prefix === prefix);
    assert.equal(matches.length, 1, prefix);
    const body = matches[0].body.join('\n');
    assert.ok(body.endsWith('$0'), prefix);
    const defaults = new Map();
    const expanded = body.slice(0, -2).replace(/\$\{([1-9]\d*):([^${}]+)\}/g, (_, index, value) => {
      assert.equal(defaults.get(index) ?? value, value, `${prefix} tab stop ${index}`);
      defaults.set(index, value);
      return value;
    }).replace(/\$([1-9]\d*)/g, (_, index) => {
      assert.ok(defaults.has(index), prefix + ' missing tab stop ' + index);
      return defaults.get(index);
    });
    assert.ok(defaults.has('1'), prefix);
    const expected = expanded.split('\n').map(line => line.trim());
    const start = code.indexOf(expected[0]);
    assert.notEqual(start, -1, `${prefix}: ${expanded}`);
    assert.deepEqual(code.slice(start, start + expected.length), expected, prefix);
    if (prefix === 'ifindent' || prefix === 'bindindent') {
      const body = lines.slice(start, start + expected.length).map(({ line }) => line.trimEnd());
      assert.deepEqual(body, expanded.split('\n').map(line => '    ' + line));
    }
    check(lines, start, word, scope);
  }
});

test('expression bodies start after the return type of named and constant functions', async () => {
  const lines = await tokens([
    'pub fn fits(grams: Mass) -> bool => grams <= 500;',
    'const fn samples(frames: i64) -> i64 => frames * 2;',
    'fn wrap<T>(item: T) -> Box<T>=> boxed::<T>(item);',
    'fn same<T>(x: T, y: T) -> bool',
    '    => x == y;',
    'fn count() -> i64 { return samples(3); }',
  ].join('\n'));
  check(lines, 0, 'bool', 'meta.function.return-type');
  check(lines, 0, '=>', 'keyword.operator');
  check(lines, 0, 'grams', 'variable.other.readwrite', 1);
  check(lines, 0, '<=', 'keyword.operator');
  check(lines, 0, '500', 'constant.numeric.integer');
  check(lines, 0, ';', 'punctuation.terminator.statement');
  check(lines, 1, 'samples', 'entity.name.function');
  check(lines, 1, '=>', 'keyword.operator');
  check(lines, 1, 'frames', 'variable.other.readwrite', 1);
  check(lines, 1, '*', 'keyword.operator');
  check(lines, 2, 'Box', 'meta.function.return-type');
  check(lines, 2, '=>', 'keyword.operator');
  check(lines, 2, 'boxed', 'entity.name.function.call');
  check(lines, 2, 'item', 'variable.other.readwrite', 1);
  check(lines, 3, 'bool', 'meta.function.return-type');
  check(lines, 4, '=>', 'keyword.operator');
  check(lines, 4, '==', 'keyword.operator');
  check(lines, 4, 'y', 'variable.other.readwrite');
  check(lines, 5, 'count', 'entity.name.function');
  check(lines, 5, 'samples', 'entity.name.function.call');
});

test('public constant functions keep declarations and calls distinct', async () => {
  const lines = await tokens('pub const fn samples(frames: i64) -> i64 { return frames * 2; }\nconst COUNT: i64 = samples(2);');
  check(lines, 0, 'pub', 'storage.modifier');
  check(lines, 0, 'const', 'storage.modifier');
  check(lines, 0, 'fn', 'storage.type.function');
  check(lines, 0, 'frames', 'variable.parameter');
  check(lines, 0, 'i64', 'meta.function.return-type', 1);
  check(lines, 1, 'samples', 'entity.name.function.call');
});

test('calls after a dot keep adjacent fields and tuple indices', async () => {
  const lines = await tokens('x.add(3);\nx.add;\nitems[0].total.add(3)._1;\nx.add::<i64>(3);');
  check(lines, 0, '.', 'punctuation.accessor');
  check(lines, 0, 'add', 'entity.name.function.call');
  check(lines, 1, 'add', 'variable.other.property');
  check(lines, 2, 'total', 'variable.other.property');
  check(lines, 2, 'add', 'entity.name.function.call');
  check(lines, 2, '_1', 'variable.other.property');
  check(lines, 3, 'add', 'entity.name.function.call');
  check(lines, 3, 'i64', 'meta.type.arguments');
});

test('existing sample tokenizes without errors', async () => {
  await tokens(fs.readFileSync(path.join(__dirname, '..', 'examples', 'syntax-sample.ceru'), 'utf8'));
});
