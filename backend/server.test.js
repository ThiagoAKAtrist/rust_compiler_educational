const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const app = require('./server');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('receives and returns the source code unchanged', async () => {
  const code = '\n  fn main() {\n    let x = 10;\n  }\n\n';
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.receivedCode, code);
  assert.equal(data.stats.characters, code.length);
  assert.equal(data.success, true);
  assert.deepEqual(data.tokens.filter(({ lexema }) => lexema === 'fn')[0], {
    tipo: 'PALAVRA_RESERVADA',
    lexema: 'fn',
    linha: 2,
    coluna: 3
  });
});

test('rejects missing, empty, and whitespace-only code', async () => {
  for (const body of [{}, { code: '' }, { code: ' \n\t ' }]) {
    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    assert.equal(response.status, 400);
    const data = await response.json();
    assert.equal(data.message, 'Código não fornecido ou inválido');
  }
});

test('rejects malformed JSON with a structured error', async () => {
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"code":'
  });
  const data = await response.json();

  assert.equal(response.status, 400);
  assert.equal(data.message, 'A requisição deve conter um JSON válido');
});

test('rejects code values with an invalid format', async () => {
  for (const code of [null, 42, {}, []]) {
    const response = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });

    assert.equal(response.status, 400);
  }
});

test('accepts source code containing special characters', async () => {
  const code = 'fn main() { let text = "<tag> & \\"quoted\\""; }';
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.receivedCode, code);
});

test('tokenizes the documented Mini-Rust categories and positions', async () => {
  const code = [
    'let mut resultado = 10 + 3.14;',
    'if resultado >= 10 && true { resultado = resultado - 1; }'
  ].join('\n');
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.success, true);
  assert.deepEqual(
    data.tokens.map(({ tipo, lexema }) => ({ tipo, lexema })),
    [
      { tipo: 'PALAVRA_RESERVADA', lexema: 'let' },
      { tipo: 'PALAVRA_RESERVADA', lexema: 'mut' },
      { tipo: 'IDENTIFICADOR', lexema: 'resultado' },
      { tipo: 'OPERADOR', lexema: '=' },
      { tipo: 'LITERAL_INTEIRO', lexema: '10' },
      { tipo: 'OPERADOR', lexema: '+' },
      { tipo: 'LITERAL_REAL', lexema: '3.14' },
      { tipo: 'DELIMITADOR', lexema: ';' },
      { tipo: 'PALAVRA_RESERVADA', lexema: 'if' },
      { tipo: 'IDENTIFICADOR', lexema: 'resultado' },
      { tipo: 'OPERADOR', lexema: '>=' },
      { tipo: 'LITERAL_INTEIRO', lexema: '10' },
      { tipo: 'OPERADOR', lexema: '&&' },
      { tipo: 'LITERAL_BOOLEANO', lexema: 'true' },
      { tipo: 'DELIMITADOR', lexema: '{' },
      { tipo: 'IDENTIFICADOR', lexema: 'resultado' },
      { tipo: 'OPERADOR', lexema: '=' },
      { tipo: 'IDENTIFICADOR', lexema: 'resultado' },
      { tipo: 'OPERADOR', lexema: '-' },
      { tipo: 'LITERAL_INTEIRO', lexema: '1' },
      { tipo: 'DELIMITADOR', lexema: ';' },
      { tipo: 'DELIMITADOR', lexema: '}' }
    ]
  );
  assert.equal(data.tokens[0].linha, 1);
  assert.equal(data.tokens[0].coluna, 1);
  assert.equal(data.tokens[8].linha, 2);
  assert.equal(data.tokens[8].coluna, 1);
});

test('tokenizes strings, characters, delimiters, and logical operators', async () => {
  const code = 'fn main() { let s = "ok\\n"; let c = \'x\'; if !false || true { } }';
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await response.json();

  assert.equal(data.success, true);
  assert.deepEqual(data.tokens.map(({ tipo, lexema }) => ({ tipo, lexema })), [
    { tipo: 'PALAVRA_RESERVADA', lexema: 'fn' },
    { tipo: 'IDENTIFICADOR', lexema: 'main' },
    { tipo: 'DELIMITADOR', lexema: '(' },
    { tipo: 'DELIMITADOR', lexema: ')' },
    { tipo: 'DELIMITADOR', lexema: '{' },
    { tipo: 'PALAVRA_RESERVADA', lexema: 'let' },
    { tipo: 'IDENTIFICADOR', lexema: 's' },
    { tipo: 'OPERADOR', lexema: '=' },
    { tipo: 'LITERAL_STRING', lexema: '"ok\\n"' },
    { tipo: 'DELIMITADOR', lexema: ';' },
    { tipo: 'PALAVRA_RESERVADA', lexema: 'let' },
    { tipo: 'IDENTIFICADOR', lexema: 'c' },
    { tipo: 'OPERADOR', lexema: '=' },
    { tipo: 'LITERAL_CHAR', lexema: "'x'" },
    { tipo: 'DELIMITADOR', lexema: ';' },
    { tipo: 'PALAVRA_RESERVADA', lexema: 'if' },
    { tipo: 'OPERADOR', lexema: '!' },
    { tipo: 'LITERAL_BOOLEANO', lexema: 'false' },
    { tipo: 'OPERADOR', lexema: '||' },
    { tipo: 'LITERAL_BOOLEANO', lexema: 'true' },
    { tipo: 'DELIMITADOR', lexema: '{' },
    { tipo: 'DELIMITADOR', lexema: '}' },
    { tipo: 'DELIMITADOR', lexema: '}' }
  ]);
});

