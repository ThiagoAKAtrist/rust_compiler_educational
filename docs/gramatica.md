# Gramática do subconjunto Mini-Rust (Etapa 4)

Este documento é a fonte da verdade da análise sintática do projeto. A
gramática abaixo é coerente com o vocabulário já reconhecido pelo scanner
(`docs/LEXICAL-SCOPE.md`). O parser não reimplementa a tokenização: ele consome
a sequência produzida por `scan()`.

> **Estado da implementação (Meta 3):** o parser implementa todas as regras
> abaixo, inclusive `Se`, `Enquanto`, `Loop`, `Retorno`, `ChamadaFuncao` e
> `else if` encadeado. Funções continuam aceitas sem parâmetros e sem tipo de
> retorno; `for`, `break`, macros e semântica seguem fora do escopo.

## 1. Símbolo inicial, terminais e não terminais

- **Símbolo inicial:** `Programa`.
- **Terminais:** `fn`, `let`, `mut`, `if`, `else`, `while`, `loop`, `return`;
  `true`, `false`; `IDENTIFICADOR`; `LITERAL_INTEIRO`, `LITERAL_REAL`,
  `LITERAL_STRING`, `LITERAL_CHAR`, `LITERAL_BOOLEANO`; operadores
  `+ - * / % = == != < <= > >= && || !`; delimitadores `( ) { } ; , :` e
  `[ ]` (reconhecidos pelo scanner, mas não usados pelas regras abaixo).
- **Não terminais:** `Programa`, `Funcao`, `Bloco`, `Comando`, `Declaracao`,
  `Atribuicao`, `Se`, `Enquanto`, `Loop`, `Retorno`, `Expressao`, `Ou`, `E`,
  `Igualdade`, `Relacional`, `Aditiva`, `Multiplicativa`, `Unaria`, `Primaria`,
  `ChamadaFuncao`, `Tipo`.

## 2. Regras de produção (EBNF)

```text
Programa        = { Funcao | Comando } ;
Funcao          = "fn" IDENTIFICADOR "(" ")" Bloco ;
Bloco           = "{" { Comando } "}" ;
Comando         = Declaracao | Atribuicao | Se | Enquanto | Loop | Retorno
                | Expressao ";" ;
Declaracao      = "let" [ "mut" ] IDENTIFICADOR [ ":" Tipo ] [ "=" Expressao ] ";" ;
Tipo            = IDENTIFICADOR ;
Atribuicao      = IDENTIFICADOR "=" Expressao ";" ;
Se              = "if" Expressao Bloco [ "else" ( Bloco | Se ) ] ;
Enquanto        = "while" Expressao Bloco ;
Loop            = "loop" Bloco ;
Retorno         = "return" [ Expressao ] ";" ;

Expressao       = Ou ;
Ou              = E { "||" E } ;
E               = Igualdade { "&&" Igualdade } ;
Igualdade       = Relacional { ( "==" | "!=" ) Relacional } ;
Relacional      = Aditiva { ( "<" | "<=" | ">" | ">=" ) Aditiva } ;
Aditiva         = Multiplicativa { ( "+" | "-" ) Multiplicativa } ;
Multiplicativa  = Unaria { ( "*" | "/" | "%" ) Unaria } ;
Unaria          = ( "!" | "-" ) Unaria | Primaria ;
Primaria        = IDENTIFICADOR | LITERAL_INTEIRO | LITERAL_REAL
                | LITERAL_STRING | LITERAL_CHAR | LITERAL_BOOLEANO
                | "(" Expressao ")" | ChamadaFuncao ;
ChamadaFuncao   = IDENTIFICADOR "(" [ Expressao { "," Expressao } ] ")" ;
```

A chamada de função simples é permitida em expressões e como comando
(`soma(1, 2);`) desde que seguida de `;`. Argumentos são expressões separadas
por vírgula; macros (`println!`) e parâmetros na declaração de funções não são
reconhecidos. Declarações de função (`fn`) pertencem somente a `Programa`:
`Bloco` aceita apenas `Comando`, então `fn` dentro de um bloco é erro sintático.

## 3. Precedência e associatividade

| Nível | Operadores | Associatividade |
|---|---|---|
| Maior | `!`, `-` unário, `(` `)` | — |
| 2 | `*`, `/`, `%` | esquerda |
| 3 | `+`, `-` | esquerda |
| 4 | `<`, `<=`, `>`, `>=` | esquerda |
| 5 | `==`, `!=` | esquerda |
| 6 | `&&` | esquerda |
| 7 | `||` | esquerda |
| Menor | `=` (apenas em atribuição) | — |

Exemplos:

```text
let resultado = 10 + 5 * 2;   // 10 + (5 * 2) — '*' fica abaixo de '+' na AST
let resultado = 20 - 5 - 3;   // (20 - 5) - 3 — associatividade à esquerda
let resultado = (10 + 5) * 2; // parênteses alteram a árvore
let ativo = !false && true;   // unário antes de '&&'
```

Na Meta 1, as mesmas expressões são testadas como comandos de expressão
(`10 + 5 * 2;`) até que `Declaracao` seja implementada.

## 4. Correspondência terminal ↔ token da Etapa 3

