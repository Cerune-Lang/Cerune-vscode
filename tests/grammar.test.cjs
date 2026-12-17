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

test('existing sample tokenizes without errors', async () => {
  await tokens(fs.readFileSync(path.join(__dirname, '..', 'examples', 'syntax-sample.ceru'), 'utf8'));
});
