const assert = require('node:assert/strict');
const { test } = require('node:test');
const { scan } = require('./lexer');
const { parse } = require('./parser');

function analisar(code) {
  const { tokens, errors } = scan(code);
  assert.deepEqual(errors, []);
  return parse(tokens, code);
}

function expressaoDe(resultado) {
  return resultado.ast.filhos[0].filhos[0];
}

test('creates literal and identifier nodes with one-based positions', () => {
  const resultado = analisar('10;');

  assert.deepEqual(resultado.errors, []);
  assert.equal(resultado.ast.tipo, 'PROGRAMA');
  assert.equal(resultado.ast.filhos[0].tipo, 'COMANDO_EXPRESSAO');

  const expr = expressaoDe(resultado);
  assert.equal(expr.tipo, 'LITERAL_INTEIRO');
  assert.deepEqual(expr.atributos, { valor: '10' });
  assert.equal(expr.linha, 1);
  assert.equal(expr.coluna, 1);
  assert.equal(expr.fimColuna, 2);

  const identificador = expressaoDe(analisar('resultado;'));
  assert.equal(identificador.tipo, 'IDENTIFICADOR');
  assert.deepEqual(identificador.atributos, { nome: 'resultado' });
});

test('respects precedence: multiplication below addition', () => {
  const expr = expressaoDe(analisar('10+5*2;'));

  assert.equal(expr.tipo, 'EXPRESSAO_BINARIA');
  assert.equal(expr.atributos.operador, '+');
  assert.deepEqual(expr.filhos.map((filho) => filho.atributos.valor), ['10', undefined]);
  assert.equal(expr.filhos[1].tipo, 'EXPRESSAO_BINARIA');
  assert.equal(expr.filhos[1].atributos.operador, '*');
  assert.deepEqual(expr.filhos[1].filhos.map((filho) => filho.atributos.valor), ['5', '2']);
});

test('respects left associativity for subtraction', () => {
  const expr = expressaoDe(analisar('20-5-3;'));

  assert.equal(expr.atributos.operador, '-');
  assert.equal(expr.filhos[0].tipo, 'EXPRESSAO_BINARIA');
  assert.equal(expr.filhos[0].atributos.operador, '-');
  assert.equal(expr.filhos[0].filhos[0].atributos.valor, '20');
  assert.equal(expr.filhos[0].filhos[1].atributos.valor, '5');
  assert.equal(expr.filhos[1].atributos.valor, '3');
});

test('parentheses change the tree shape without creating a node', () => {
  const expr = expressaoDe(analisar('(10+5)*2;'));

  assert.equal(expr.atributos.operador, '*');
  assert.equal(expr.filhos[0].atributos.operador, '+');
  assert.equal(expr.filhos[1].atributos.valor, '2');
});

test('parses unary operators before binary operators', () => {
  const unarioLogico = expressaoDe(analisar('!false;'));
  assert.equal(unarioLogico.tipo, 'EXPRESSAO_UNARIA');
  assert.equal(unarioLogico.atributos.operador, '!');
  assert.equal(unarioLogico.filhos[0].tipo, 'LITERAL_BOOLEANO');

  const unarioAritmetico = expressaoDe(analisar('-10;'));
  assert.equal(unarioAritmetico.tipo, 'EXPRESSAO_UNARIA');
  assert.equal(unarioAritmetico.atributos.operador, '-');

  const combinado = expressaoDe(analisar('!false&&true;'));
  assert.equal(combinado.atributos.operador, '&&');
  assert.equal(combinado.filhos[0].tipo, 'EXPRESSAO_UNARIA');
});

test('creates nodes for every documented literal category', () => {
  const casos = [
    ['3.14;', 'LITERAL_REAL'],
    ['"texto";', 'LITERAL_STRING'],
    ["'x';", 'LITERAL_CHAR'],
    ['true;', 'LITERAL_BOOLEANO']
  ];

  for (const [code, tipo] of casos) {
    assert.equal(expressaoDe(analisar(code)).tipo, tipo, code);
  }
});

