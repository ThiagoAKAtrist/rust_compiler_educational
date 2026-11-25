const LITERAL_TIPOS = new Set([
  'LITERAL_INTEIRO',
  'LITERAL_REAL',
  'LITERAL_STRING',
  'LITERAL_CHAR',
  'LITERAL_BOOLEANO'
]);

const MAX_STEPS = 500;
const MAX_ERRORS = 20;
const INICIO_EXPRESSAO = [
  'IDENTIFICADOR', 'LITERAL_INTEIRO', 'LITERAL_REAL', 'LITERAL_STRING',
  'LITERAL_CHAR', 'LITERAL_BOOLEANO', '('
];

function fimDoToken(token) {
  const partes = String(token.lexema ?? '').split('\n');
  return partes.length > 1
    ? { linha: token.linha + partes.length - 1, coluna: partes.at(-1).length }
    : { linha: token.linha, coluna: token.coluna + Math.max(0, String(token.lexema ?? '').length - 1) };
}

function criarFim(tokens, source) {
  if (typeof source === 'string' && source.length > 0) {
    const linhas = source.split('\n');
    return { linha: linhas.length, coluna: linhas.at(-1).length + 1 };
  }
  const ultimo = tokens.at(-1);
  return ultimo
    ? { linha: ultimo.linha, coluna: ultimo.coluna + String(ultimo.lexema ?? '').length }
    : { linha: 1, coluna: 1 };
}

