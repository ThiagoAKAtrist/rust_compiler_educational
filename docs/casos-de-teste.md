# Casos de teste

Este documento registra os casos definidos para o Mini-Rust Compiler
Visualizer e seus estados após a **Etapa 4 (análise sintática e AST)**. Os casos
das Etapas 1–3 permanecem cobertos; os casos sintáticos antes pendentes foram
implementados e automatizados.

## Convenções

| Estado | Significado |
|---|---|
| Aprovado | O caso está automatizado e passou na execução registrada |
| Parcial | Parte do caso é suportada; o restante depende de recurso fora do escopo (D7/D10) |
| Pendente | O recurso necessário ainda não foi implementado (Etapa 5 ou diferencial opcional) |
| Não aplicável | O caso depende de recurso explicitamente fora do escopo |

Cada registro de execução deve indicar entrada, resultado esperado, resultado
observado, status, defeito identificado e correção realizada. O histórico
compacto dessas execuções fica em `docs/test-results.jsonl`.

## Casos válidos

| ID | Categoria | Entrada ou descrição | Resultado esperado | Estado |
|---|---|---|---|---|
| CV-01 | Declaração com inicialização | `fn main() { let x = 10; }` | Tokens corretos, AST com declaração, sem erros | Aprovado |
| CV-02 | Declaração mutável | `fn main() { let mut y = 5; y = y + 1; }` | `mut`, atribuição e expressão reconhecidos na AST | Aprovado |
| CV-03 | Expressão aritmética | `10 + 5 * 2` | `*` abaixo de `+` na AST (precedência) | Aprovado |
| CV-04 | Expressão com parênteses | `(10 + 5) * 2` | Parênteses alteram a árvore | Aprovado |
| CV-05 | Expressão relacional | `resultado >= 10` | Nó binário com operador `>=` | Aprovado |
| CV-06 | Expressão lógica | `a && b`, `!false`, `true \|\| false` | Precedência de `!`, `&&` e `\|\|` na AST | Aprovado |
| CV-07 | Condicional | `if resultado >= 10 { resultado = resultado - 1; }` | Nó `CONDICIONAL` com teste e bloco | Aprovado |
| CV-08 | `if/else` e `else if` | `if ativo { let x = 1; } else { let x = 2; }` | Ramificação representada na AST | Aprovado |
| CV-09 | Repetição `while` | `while x < 10 { x = x + 1; }` | Nó `REPETICAO_WHILE` | Aprovado |
| CV-10 | Repetição `loop` | `loop { return 1; }` | Nó `LOOP`; `break` continua fora do escopo (D7) | Parcial |
| CV-11 | Blocos aninhados | `fn main() { if true { let x = 1; } }` | Hierarquia de blocos na AST | Aprovado |
| CV-12 | Função com parâmetros | `fn soma(a: i32, b: i32) -> i32 { return a + b; }` | `->` e parâmetros ainda não suportados | Não aplicável |
| CV-13 | Múltiplas construções | Programa com declarações, atribuição e expressões | Tokens, AST e passos consistentes | Aprovado |
| CV-14 | Chamada de função | `fn soma() { return 1; } fn main() { let x = soma(); }` | Nó `CHAMADA_FUNCAO` com o identificador | Aprovado |
| CV-15 | Declaração sem inicializador | `let x;` | Aceita pela gramática didática, sem checagem semântica | Aprovado |
| CV-16 | Tipo opcional | `let x: i32 = 42;` | `i32` tratado como identificador (D6/D10) | Aprovado |

`for`, `break`, parâmetros de função, tipo de retorno e macros não devem ser
considerados aprovados até que scanner, gramática, documentação e testes sejam
estendidos (D7/D10).

## Casos inválidos: erros léxicos

| ID | Entrada ou descrição | Resultado esperado | Estado |
|---|---|---|---|
| CL-01 | `let x = @;` | `ERRO_LEXICO` para `@` com linha/coluna; parser não roda | Aprovado |
| CL-02 | `let x = #;` | Erro acumulado, tokenização continua | Aprovado |
| CL-03 | `let x = 5.;` | Erro para literal real malformado | Aprovado |
| CL-04 | `let x = 1.2.3;` | Erro para literal numérico malformado | Aprovado |
| CL-05 | `let x = .5;` | Erro para literal iniciado por ponto | Aprovado |
| CL-06 | `/* comentário sem fim` | Erro de comentário de bloco não fechado | Aprovado |
| CL-07 | `let texto = "sem fim;` | Erro de string não fechada | Aprovado |
| CL-08 | `let c = 'ab';` | Erro: literal de caractere com mais de um caractere | Aprovado |
| CL-09 | `let x = "\q";` | Erro de sequência de escape não suportada | Aprovado |
| CL-10 | `let x = @; let y = 10;` | Erro em `@` não impede os tokens seguintes | Aprovado |