test('parses more than one command in the same program', () => {
  const resultado = analisar('10; 20;');

  assert.deepEqual(resultado.errors, []);
  assert.equal(resultado.ast.filhos.length, 2);
  assert.equal(resultado.ast.filhos[1].filhos[0].atributos.valor, '20');
});

test('reports a didactic syntax error for a missing operand', () => {
  const resultado = analisar('10 + ;');

  assert.equal(resultado.errors.length, 1);
  const erro = resultado.errors[0];
  assert.equal(erro.tipo, 'ERRO_SINTATICO');
  assert.equal(erro.lexema, ';');
  assert.equal(erro.encontrado, ';');
  assert.equal(erro.linha, 1);
  assert.equal(erro.coluna, scan('10 + ;').tokens.at(-1).coluna);
  assert.ok(erro.esperado.includes('('));
  assert.match(erro.mensagem, /Esperava um literal, identificador/);
  assert.ok(erro.regra);
  assert.equal(resultado.ast.tipo, 'PROGRAMA');
});

test('reports an unexpected end of code with EOF location', () => {
  const resultado = analisar('10 +');

  assert.equal(resultado.errors.length, 1);
  const erro = resultado.errors[0];
  assert.equal(erro.lexema, '<EOF>');
  assert.equal(erro.linha, 1);
  assert.equal(erro.coluna, 5);
  assert.match(erro.mensagem, /código terminou/);
});

test('records deterministic parser steps with stack and rule', () => {
  const primeiro = analisar('10+5*2;');
  const segundo = analisar('10+5*2;');

  assert.deepEqual(primeiro.steps, segundo.steps);
  assert.ok(primeiro.steps.length > 0);
  assert.deepEqual(primeiro.steps.map((passo) => passo.indice),
    primeiro.steps.map((_, indice) => indice));
  assert.ok(primeiro.steps.every((passo) => Array.isArray(passo.pilha)));
  assert.ok(primeiro.steps.some((passo) => passo.acao === 'EXPANDIR' && passo.regra));
  assert.ok(primeiro.steps.some((passo) => passo.acao === 'CONSUMIR' && passo.tokenIndex >= 0));
  assert.ok(primeiro.steps.some((passo) => passo.acao === 'REDUZIR' && passo.noId));
  assert.equal(primeiro.stepsTruncado, false);
});

test('does not mutate the token list received from the scanner', () => {
  const { tokens } = scan('10 + 5;');
  const copia = JSON.parse(JSON.stringify(tokens));

  parse(tokens, '10 + 5;');

  assert.deepEqual(tokens, copia);
});

test('handles an empty token list as an empty program', () => {
  const resultado = parse([], '');

  assert.deepEqual(resultado.errors, []);
  assert.equal(resultado.ast.tipo, 'PROGRAMA');
  assert.deepEqual(resultado.ast.filhos, []);
  assert.ok(resultado.steps.length > 0);
});

test('parses let declarations with optional mutability, type and initializer', () => {
  const simples = analisar('let x = 10;');
  const no = simples.ast.filhos[0];

  assert.deepEqual(simples.errors, []);
  assert.equal(no.tipo, 'DECLARACAO_VARIAVEL');
  assert.deepEqual(no.atributos, { nome: 'x', mutavel: false, tipoDado: null });
  assert.deepEqual(no.filhos.map((filho) => filho.tipo), ['IDENTIFICADOR', 'LITERAL_INTEIRO']);
  assert.equal(no.linha, 1);
  assert.equal(no.coluna, 1);
  assert.equal(no.fimColuna, 11);

  const mutavel = analisar('let mut y = 5;').ast.filhos[0];
  assert.equal(mutavel.atributos.mutavel, true);
  assert.equal(mutavel.atributos.nome, 'y');

  const tipado = analisar('let x: i32 = 42;').ast.filhos[0];
  assert.equal(tipado.atributos.tipoDado, 'i32');
});

test('accepts a declaration without initializer', () => {
  const resultado = analisar('let x;');
  const no = resultado.ast.filhos[0];

  assert.deepEqual(resultado.errors, []);
  assert.equal(no.filhos.length, 1);
  assert.equal(no.filhos[0].atributos.nome, 'x');
});