test('ignores line and block comments while preserving positions', async () => {
  const code = '// ignored\nlet x = 1; /* block\ncomment */ x = x + 1;';
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await response.json();

  assert.equal(data.success, true);
  assert.deepEqual(data.tokens.map(({ lexema }) => lexema), [
    'let', 'x', '=', '1', ';', 'x', '=', 'x', '+', '1', ';'
  ]);
  assert.equal(data.tokens[5].linha, 3);
});

test('reports invalid characters and malformed sequences without stopping scanning', async () => {
  const code = 'let x = @; let y = 1.2.3;';
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.success, false);
  assert.equal(data.errors.length, 2);
  assert.equal(data.errors[0].lexema, '@');
  assert.equal(data.errors[0].linha, 1);
  assert.equal(data.errors[0].coluna, 9);
  assert.equal(data.errors[1].lexema, '1.2.3');
  assert.equal(data.tokens.at(-1).lexema, ';');
});

test('reports unclosed comments and malformed literals with didactic locations', async () => {
  const code = [
    'let texto = "sem fim;',
    '/* comentário sem fim'
  ].join('\n');
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.success, false);
  assert.equal(data.errors.length, 2);
  assert.deepEqual(data.errors.map(({ tipo, linha, coluna }) => ({ tipo, linha, coluna })), [
    { tipo: 'ERRO_LEXICO', linha: 1, coluna: 13 },
    { tipo: 'ERRO_LEXICO', linha: 2, coluna: 1 }
  ]);
  assert.match(data.errors[0].mensagem, /string não fechado/i);
  assert.match(data.errors[1].mensagem, /comentário de bloco não fechado/i);
});

test('reports invalid escapes and invalid character literal length', async () => {
  const code = String.raw`let a = "\q"; let b = 'ab'; let c = '\q';`;
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await response.json();

  assert.equal(data.success, false);
  assert.equal(data.errors.length, 3);
  assert.match(data.errors[0].mensagem, /escape não suportada/i);
  assert.match(data.errors[1].mensagem, /exatamente um caractere/i);
  assert.match(data.errors[2].mensagem, /escape não suportada/i);
});

test('extends a successful response with AST, steps and derived aggregates', async () => {
  const code = 'let resultado = 10 + 5 * 2;';
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code })
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.message, 'Análise léxica e sintática concluída');
  assert.equal(data.success, true);
  assert.equal(data.parserExecutado, true);
  assert.deepEqual(data.syntaxErrors, []);
  assert.equal(data.ast.tipo, 'PROGRAMA');
  assert.equal(data.ast.filhos.length, 1);
  assert.ok(data.steps.length > 0);
  assert.equal(data.stepsTruncado, false);
  assert.deepEqual(data.lexico, { sucesso: true, tokens: data.tokens, erros: data.errors });
  assert.deepEqual(data.sintatico, { sucesso: true, ast: data.ast, erros: data.syntaxErrors });
  assert.deepEqual(data.stats, { lines: 1, characters: code.length });
  assert.equal(data.receivedCode, code);
});

test('returns a didactic syntax error with HTTP 200 and no AST', async () => {
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: 'fn main() { let x = 10 }' })
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.success, false);
  assert.equal(data.parserExecutado, true);
  assert.equal(data.syntaxErrors.length, 1);
  assert.equal(data.syntaxErrors[0].tipo, 'ERRO_SINTATICO');
  assert.equal(data.syntaxErrors[0].lexema, '}');
  assert.match(data.syntaxErrors[0].mensagem, /Esperado ';'/i);
  assert.equal(data.ast, null);
  assert.deepEqual(data.errors, []);
  assert.equal(data.lexico.sucesso, true);
  assert.equal(data.sintatico.sucesso, false);
  assert.equal(data.sintatico.ast, null);
  assert.equal(data.sintatico.erros.length, 1);
});

test('does not run the parser when lexical errors exist', async () => {
  const response = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: 'let x = @;' })
  });
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.success, false);
  assert.equal(data.errors.length, 1);
  assert.deepEqual(data.syntaxErrors, []);
  assert.equal(data.ast, null);
  assert.deepEqual(data.steps, []);
  assert.equal(data.parserExecutado, false);
  assert.equal(data.stepsTruncado, false);
  assert.equal(data.lexico.sucesso, false);
  assert.equal(data.sintatico.sucesso, null);
  assert.equal(data.sintatico.ast, null);
  assert.deepEqual(data.sintatico.erros, []);
  assert.equal(data.tokens.at(-1).lexema, ';');
});

test('rejects code above the limit and accepts the exact boundary', async () => {
  const longCode = 'let x = 1;'.repeat(1001);
  const rejected = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: longCode })
  });
  const rejectedData = await rejected.json();

  assert.equal(rejected.status, 400);
  assert.match(rejectedData.message, /limite de 10000 caracteres/);

  const boundaryCode = 'let x = 1;'.repeat(1000);
  const accepted = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: boundaryCode })
  });
  const acceptedData = await accepted.json();

  assert.equal(accepted.status, 200);
  assert.equal(acceptedData.success, true);
  assert.equal(acceptedData.parserExecutado, true);
  assert.equal(acceptedData.stats.characters, 10000);
  assert.equal(acceptedData.ast.filhos.length, 1000);
  assert.equal(acceptedData.steps.length, 500);
  assert.equal(acceptedData.stepsTruncado, true);
});