Com erro léxico, `success: false`, `ast: null`, `steps: []`,
`parserExecutado: false` e `sintatico.sucesso: null` (D3).

## Casos inválidos: erros sintáticos

| ID | Entrada ou descrição | Resultado esperado | Estado |
|---|---|---|---|
| CS-01 | `fn main() { let x = 10 }` | Erro indicando `;` esperado | Aprovado |
| CS-02 | `fn main() { let x = 10;` | Erro de `}` não encontrado | Aprovado |
| CS-03 | `fn main() { (10 + ); }` | Erro para expressão sem operando após `+` | Aprovado |
| CS-04 | `else { let x = 1; }` | Erro para `else` sem `if`, sem cascata | Aprovado |
| CS-05 | `let x = 10 + * 2;` | Erro para operadores consecutivos | Aprovado |
| CS-06 | `let fn = 10;` | Erro: palavra reservada onde se esperava identificador | Aprovado |
| CS-07 | `fn main() { let x =` | Erro de fim inesperado (`<EOF>`) | Aprovado |
| CS-08 | `fn main( { let x = 1; }` | Erro por parêntese de função incompleto | Aprovado |
| CS-09 | `if true { let x = 1;` | Erro por bloco não fechado | Aprovado |

Todos retornam HTTP 200, mensagem didática com linha/coluna/regra violada e sem
stack trace. A recuperação sincroniza em `;`/`}` para permitir múltiplos
diagnósticos (D12).

## Casos inválidos: erros semânticos

Fora da Etapa 4; aplicáveis somente à Etapa 5.

| ID | Entrada ou descrição | Resultado esperado futuro | Estado |
|---|---|---|---|
| CSE-01 | `let x = y + 1;` sem declaração de `y` | Identificador não declarado | Pendente |
| CSE-02 | Atribuição de tipo incompatível | Incompatibilidade de tipos | Pendente |
| CSE-03 | Declaração repetida no mesmo escopo | Redeclaração de identificador | Pendente |
| CSE-04 | Uso de variável fora do escopo | Identificador fora de escopo | Pendente |
| CSE-05 | Inicialização incompatível no `let` | Incompatibilidade de tipos | Pendente |

Mutabilidade, ownership/borrowing/lifetimes e inferência avançada não são
verificações desta etapa.

## Casos de borda

| ID | Entrada ou descrição | Resultado esperado | Estado |
|---|---|---|---|
| CB-01 | Campo `code` vazio | HTTP 400 e mensagem solicitando código válido | Aprovado |
| CB-02 | Código com espaços ou tabulações | HTTP 400 no backend e bloqueio no frontend | Aprovado |
| CB-03 | Apenas comentário de linha | Sem tokens, sem erros, AST vazia | Aprovado |
| CB-04 | Apenas comentário de bloco fechado | Sem tokens, sem erros, AST vazia | Aprovado |
| CB-05 | `let x = 1;` | Um comando, AST e passos coerentes | Aprovado |
| CB-06 | Construções profundamente aninhadas | Parser completa ou sinaliza `stepsTruncado` no teto de 500 | Aprovado |
| CB-07 | Entrada com 10.001 caracteres | HTTP 400, mensagem de limite; 10.000 é aceito | Aprovado |
| CB-08 | Erro léxico seguido de código válido | Erros acumulados; tokens seguintes preservados | Aprovado |
| CB-09 | Caracteres Unicode em identificador | Erros léxicos individuais conforme o escopo | Aprovado |
| CB-10 | Falha de comunicação com o backend | Mensagem genérica de conexão no frontend | Aprovado |
| CB-11 | Resposta JSON malformada | Mensagem segura, sem detalhes internos | Aprovado |
| CB-12 | Mais de 20 erros sintáticos | Diagnósticos limitados a 20 | Aprovado |
| CB-13 | `syntaxErrors` com `steps` acima de 500 | `stepsTruncado: true` no contrato | Aprovado |