function parse(tokens, source) {
  const lista = Array.isArray(tokens) ? tokens.slice() : [];
  const fimSource = criarFim(lista, source);
  const eof = {
    tipo: 'EOF', lexema: '<EOF>', linha: fimSource.linha, coluna: fimSource.coluna
  };

  let indice = 0;
  let proximoId = 0;
  let stepsTruncado = false;
  let sincronizadoAte = 0;
  const pilha = [];
  const steps = [];
  const errors = [];

  function atual() {
    return lista[indice] ?? eof;
  }

  function ehFim() {
    return indice >= lista.length;
  }

  function registrar(acao, regra, { noId = null, descricao = '' } = {}) {
    if (steps.length >= MAX_STEPS) {
      stepsTruncado = true;
      return;
    }
    steps.push({
      indice: steps.length,
      acao,
      regra: regra ?? null,
      tokenIndex: Math.min(indice, lista.length),
      noId,
      pilha: [...pilha],
      descricao
    });
  }

  function consumir() {
    if (ehFim()) return eof;
    const token = atual();
    registrar('CONSUMIR', null, {
      descricao: `Consumindo '${token.lexema}' (${token.tipo})`
    });
    indice += 1;
    return token;
  }

  function adicionarErro({ esperado, mensagem, token = atual(), regra = null }) {
    if (errors.length >= MAX_ERRORS) return;
    const linha = token.linha ?? eof.linha;
    const coluna = token.coluna ?? eof.coluna;
    const lexema = token.lexema ?? '<EOF>';
    if (errors.some((erro) => erro.linha === linha && erro.coluna === coluna
      && erro.lexema === lexema)) return;
    errors.push({
      tipo: 'ERRO_SINTATICO',
      lexema,
      linha,
      coluna,
      encontrado: lexema,
      esperado,
      regra,
      mensagem
    });
  }

  function esperarLexema(lexema, complemento, regra) {
    if (!ehFim() && atual().lexema === lexema) return consumir();
    const encontrado = atual().lexema;
    adicionarErro({
      esperado: [lexema],
      mensagem: `Era esperado '${lexema}'${complemento ? ` ${complemento}` : ''}, mas foi encontrado '${encontrado}'.`,
      regra
    });
    return null;
  }

  function sincronizar() {
    if (errors.length <= sincronizadoAte || errors.length >= MAX_ERRORS) {
      sincronizadoAte = errors.length;
      return;
    }
    while (!ehFim() && atual().lexema !== ';' && atual().lexema !== '}') {
      consumir();
    }
    if (!ehFim() && atual().lexema === ';') consumir();
    sincronizadoAte = errors.length;
  }

  function comRegra(nome, regra, funcao) {
    pilha.push(nome);
    registrar('EXPANDIR', regra, { descricao: `Expandindo ${nome}` });
    const resultado = funcao();
    pilha.pop();
    registrar('REDUZIR', regra, {
      noId: resultado?.id ?? null,
      descricao: `Reduzindo ${nome}`
    });
    return resultado;
  }

  function criarNo({ tipo, rotulo, regra = null, atributos = {}, filhos = [], inicio, fim }) {
    const primeiro = filhos[0];
    const ultimo = filhos.at(-1);
    const inicioReal = inicio ?? {
      linha: primeiro?.linha ?? eof.linha,
      coluna: primeiro?.coluna ?? eof.coluna
    };
    const fimReal = fim ?? {
      linha: ultimo?.fimLinha ?? inicioReal.linha,
      coluna: ultimo?.fimColuna ?? inicioReal.coluna
    };
    return {
      id: `n${proximoId++}`,
      tipo,
      rotulo,
      regra,
      linha: inicioReal.linha,
      coluna: inicioReal.coluna,
      fimLinha: fimReal.linha,
      fimColuna: fimReal.coluna,
      atributos,
      filhos
    };
  }

  function contemErro(no) {
    if (!no || typeof no !== 'object') return false;
    return no.tipo === 'NO_ERRO'
      || (Array.isArray(no.filhos) && no.filhos.some(contemErro));
  }

  function noDeErro(mensagem, token = atual()) {
    return criarNo({
      tipo: 'NO_ERRO',
      rotulo: 'Erro sintático',
      atributos: { mensagem },
      inicio: { linha: token.linha, coluna: token.coluna },
      fim: { linha: token.linha, coluna: token.coluna }
    });
  }

  function noIdentificador(token, regra) {
    return criarNo({
      tipo: 'IDENTIFICADOR',
      rotulo: `Identificador: ${token.lexema}`,
      regra,
      atributos: { nome: token.lexema },
      inicio: { linha: token.linha, coluna: token.coluna },
      fim: fimDoToken(token)
    });
  }

  function esperarIdentificador(regra) {
    if (ehFim()) {
      const mensagem = 'O código terminou antes do identificador.';
      adicionarErro({
        esperado: ['IDENTIFICADOR'], mensagem, token: eof, regra
      });
      return noDeErro(mensagem);
    }

    const token = atual();
    if (token.tipo !== 'IDENTIFICADOR') {
      const mensagem = `Esperava um identificador, mas foi encontrado '${token.lexema}'.`;
      adicionarErro({ esperado: ['IDENTIFICADOR'], mensagem, regra });
      if (token.lexema !== ';' && token.lexema !== '}') consumir();
      return noDeErro(mensagem);
    }

    return noIdentificador(consumir(), regra);
  }

  function chamadaFuncao() {
    const regra = "ChamadaFuncao → IDENTIFICADOR '(' [ Expressao { ',' Expressao } ] ')'";
    return comRegra('ChamadaFuncao', regra, () => {
      const nomeNo = noIdentificador(consumir(), regra);
      const nome = nomeNo.atributos.nome;
      const abertura = esperarLexema('(', 'após o nome da função', regra);
      const filhos = [nomeNo];
      let fechamento = null;

      if (abertura && !ehFim() && atual().lexema !== ')') {
        filhos.push(expressao());
        while (!ehFim() && atual().lexema === ',') {
          consumir();
          if (!ehFim() && atual().lexema === ')') {
            adicionarErro({
              esperado: INICIO_EXPRESSAO,
              mensagem: 'Esperava uma expressão após a vírgula.',
              regra
            });
            break;
          }
          filhos.push(expressao());
        }
      }

      if (abertura) {
        fechamento = esperarLexema(')', 'para fechar a chamada de função', regra);
      }

      const ultimo = filhos.at(-1);
      return criarNo({
        tipo: 'CHAMADA_FUNCAO',
        rotulo: `Chamada de ${nome}`,
        regra,
        atributos: { nome },
        filhos,
        inicio: { linha: nomeNo.linha, coluna: nomeNo.coluna },
        fim: fechamento
          ? fimDoToken(fechamento)
          : { linha: ultimo.fimLinha, coluna: ultimo.fimColuna }
      });
    });
  }

  function primaria() {
    const regra = "Primaria → IDENTIFICADOR | LITERAL | '(' Expressao ')' | ChamadaFuncao";
    return comRegra('Primaria', regra, () => {
      const token = atual();

      if (ehFim()) {
        const mensagem = 'O código terminou antes de uma expressão ser concluída.';
        adicionarErro({
          esperado: INICIO_EXPRESSAO,
          mensagem,
          token: eof,
          regra
        });
        return noDeErro(mensagem);
      }

      if (LITERAL_TIPOS.has(token.tipo)) {
        consumir();
        return criarNo({
          tipo: token.tipo,
          rotulo: `Literal: ${token.lexema}`,
          regra,
          atributos: { valor: token.lexema },
          inicio: { linha: token.linha, coluna: token.coluna },
          fim: fimDoToken(token)
        });
      }

      if (token.tipo === 'IDENTIFICADOR') {
        if (lista[indice + 1]?.lexema === '(') return chamadaFuncao();
        return noIdentificador(consumir(), regra);
      }

      if (token.lexema === '(') {
        consumir();
        const interna = expressao();
        esperarLexema(')', 'para fechar o agrupamento', regra);
        return interna;
      }

      const mensagem = `Esperava um literal, identificador ou '(', mas foi encontrado '${token.lexema}'.`;
      adicionarErro({ esperado: INICIO_EXPRESSAO, mensagem, regra });
      if (![';', '}', '{', ')', ','].includes(token.lexema)) consumir();
      return noDeErro(mensagem);
    });
  }

  function unaria() {
    const regra = "Unaria → ('!' | '-') Unaria | Primaria";
    return comRegra('Unaria', regra, () => {
      const token = atual();
      if (!ehFim() && token.tipo === 'OPERADOR' && (token.lexema === '!' || token.lexema === '-')) {
        const operador = consumir();
        const filho = unaria();
        return criarNo({
          tipo: 'EXPRESSAO_UNARIA',
          rotulo: `Expressão unária: ${operador.lexema}`,
          regra,
          atributos: { operador: operador.lexema },
          filhos: [filho],
          inicio: { linha: operador.linha, coluna: operador.coluna },
          fim: { linha: filho.fimLinha, coluna: filho.fimColuna }
        });
      }
      return primaria();
    });
  }

  function binaria(nome, subNivel, subNome, operadores) {
    const regra = `${nome} → ${subNome} { ${operadores.map((operador) => `'${operador}'`).join(' | ')} ${subNome} }`;
    return comRegra(nome, regra, () => {
      let esquerda = subNivel();
      while (!ehFim() && atual().tipo === 'OPERADOR' && operadores.includes(atual().lexema)) {
        const operador = consumir();
        const direita = subNivel();
        esquerda = criarNo({
          tipo: 'EXPRESSAO_BINARIA',
          rotulo: `Expressão binária: ${operador.lexema}`,
          regra: `${nome} → ${subNome} '${operador.lexema}' ${nome}`,
          atributos: { operador: operador.lexema },
          filhos: [esquerda, direita],
          inicio: { linha: esquerda.linha, coluna: esquerda.coluna },
          fim: { linha: direita.fimLinha, coluna: direita.fimColuna }
        });
      }
      return esquerda;
    });
  }

  function multiplicativa() {
    return binaria('Multiplicativa', unaria, 'Unaria', ['*', '/', '%']);
  }

  function aditiva() {
    return binaria('Aditiva', multiplicativa, 'Multiplicativa', ['+', '-']);
  }

  function relacional() {
    return binaria('Relacional', aditiva, 'Aditiva', ['<', '<=', '>', '>=']);
  }

  function igualdade() {
    return binaria('Igualdade', relacional, 'Relacional', ['==', '!=']);
  }

  function e() {
    return binaria('E', igualdade, 'Igualdade', ['&&']);
  }

  function ou() {
    return binaria('Ou', e, 'E', ['||']);
  }

  function expressao() {
    return comRegra('Expressao', 'Expressao → Ou', () => ou());
  }

  function comandoExpressao() {
    const regra = "Comando → Expressao ';'";
    return comRegra('Comando', regra, () => {
      const expressaoNo = expressao();
      const pontoVirgula = contemErro(expressaoNo)
        ? null
        : esperarLexema(';', 'ao final do comando', regra);
      return criarNo({
        tipo: 'COMANDO_EXPRESSAO',
        rotulo: 'Comando de expressão',
        regra,
        atributos: {},
        filhos: [expressaoNo],
        inicio: { linha: expressaoNo.linha, coluna: expressaoNo.coluna },
        fim: pontoVirgula
          ? fimDoToken(pontoVirgula)
          : { linha: expressaoNo.fimLinha, coluna: expressaoNo.fimColuna }
      });
    });
  }

  function declaracao() {
    const regra = "Declaracao → 'let' ['mut'] IDENTIFICADOR [':' Tipo] ['=' Expressao] ';'";
    return comRegra('Declaracao', regra, () => {
      const inicio = consumir();
      const mutavel = !ehFim() && atual().lexema === 'mut';
      if (mutavel) consumir();

      const nomeNo = esperarIdentificador(regra);
      const nome = nomeNo.atributos?.nome ?? '?';
      const filhos = [nomeNo];

      let tipoDado = null;
      if (!ehFim() && atual().lexema === ':') {
        consumir();
        if (!ehFim() && atual().tipo === 'IDENTIFICADOR') {
          tipoDado = consumir().lexema;
        } else {
          adicionarErro({
            esperado: ['IDENTIFICADOR'],
            mensagem: 'Esperava um tipo após ":", mas não encontrou um identificador.',
            regra
          });
        }
      }

      let inicializador = null;
      if (!ehFim() && atual().lexema === '=') {
        consumir();
        inicializador = expressao();
        filhos.push(inicializador);
      }

      const comErro = contemErro(nomeNo) || (inicializador ? contemErro(inicializador) : false);
      const pontoVirgula = comErro
        ? null
        : esperarLexema(';', 'ao final da declaração', regra);

      const ultimo = filhos.at(-1);
      return criarNo({
        tipo: 'DECLARACAO_VARIAVEL',
        rotulo: `Declaração de ${nome}`,
        regra,
        atributos: { nome, mutavel, tipoDado },
        filhos,
        inicio: { linha: inicio.linha, coluna: inicio.coluna },
        fim: pontoVirgula
          ? fimDoToken(pontoVirgula)
          : { linha: ultimo.fimLinha, coluna: ultimo.fimColuna }
      });
    });
  }

  function atribuicao() {
    const regra = "Atribuicao → IDENTIFICADOR '=' Expressao ';'";
    return comRegra('Atribuicao', regra, () => {
      const nomeNo = esperarIdentificador(regra);
      const nome = nomeNo.atributos?.nome ?? '?';
      const igual = esperarLexema('=', 'após o identificador', regra);
      const valor = igual ? expressao() : noDeErro('Atribuição sem sinal de igual.');
      const comErro = contemErro(nomeNo) || contemErro(valor) || !igual;
      const pontoVirgula = comErro
        ? null
        : esperarLexema(';', 'ao final da atribuição', regra);

      return criarNo({
        tipo: 'ATRIBUICAO',
        rotulo: `Atribuição de ${nome}`,
        regra,
        atributos: { nome },
        filhos: [nomeNo, valor],
        inicio: { linha: nomeNo.linha, coluna: nomeNo.coluna },
        fim: pontoVirgula
          ? fimDoToken(pontoVirgula)
          : { linha: valor.fimLinha, coluna: valor.fimColuna }
      });
    });
  }

  function bloco() {
    const regra = 'Bloco → "{" { Comando } "}"';
    return comRegra('Bloco', regra, () => {
      const abertura = atual().lexema === '{' ? consumir() : null;
      const filhos = [];
      while (!ehFim() && atual().lexema !== '}' && errors.length < MAX_ERRORS) {
        const indiceAntes = indice;
        const errosAntes = errors.length;
        filhos.push(comando({ permiteFuncao: false }));
        if (errors.length > errosAntes) sincronizar();
        if (indice === indiceAntes && !ehFim()) consumir();
      }
      const fechamento = esperarLexema('}', 'para fechar o bloco', regra);
      const ultimo = filhos.at(-1);
      return criarNo({
        tipo: 'BLOCO',
        rotulo: 'Bloco',
        regra,
        filhos,
        inicio: abertura
          ? { linha: abertura.linha, coluna: abertura.coluna }
          : { linha: eof.linha, coluna: eof.coluna },
        fim: fechamento
          ? fimDoToken(fechamento)
          : ultimo
            ? { linha: ultimo.fimLinha, coluna: ultimo.fimColuna }
            : { linha: abertura?.linha ?? eof.linha, coluna: abertura?.coluna ?? eof.coluna }
      });
    });
  }

  function funcao() {
    const regra = 'Funcao → "fn" IDENTIFICADOR "(" ")" Bloco';
    return comRegra('Funcao', regra, () => {
      const inicio = consumir();
      const nomeNo = esperarIdentificador(regra);
      const nome = nomeNo.atributos?.nome ?? '?';
      const abertura = esperarLexema('(', 'após o nome da função', regra);
      let fechamento = null;
      let corpo = null;

      if (abertura) {
        fechamento = esperarLexema(')', 'para fechar os parênteses da função', regra);
      }

      if (!abertura || !fechamento) {
        while (!ehFim() && atual().lexema !== '{' && atual().lexema !== '}') consumir();
      }

      if (!ehFim() && atual().lexema === '{') {
        corpo = bloco();
      } else if (fechamento) {
        adicionarErro({
          esperado: ['{'],
          mensagem: 'Era esperado "{" para iniciar o corpo da função.',
          regra
        });
      }

      const filhos = [nomeNo];
      if (corpo) filhos.push(corpo);
      return criarNo({
        tipo: 'FUNCAO',
        rotulo: `Função ${nome}`,
        regra,
        atributos: { nome },
        filhos,
        inicio: { linha: inicio.linha, coluna: inicio.coluna },
        fim: corpo
          ? { linha: corpo.fimLinha, coluna: corpo.fimColuna }
          : { linha: nomeNo.fimLinha, coluna: nomeNo.fimColuna }
      });
    });
  }

  function se() {
    const regra = "Se → 'if' Expressao Bloco [ 'else' ( Bloco | Se ) ]";
    return comRegra('Se', regra, () => {
      const inicio = consumir();
      const condicao = expressao();
      const corpo = bloco();
      const filhos = [condicao, corpo];
      let possuiSenao = false;

      if (!ehFim() && atual().lexema === 'else') {
        possuiSenao = true;
        consumir();
        if (!ehFim() && atual().lexema === 'if') {
          filhos.push(se());
        } else if (!ehFim() && atual().lexema === '{') {
          filhos.push(bloco());
        } else {
          adicionarErro({
            esperado: ['{', 'if'],
            mensagem: "Esperava '{' ou 'if' após 'else'.",
            regra
          });
        }
      }

      const ultimo = filhos.at(-1);
      return criarNo({
        tipo: 'CONDICIONAL',
        rotulo: possuiSenao ? 'Condicional (if/else)' : 'Condicional (if)',
        regra,
        atributos: { possuiSenao },
        filhos,
        inicio: { linha: inicio.linha, coluna: inicio.coluna },
        fim: { linha: ultimo.fimLinha, coluna: ultimo.fimColuna }
      });
    });
  }

  function enquanto() {
    const regra = "Enquanto → 'while' Expressao Bloco";
    return comRegra('Enquanto', regra, () => {
      const inicio = consumir();
      const condicao = expressao();
      const corpo = bloco();
      return criarNo({
        tipo: 'REPETICAO_WHILE',
        rotulo: 'Repetição (while)',
        regra,
        atributos: {},
        filhos: [condicao, corpo],
        inicio: { linha: inicio.linha, coluna: inicio.coluna },
        fim: { linha: corpo.fimLinha, coluna: corpo.fimColuna }
      });
    });
  }

  function laco() {
    const regra = "Loop → 'loop' Bloco";
    return comRegra('Loop', regra, () => {
      const inicio = consumir();
      const corpo = bloco();
      return criarNo({
        tipo: 'LOOP',
        rotulo: 'Laço infinito (loop)',
        regra,
        atributos: {},
        filhos: [corpo],
        inicio: { linha: inicio.linha, coluna: inicio.coluna },
        fim: { linha: corpo.fimLinha, coluna: corpo.fimColuna }
      });
    });
  }

  function retorno() {
    const regra = "Retorno → 'return' [ Expressao ] ';'";
    return comRegra('Retorno', regra, () => {
      const inicio = consumir();
      const filhos = [];
      if (!ehFim() && ![';', '}'].includes(atual().lexema)) {
        filhos.push(expressao());
      }

      const comErro = filhos.some(contemErro);
      const pontoVirgula = comErro
        ? null
        : esperarLexema(';', 'ao final do retorno', regra);
      const ultimo = filhos.at(-1);

      return criarNo({
        tipo: 'RETORNO',
        rotulo: 'Retorno',
        regra,
        atributos: {},
        filhos,
        inicio: { linha: inicio.linha, coluna: inicio.coluna },
        fim: pontoVirgula
          ? fimDoToken(pontoVirgula)
          : ultimo
            ? { linha: ultimo.fimLinha, coluna: ultimo.fimColuna }
            : fimDoToken(inicio)
      });
    });
  }

  function pularAteFimDoBloco() {
    if (ehFim() || atual().lexema !== '{') return;
    let profundidade = 0;
    while (!ehFim()) {
      const lexema = atual().lexema;
      consumir();
      if (lexema === '{') profundidade += 1;
      if (lexema === '}') {
        profundidade -= 1;
        if (profundidade === 0) return;
      }
    }
  }

  function pularFuncaoAninhada() {
    while (!ehFim() && atual().lexema !== '{' && atual().lexema !== '}') consumir();
    if (!ehFim() && atual().lexema === '{') pularAteFimDoBloco();
  }

  function comando({ permiteFuncao = false } = {}) {
    if (ehFim()) return noDeErro('Comando inexistente');
    const token = atual();
    if (token.lexema === 'let') return declaracao();
    if (token.lexema === 'fn') {
      if (permiteFuncao) return funcao();
      const mensagem = 'Funções só podem ser declaradas no nível superior do programa; dentro de um bloco era esperado um comando.';
      adicionarErro({
        esperado: ['Comando'],
        mensagem,
        token,
        regra: 'Bloco → "{" { Comando } "}"'
      });
      sincronizadoAte = errors.length;
      pularFuncaoAninhada();
      return noDeErro(mensagem, token);
    }
    if (token.lexema === 'if') return se();
    if (token.lexema === 'while') return enquanto();
    if (token.lexema === 'loop') return laco();
    if (token.lexema === 'return') return retorno();
    if (token.lexema === 'else') {
      const mensagem = "Encontrei 'else' sem um 'if' correspondente.";
      adicionarErro({
        esperado: ['if'],
        mensagem,
        regra: "Se → 'if' Expressao Bloco [ 'else' ( Bloco | Se ) ]"
      });
      consumir();
      pularAteFimDoBloco();
      return noDeErro(mensagem, token);
    }
    if (token.tipo === 'IDENTIFICADOR' && lista[indice + 1]?.lexema === '=') {
      return atribuicao();
    }
    return comandoExpressao();
  }

  function programa() {
    const regra = 'Programa = { Funcao | Comando }';
    return comRegra('Programa', regra, () => {
      const filhos = [];
      while (!ehFim() && errors.length < MAX_ERRORS) {
        const indiceAntes = indice;
        const errosAntes = errors.length;
        filhos.push(comando({ permiteFuncao: true }));
        if (errors.length > errosAntes) sincronizar();
        if (indice === indiceAntes && !ehFim()) consumir();
      }
      const inicio = filhos[0]
        ? { linha: filhos[0].linha, coluna: filhos[0].coluna }
        : { linha: eof.linha, coluna: eof.coluna };
      const ultimo = filhos.at(-1);
      return criarNo({
        tipo: 'PROGRAMA',
        rotulo: 'Programa',
        regra,
        filhos,
        inicio,
        fim: ultimo
          ? { linha: ultimo.fimLinha, coluna: ultimo.fimColuna }
          : inicio
      });
    });
  }

  const ast = programa();

  return { ast, errors, steps, stepsTruncado };
}

module.exports = { parse };