test('distinguishes assignment commands from expression statements', () => {
  const atribuicao = analisar('x = x + 1;').ast.filhos[0];
  assert.equal(atribuicao.tipo, 'ATRIBUICAO');
  assert.deepEqual(atribuicao.atributos, { nome: 'x' });
  assert.equal(atribuicao.filhos[0].tipo, 'IDENTIFICADOR');
  assert.equal(atribuicao.filhos[1].atributos.operador, '+');

  const expressao = analisar('x + 1;').ast.filhos[0];
  assert.equal(expressao.tipo, 'COMANDO_EXPRESSAO');
});

test('parses functions with empty and populated blocks', () => {
  const vazio = analisar('fn main() {}');
  const funcaoVazia = vazio.ast.filhos[0];

  assert.deepEqual(vazio.errors, []);
  assert.equal(funcaoVazia.tipo, 'FUNCAO');
  assert.deepEqual(funcaoVazia.atributos, { nome: 'main' });
  assert.equal(funcaoVazia.filhos[0].tipo, 'IDENTIFICADOR');
  assert.equal(funcaoVazia.filhos[1].tipo, 'BLOCO');
  assert.deepEqual(funcaoVazia.filhos[1].filhos, []);

  const cheio = analisar('fn main() { let mut x = 1; x = x + 1; }');
  const bloco = cheio.ast.filhos[0].filhos[1];

  assert.deepEqual(cheio.errors, []);
  assert.equal(bloco.filhos.length, 2);
  assert.equal(bloco.filhos[0].tipo, 'DECLARACAO_VARIAVEL');
  assert.equal(bloco.filhos[1].tipo, 'ATRIBUICAO');
  assert.equal(bloco.coluna, 11);
});

test('rejects nested functions and keeps parsing the rest of the block', () => {
  const resultado = analisar('fn main() { fn inner() {} let x = 1; }');

  assert.equal(resultado.errors.length, 1);
  assert.equal(resultado.errors[0].lexema, 'fn');
  assert.equal(resultado.errors[0].linha, 1);
  assert.equal(resultado.errors[0].coluna, 13);
  assert.deepEqual(resultado.errors[0].esperado, ['Comando']);
  assert.match(resultado.errors[0].mensagem, /nível superior do programa/);

  const bloco = resultado.ast.filhos[0].filhos[1];
  assert.deepEqual(bloco.filhos.map((filho) => filho.tipo), [
    'NO_ERRO', 'DECLARACAO_VARIAVEL'
  ]);
  assert.ok(!bloco.filhos.some((filho) => filho.tipo === 'FUNCAO'));
});

test('parses declarations and functions after top-level commands', () => {
  const resultado = analisar('10;\nlet x = 1;\nfn main() {}');

  assert.deepEqual(resultado.errors, []);
  assert.deepEqual(resultado.ast.filhos.map((filho) => filho.tipo), [
    'COMANDO_EXPRESSAO', 'DECLARACAO_VARIAVEL', 'FUNCAO'
  ]);
  assert.equal(resultado.ast.filhos[1].linha, 2);
  assert.equal(resultado.ast.filhos[2].linha, 3);
});

test('reports a reserved word used where an identifier was expected', () => {
  const resultado = analisar('let fn = 10;');

  assert.ok(resultado.errors.length >= 1);
  assert.match(resultado.errors[0].mensagem, /Esperava um identificador/);
  assert.deepEqual(resultado.errors[0].esperado, ['IDENTIFICADOR']);
});

test('reports missing semicolon and unclosed block at EOF', () => {
  const semPonto = analisar('let x = 10');
  assert.equal(semPonto.errors.length, 1);
  assert.match(semPonto.errors[0].mensagem, /Esperado ';'/i);
  assert.equal(semPonto.errors[0].lexema, '<EOF>');

  const semFechamento = analisar('fn main() { let x = 10;');
  assert.ok(semFechamento.errors.length >= 1);
  assert.match(semFechamento.errors.at(-1).mensagem, /fechar o bloco/);
});

test('reports the missing semicolon before a closing brace (CS-01)', () => {
  const resultado = analisar('fn main() { let x = 10 }');

  assert.equal(resultado.errors.length, 1);
  assert.equal(resultado.errors[0].lexema, '}');
  assert.match(resultado.errors[0].mensagem, /Esperado ';'/i);
  assert.equal(resultado.ast.filhos[0].filhos[1].tipo, 'BLOCO');
});

