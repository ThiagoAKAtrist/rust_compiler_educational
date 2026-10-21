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
