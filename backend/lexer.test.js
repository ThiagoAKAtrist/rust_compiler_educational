const assert = require('node:assert/strict');
const test = require('node:test');
const { scan } = require('./lexer');

function lexemes(source) {
  return scan(source).tokens.map(({ tipo, lexema }) => ({ tipo, lexema }));
}

test('recognizes all reserved words and boolean literals', () => {
  const result = scan('fn let mut if else while loop return true false');

  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.tokens.map(({ tipo, lexema }) => ({ tipo, lexema })), [
    { tipo: 'PALAVRA_RESERVADA', lexema: 'fn' },
    { tipo: 'PALAVRA_RESERVADA', lexema: 'let' },
    { tipo: 'PALAVRA_RESERVADA', lexema: 'mut' },
    { tipo: 'PALAVRA_RESERVADA', lexema: 'if' },
    { tipo: 'PALAVRA_RESERVADA', lexema: 'else' },
    { tipo: 'PALAVRA_RESERVADA', lexema: 'while' },
    { tipo: 'PALAVRA_RESERVADA', lexema: 'loop' },
    { tipo: 'PALAVRA_RESERVADA', lexema: 'return' },
    { tipo: 'LITERAL_BOOLEANO', lexema: 'true' },
    { tipo: 'LITERAL_BOOLEANO', lexema: 'false' }
  ]);
});

test('recognizes valid identifiers and separates digits from identifiers', () => {
  const result = scan('_x valor2 nome_valido 2nome naïve');

  assert.deepEqual(lexemes('_x valor2 nome_valido'), [
    { tipo: 'IDENTIFICADOR', lexema: '_x' },
    { tipo: 'IDENTIFICADOR', lexema: 'valor2' },
    { tipo: 'IDENTIFICADOR', lexema: 'nome_valido' }
  ]);
  assert.deepEqual(result.tokens.map(({ lexema }) => lexema), [
    '_x', 'valor2', 'nome_valido', '2', 'nome', 'na', 've'
  ]);
  assert.deepEqual(result.errors.map(({ lexema }) => lexema), ['ï']);
});

test('recognizes integer and real literals and rejects malformed numbers', () => {
  const result = scan('0 10 3.14 0.5 5. 1.2.3 .5');

  assert.deepEqual(result.tokens.map(({ tipo, lexema }) => ({ tipo, lexema })), [
    { tipo: 'LITERAL_INTEIRO', lexema: '0' },
    { tipo: 'LITERAL_INTEIRO', lexema: '10' },
    { tipo: 'LITERAL_REAL', lexema: '3.14' },
    { tipo: 'LITERAL_REAL', lexema: '0.5' }
  ]);
  assert.equal(result.errors.length, 3);
  assert.match(result.errors[0].mensagem, /malformado/i);
});

test('recognizes strings, characters, and supported escapes', () => {
  const result = scan(String.raw`"text" 'x' "\n" '\\' '\''`);

  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.tokens.map(({ tipo, lexema }) => ({ tipo, lexema })), [
    { tipo: 'LITERAL_STRING', lexema: '"text"' },
    { tipo: 'LITERAL_CHAR', lexema: "'x'" },
    { tipo: 'LITERAL_STRING', lexema: '"\\n"' },
    { tipo: 'LITERAL_CHAR', lexema: "'\\\\'" },
    { tipo: 'LITERAL_CHAR', lexema: "'\\''" }
  ]);
});

test('recognizes single and compound operators with longest-match behavior', () => {
  assert.deepEqual(lexemes('+-*/%= == != < <= > >= && || !'), [
    { tipo: 'OPERADOR', lexema: '+' },
    { tipo: 'OPERADOR', lexema: '-' },
    { tipo: 'OPERADOR', lexema: '*' },
    { tipo: 'OPERADOR', lexema: '/' },
    { tipo: 'OPERADOR', lexema: '%' },
    { tipo: 'OPERADOR', lexema: '=' },
    { tipo: 'OPERADOR', lexema: '==' },
    { tipo: 'OPERADOR', lexema: '!=' },
    { tipo: 'OPERADOR', lexema: '<' },
    { tipo: 'OPERADOR', lexema: '<=' },
    { tipo: 'OPERADOR', lexema: '>' },
    { tipo: 'OPERADOR', lexema: '>=' },
    { tipo: 'OPERADOR', lexema: '&&' },
    { tipo: 'OPERADOR', lexema: '||' },
    { tipo: 'OPERADOR', lexema: '!' }
  ]);
});

test('recognizes every documented delimiter', () => {
  assert.deepEqual(lexemes('(){}[];,:').map(({ lexema }) => lexema), [
    '(', ')', '{', '}', '[', ']', ';', ',', ':'
  ]);
});

test('ignores whitespace and line/block comments', () => {
  const result = scan(' \t// line\nlet/* block\ncomment */x');

  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.tokens.map(({ lexema }) => lexema), ['let', 'x']);
  assert.equal(result.tokens[1].linha, 3);
});

test('tracks line and column and supports a token at EOF', () => {
  const result = scan('\n  let value');

  assert.deepEqual(result.tokens.map(({ lexema, linha, coluna }) => ({
    lexema, linha, coluna
  })), [
    { lexema: 'let', linha: 2, coluna: 3 },
    { lexema: 'value', linha: 2, coluna: 7 }
  ]);
});

test('reports invalid characters and continues scanning', () => {
  const result = scan('let @ x # y');

  assert.equal(result.errors.length, 2);
  assert.deepEqual(result.errors.map(({ tipo, lexema, linha, coluna }) => ({
    tipo, lexema, linha, coluna
  })), [
    { tipo: 'ERRO_LEXICO', lexema: '@', linha: 1, coluna: 5 },
    { tipo: 'ERRO_LEXICO', lexema: '#', linha: 1, coluna: 9 }
  ]);
  assert.deepEqual(result.tokens.map(({ lexema }) => lexema), ['let', 'x', 'y']);
});

test('handles empty, whitespace-only, and comment-only input', () => {
  for (const source of ['', ' \n\t ', '// comment', '/* comment */']) {
    assert.deepEqual(scan(source), { tokens: [], errors: [] });
  }
});

test('reports unclosed comments, strings, chars, and invalid escapes', () => {
  for (const source of ['/* x', '"text', "'x", String.raw`"\q"`]) {
    const result = scan(source);

    assert.ok(result.errors.length >= 1);
    assert.ok(result.errors.every(({ tipo, linha, coluna, mensagem }) =>
      tipo === 'ERRO_LEXICO' && linha >= 1 && coluna >= 1 && mensagem
    ));
  }
});