test('reports function parameters as unsupported instead of accepting them silently', () => {
  const resultado = analisar('fn soma(a: i32) {}');

  assert.ok(resultado.errors.some((erro) => /parênteses da função/.test(erro.mensagem)));
});

test('does not cascade a second error after a failed initializer', () => {
  const resultado = analisar('let x = ;');

  assert.equal(resultado.errors.length, 1);
  assert.equal(resultado.errors[0].tipo, 'ERRO_SINTATICO');
  assert.equal(resultado.ast.filhos[0].tipo, 'DECLARACAO_VARIAVEL');
});

test('records steps for declaration, block and function productions', () => {
  const resultado = analisar('fn main() { let x = 1; }');
  const regras = resultado.steps
    .filter((passo) => passo.acao === 'EXPANDIR')
    .map((passo) => passo.regra);

  assert.ok(regras.some((regra) => regra.startsWith('Funcao')));
  assert.ok(regras.some((regra) => regra.startsWith('Bloco')));
  assert.ok(regras.some((regra) => regra.startsWith('Declaracao')));
});

test('parses if and if/else with condition and blocks as children', () => {
  const simples = analisar('if x > 1 { x = 2; }');
  const no = simples.ast.filhos[0];

  assert.deepEqual(simples.errors, []);
  assert.equal(no.tipo, 'CONDICIONAL');
  assert.deepEqual(no.atributos, { possuiSenao: false });
  assert.deepEqual(no.filhos.map((filho) => filho.tipo), ['EXPRESSAO_BINARIA', 'BLOCO']);
  assert.equal(no.filhos[0].atributos.operador, '>');
  assert.equal(no.linha, 1);
  assert.equal(no.coluna, 1);
  assert.equal(no.fimColuna, 19);

  const comSenao = analisar('if x { y = 1; } else { y = 2; }');
  const condicional = comSenao.ast.filhos[0];

  assert.deepEqual(comSenao.errors, []);
  assert.equal(condicional.atributos.possuiSenao, true);
  assert.equal(condicional.filhos[2].tipo, 'BLOCO');
  assert.equal(condicional.filhos[2].filhos[0].atributos.nome, 'y');
});

test('parses chained else-if as nested conditional nodes', () => {
  const resultado = analisar('if a { a = 1; } else if b { a = 2; } else { a = 3; }');
  const externo = resultado.ast.filhos[0];

  assert.deepEqual(resultado.errors, []);
  assert.equal(externo.filhos[2].tipo, 'CONDICIONAL');
  assert.equal(externo.filhos[2].atributos.possuiSenao, true);
  assert.deepEqual(externo.filhos[2].filhos.map((filho) => filho.tipo), [
    'IDENTIFICADOR', 'BLOCO', 'BLOCO'
  ]);
});

test('parses while and loop structures', () => {
  const enquanto = analisar('while x < 3 { x = x + 1; }');
  const noEnquanto = enquanto.ast.filhos[0];

  assert.deepEqual(enquanto.errors, []);
  assert.equal(noEnquanto.tipo, 'REPETICAO_WHILE');
  assert.deepEqual(noEnquanto.filhos.map((filho) => filho.tipo), ['EXPRESSAO_BINARIA', 'BLOCO']);
  assert.equal(noEnquanto.filhos[0].atributos.operador, '<');

  const laco = analisar('loop { return 1; }');
  const noLaco = laco.ast.filhos[0];

  assert.deepEqual(laco.errors, []);
  assert.equal(noLaco.tipo, 'LOOP');
  assert.equal(noLaco.filhos[0].tipo, 'BLOCO');
  assert.equal(noLaco.filhos[0].filhos[0].tipo, 'RETORNO');
});