| Terminal da gramática | Categoria retornada por `scan()` |
|---|---|
| `fn`, `let`, `mut`, `if`, `else`, `while`, `loop`, `return` | `PALAVRA_RESERVADA` |
| `true`, `false` | `LITERAL_BOOLEANO` |
| `IDENTIFICADOR` | `IDENTIFICADOR` |
| inteiro / real | `LITERAL_INTEIRO` / `LITERAL_REAL` |
| string / char | `LITERAL_STRING` / `LITERAL_CHAR` |
| `+ - * / % = == != < <= > >= && || !` | `OPERADOR` |
| `( ) { } ; , : [ ]` | `DELIMITADOR` (colchetes são reconhecidos, mas não usados pela gramática sintática) |
| `->`, `break`, `for`, `int`, `float`, macro `!` após identificador | **indisponível** — fora do escopo atual |

Se uma regra precisar de terminal indisponível, o scanner, seus testes e este
documento devem ser atualizados antes do uso da regra.

## 5. Suportado e fora do escopo

**Suportadas nesta etapa:** funções sem parâmetros, blocos, `let`/`let mut` com
tipo opcional e inicialização opcional, atribuição, expressões aritméticas,
relacionais e lógicas, parênteses, `if/else` (inclusive `else if`), `while`,
`loop`, `return` e chamada de função simples (`IDENT "(" [argumentos] ")"`).

**Fora do escopo:** `for`, `break`, parâmetros e tipo de retorno (`->`), tipos
complexos/genéricos, macros (`println!`), `use`/módulos, ownership, lifetimes,
análise semântica e checagem de tipos.

### Adaptação do exemplo do enunciado

O enunciado ilustra com `int resultado = 10 + 5 * 2;` e uma gramática C-like
(`tipo = "int" | "float"`, `if "(" expressao ")"`). O projeto usa Mini-Rust:
`let resultado = 10 + 5 * 2;`, `if condicao { ... }` sem parênteses, e tipos
como `i32` são `IDENTIFICADOR`, não palavra reservada.

## 6. Exemplos válidos e inválidos

**Válidos:**

```text
10 + 5 * 2;
20 - 5 - 3;
(10 + 5) * 2;
!false && true;
let resultado = 10 + 5 * 2;
fn main() { let mut x = 10; x = x - 1; }
fn main() { if x >= 10 { return x; } else { x = x + 1; } }
```

**Inválidos (com erro sintático intencional):**

```text
10 + ;                // operador sem operando
let x = 10 }          // falta ';'
fn main() { let x = 10;   // falta '}'
else { let x = 1; }   // else sem if
let fn = 10;          // palavra reservada como identificador
let x =               // fim inesperado
fn main() { fn inner() {} } // 'fn' aninhado: função só no nível superior
```

## 7. Estratégia e decisões adotadas

O parser é **descendente recursivo**, implementado manualmente em
`backend/parser.js`, sem dependências externas: cada não terminal vira uma
função, o que permite explicar a regra aplicada e registrar passos para a
simulação didática. LL(1) com tabela FIRST/FOLLOW, LR/LALR e geradores
(ANTLR, Lark, PEG.js) foram considerados, mas não adotados por tornarem a
explicação menos legível e acrescentarem etapa de geração ao build Docker.

Decisões do roteiro (`docs/ETAPA4-ROTEIRO.md`): D1 (comandos no topo), D2
(`success` inclui sintaxe), D3 (parser não roda com erro léxico), D4 (nós em
português), D5 (tokens inalterados), D6 (tipo opcional sem checagem), D8 (aba
Tokens padrão), D9 (novos exemplos com teste atualizado), D10 (sintaxe Rust),
D11 (limite de 10.000 caracteres), D12 (múltiplos erros com sincronização) e
D13 (teto de 500 passos) foram adotadas. Na recuperação em modo pânico, após o
primeiro erro de um comando o parser avança até `;` ou `}` — consumindo `;` e
deixando `}` para fechar o bloco — e só então tenta o próximo comando; um
diagnóstico por posição evita repetir a mesma falha, e o total é limitado a 20.
Os passos registrados incluem pilha, regra e referência ao nó, com teto de 500
e `stepsTruncado: true` quando excedido. D7 (`->`, `break`, `for`, parâmetros)
e D14 (IA com Ollama) permanecem adiados.

## 8. Formato da AST e dos erros

Cada nó é serializável e segue o mesmo padrão:

```json
{
  "id": "n0",
  "tipo": "PROGRAMA",
  "rotulo": "Programa",
  "regra": "Programa = { Funcao | Comando }",
  "linha": 1,
  "coluna": 1,
  "fimLinha": 1,
  "fimColuna": 8,
  "atributos": {},
  "filhos": []
}
```

Posições são um-baseadas; `Adicao`, `Multiplicacao`, `Comparacao` e
`OperacaoLogica` do enunciado são representadas por `EXPRESSAO_BINARIA` com
`atributos.operador` e `rotulo` legível. Estruturas de controle usam
`CONDICIONAL` (com `atributos.possuiSenao`), `REPETICAO_WHILE`, `LOOP` e
`RETORNO`; chamadas usam `CHAMADA_FUNCAO` com `atributos.nome`. Erros usam
`tipo: 'ERRO_SINTATICO'`, `linha`, `coluna`, `encontrado`, `esperado`, `regra` e
`mensagem` em português.

## 9. Tokens × árvore de derivação × AST

- **Tokens:** sequência linear reconhecida pelo scanner.
- **Árvore de derivação:** aplicação das regras, com terminais e não terminais;
  é o que os passos do parser mostram durante a simulação.
- **AST:** versão simplificada, sem detalhes gramaticais dispensáveis (por
  exemplo, parênteses não geram nó próprio).

A interface deve identificar qual das duas visões está sendo exibida.