## Modelo de registro dos casos

| ID | Categoria | Entrada ou descrição | Resultado esperado | Análise |
|---|---|---|---|---|
| CT-01 | Código válido | Programa com declarações, atribuições e expressões | Tokens e AST válidos, sem erros | Léxica e sintática |
| CT-02 | Erro léxico | Caractere não reconhecido | Erro com posição; parser não roda | Léxica |
| CT-03 | Erro sintático | Estrutura incompleta | Erro com localização e regra | Sintática |
| CT-04 | Erro semântico | Variável não declarada | Mensagem semântica | Semântica (Etapa 5) |
| CT-05 | Erro semântico | Atribuição incompatível | Mensagem de tipo | Semântica (Etapa 5) |
| CT-06 | Entrada vazia | Campo de código vazio | Mensagem solicitando código válido | Validação |
| CT-07 | Entrada extensa | Código acima de 10.000 caracteres | Mensagem de limite | Validação |
| CT-08 | Exemplo pronto | Exemplo fornecido pela interface | Resultado consistente com o esperado | Fluxo completo |

CT-01/02/03/06/07/08: **Aprovado**. CT-04/05: **Pendente**.

## Exemplos prontos da interface

| ID | Entrada carregada | Resultado esperado |
|---|---|---|
| CE-01 | Exemplo 1 | Tokens e AST de declaração |
| CE-02 | Exemplo 2 | `let mut`, atribuição e expressão na AST |
| CE-03 | Exemplo 3 | Subárvore de `10 + 5 * 2` com precedência correta |
| CE-04 | Exemplo 4 | Nós `CONDICIONAL`, bloco e `RETORNO` |
| CE-05 | Exemplo 5 | Nó `REPETICAO_WHILE` com atribuição interna |
| CE-06 | Exemplo 6 | Duas funções e `CHAMADA_FUNCAO` |

Todos **Aprovado** (D9: o teste de contagem de opções foi ajustado de 4 para 7
opções, incluindo o placeholder).

## Interface, consistência e acessibilidade

| ID | Descrição | Estado |
|---|---|---|
| CI-01 | Aba Tokens é a padrão; AST e Passos abrem sob demanda | Aprovado |
| CI-02 | AST gráfica e textual com rótulos, regras, ids e formas/cores | Aprovado |
| CI-03 | Colapso individual, expandir/recolher tudo, pan e zoom | Aprovado |
| CI-04 | Filtro por tipo de nó nas duas visualizações | Aprovado |
| CI-05 | Exportação da AST em JSON | Aprovado |
| CI-06 | Destaque cruzado nó ↔ trecho do código e seleção no editor | Aprovado |
| CI-07 | Player Play/Pause/Step/Back/Reset, limites e atalhos | Aprovado |
| CI-08 | Nó do passo selecionado na AST, reabrindo ancestrais | Aprovado |
| CI-09 | Erros léxicos e sintáticos visualmente distintos | Aprovado |
| CI-10 | Texto dinâmico escapado; payload ausente/malformado não quebra a interface | Aprovado |
| CI-11 | Navegação por teclado entre nós e foco visível nos controles | Aprovado |
| CI-12 | Tokens da tabela = tokens consumidos; posições da AST = posições da tabela | Aprovado |

## Cobertura registrada no repositório

- `backend/lexer.test.js` — léxico, posições, comentários e caracteres inválidos.
- `backend/parser.test.js` — gramática, AST, precedência, aninhamento, rejeição
  de `fn` dentro de bloco, erros CS-01…CS-09, EOF, limites de erros/passos e
  integração com `scan()`.
- `backend/server.test.js` — contrato, limites, agregados e regressão da Etapa 3.
- `frontend/src/main.test.js` — exemplos, abas, payloads parciais, limites e
  integração do destaque com o editor.
- `frontend/src/ast-view.test.js` — AST gráfica/textual, ferramentas e
  acessibilidade.
- `frontend/src/parser-player.test.js` — player determinístico e integração.
- `docs/TEST-RESULTS.md` e `docs/test-results.jsonl` — execuções e resultados.

Última execução registrada: **69 testes frontend** e **68 testes backend**
aprovados, build concluído e validação Docker aprovada. Ainda não há testes
end-to-end em navegador real dentro dos contêineres.