test('parses return with and without a value', () => {
  const comValor = analisar('fn main() { return x + 1; }');
  const retorno = comValor.ast.filhos[0].filhos[1].filhos[0];

  assert.deepEqual(comValor.errors, []);
  assert.equal(retorno.tipo, 'RETORNO');
  assert.deepEqual(retorno.atributos, {});
  assert.equal(retorno.filhos[0].atributos.operador, '+');

  const semValor = analisar('fn main() { return; }');
  const retornoVazio = semValor.ast.filhos[0].filhos[1].filhos[0];

  assert.deepEqual(semValor.errors, []);
  assert.deepEqual(retornoVazio.filhos, []);
  assert.equal(retornoVazio.tipo, 'RETORNO');
});

test('parses nested conditionals inside functions from the documentation', () => {
  const resultado = analisar('fn main() { if x >= 10 { return x; } else { x = x + 1; } }');

  assert.deepEqual(resultado.errors, []);
  assert.equal(resultado.ast.filhos[0].filhos[1].filhos[0].tipo, 'CONDICIONAL');
});

test('parses function calls with zero, multiple and nested arguments', () => {
  const simples = analisar('soma(1, 2);');
  const chamada = simples.ast.filhos[0].filhos[0];

  assert.deepEqual(simples.errors, []);
  assert.equal(chamada.tipo, 'CHAMADA_FUNCAO');
  assert.deepEqual(chamada.atributos, { nome: 'soma' });
  assert.deepEqual(chamada.filhos.map((filho) => filho.tipo), [
    'IDENTIFICADOR', 'LITERAL_INTEIRO', 'LITERAL_INTEIRO'
  ]);
  assert.equal(chamada.fimColuna, 10);

  const semArgumentos = analisar('main();').ast.filhos[0].filhos[0];
  assert.equal(semArgumentos.filhos.length, 1);

  const aninhada = analisar('soma(1 + 2, maior(x, y));').ast.filhos[0].filhos[0];
  assert.deepEqual(aninhada.filhos.map((filho) => filho.tipo), [
    'IDENTIFICADOR', 'EXPRESSAO_BINARIA', 'CHAMADA_FUNCAO'
  ]);
});

test('parses a function call as an initializer', () => {
  const resultado = analisar('let total = soma(1, 2);');
  const declaracao = resultado.ast.filhos[0];

  assert.deepEqual(resultado.errors, []);
  assert.equal(declaracao.filhos[1].tipo, 'CHAMADA_FUNCAO');
  assert.equal(declaracao.fimColuna, 23);
});

test('reports else without a matching if without cascading errors', () => {
  const resultado = analisar('else { let x = 1; }');

  assert.equal(resultado.errors.length, 1);
  assert.match(resultado.errors[0].mensagem, /sem um 'if'/);
  assert.equal(resultado.errors[0].lexema, 'else');
  assert.deepEqual(resultado.ast.filhos.map((filho) => filho.tipo), ['NO_ERRO']);
});

test('reports a missing semicolon after return', () => {
  const resultado = analisar('fn main() { return 1 }');

  assert.equal(resultado.errors.length, 1);
  assert.match(resultado.errors[0].mensagem, /Esperado ';'/i);
  assert.equal(resultado.errors[0].lexema, '}');
});

test('records steps for control-flow and function-call productions', () => {
  const resultado = analisar('fn main() { if true { return soma(1); } while false { loop {} } }');
  const regras = resultado.steps
    .filter((passo) => passo.acao === 'EXPANDIR')
    .map((passo) => passo.regra);

  assert.deepEqual(resultado.errors, []);
  for (const prefixo of ['Se', 'Retorno', 'ChamadaFuncao', 'Enquanto', 'Loop']) {
    assert.ok(regras.some((regra) => regra.startsWith(prefixo)), prefixo);
  }
});

test('recovers after an error and keeps parsing later commands', () => {
  const resultado = analisar('let a = 1;\nlet b = ;\nlet c = 3;');

  assert.equal(resultado.errors.length, 1);
  assert.equal(resultado.errors[0].lexema, ';');
  assert.deepEqual(resultado.ast.filhos.map((filho) => filho.atributos.nome), ['a', 'b', 'c']);
  assert.deepEqual(resultado.ast.filhos.map((filho) => filho.linha), [1, 2, 3]);
  assert.equal(resultado.ast.filhos[2].filhos[1].atributos.valor, '3');
});

test('reports two distinct diagnostics for two invalid commands', () => {
  const resultado = analisar('let x = ; let y = ; let z = 3;');

  assert.equal(resultado.errors.length, 2);
  assert.equal(resultado.ast.filhos.length, 3);
  assert.equal(resultado.ast.filhos[2].tipo, 'DECLARACAO_VARIAVEL');
  assert.notDeepEqual(
    [resultado.errors[0].linha, resultado.errors[0].coluna],
    [resultado.errors[1].linha, resultado.errors[1].coluna]
  );
});

test('covers every documented syntax-error case with one didactic message', () => {
  const casos = [
    ['fn main() { let x = 10 }', /esperado ';'/i],
    ['fn main() { let x = 10;', /fechar o bloco/],
    ['fn main() { (10 + ); }', /Esperava um literal/],
    ['else { let x = 1; }', /sem um 'if'/],
    ['let x = 10 + * 2;', /Esperava um literal/],
    ['let fn = 10;', /Esperava um identificador/],
    ['fn main() { let x =', /código terminou/],
    ['fn main( { let x = 1; }', /parênteses da função/],
    ['if true { let x = 1;', /fechar o bloco/]
  ];

  for (const [code, mensagem] of casos) {
    const resultado = analisar(code);
    assert.equal(resultado.errors.length, 1, code);
    assert.match(resultado.errors[0].mensagem, mensagem, code);
  }
});

test('handles empty, whitespace-only, comment-only and single-command inputs', () => {
  for (const code of ['', '   \n\t', '// só comentário\n/* bloco */']) {
    const { tokens, errors } = scan(code);
    const resultado = parse(tokens, code);

    assert.deepEqual(errors, [], code);
    assert.deepEqual(resultado.errors, [], code);
    assert.deepEqual(resultado.ast.filhos, [], code);
  }

  const unico = analisar('let x = 1;');
  assert.deepEqual(unico.errors, []);
  assert.equal(unico.ast.filhos.length, 1);
});

test('reports an unexpected end of code in the middle of a construction', () => {
  const resultado = analisar('fn main() { let x = 10 +');

  assert.equal(resultado.errors.length, 1);
  assert.equal(resultado.errors[0].lexema, '<EOF>');
  assert.match(resultado.errors[0].mensagem, /código terminou/);
});

test('caps diagnostics at twenty without losing termination', () => {
  const resultado = analisar('let x = ; '.repeat(30));

  assert.equal(resultado.errors.length, 20);
  assert.ok(resultado.errors.every((erro) => erro.tipo === 'ERRO_SINTATICO'));
  assert.equal(resultado.ast.filhos.length, 20);
});

test('caps recorded steps at five hundred and flags truncation', () => {
  const resultado = analisar('let x = 1;'.repeat(100));

  assert.deepEqual(resultado.errors, []);
  assert.equal(resultado.steps.length, 500);
  assert.equal(resultado.stepsTruncado, true);
  assert.equal(resultado.ast.filhos.length, 100);
});

test('records complete deterministic steps with stack, rule and node reference', () => {
  const code = 'fn main() { if true { return 1; } }';
  const { tokens } = scan(code);
  const resultado = analisar(code);
  const chaves = ['indice', 'acao', 'regra', 'tokenIndex', 'noId', 'pilha', 'descricao'];
  let expandir = 0;
  let reduzir = 0;

  resultado.steps.forEach((passo, indice) => {
    assert.deepEqual(Object.keys(passo), chaves);
    assert.equal(passo.indice, indice);
    assert.ok(['EXPANDIR', 'REDUZIR', 'CONSUMIR'].includes(passo.acao));
    assert.ok(Array.isArray(passo.pilha));
    assert.ok(passo.tokenIndex >= 0 && passo.tokenIndex <= tokens.length);
    assert.ok(passo.noId === null || /^n\d+$/.test(passo.noId));
    if (passo.acao === 'EXPANDIR') expandir += 1;
    if (passo.acao === 'REDUZIR') reduzir += 1;
  });

  assert.equal(expandir, reduzir);
  assert.equal(resultado.steps.at(-1).acao, 'REDUZIR');
  assert.equal(resultado.stepsTruncado, false);
});
