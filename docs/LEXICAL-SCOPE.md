# Subconjunto léxico do Mini-Rust

Este documento define o vocabulário reconhecido pelo analisador léxico do
projeto na terceira etapa. O objetivo é manter um subconjunto pequeno,
didático e suficiente para demonstrar a tokenização de declarações, expressões
e estruturas de controle. O scanner reconhece tokens; ele não verifica se a
sequência forma um programa sintaticamente correto.

## Categorias e lexemas suportados

| Categoria | Lexemas ou regra | Exemplos |
|---|---|---|
| Palavras reservadas | `fn`, `let`, `mut`, `if`, `else`, `while`, `loop`, `return` | `fn`, `let mut`, `if` |
| Literais booleanos | `true`, `false` | `let ativo = true;` |
| Identificadores | `[A-Za-z_][A-Za-z0-9_]*` | `numero`, `_contador`, `valor2` |
| Literais inteiros | `0` ou um conjunto de dígitos decimais | `0`, `10`, `42` |
| Literais reais | dígitos decimais com um ponto e dígitos após o ponto | `3.14`, `0.5` |
| Literais de string | texto entre aspas duplas; suporta `\\`, `\"` e `\n` | `"Mini-Rust"` |
| Literais de caractere | um caractere entre aspas simples; suporta `\\`, `\'` e `\n` | `'x'`, `'\n'` |
| Operadores aritméticos | `+`, `-`, `*`, `/`, `%` | `a + b`, `n % 2` |
| Operadores relacionais | `==`, `!=`, `<`, `<=`, `>`, `>=` | `a >= b` |
| Operadores lógicos | `&&`, `||`, `!` | `a && !b` |
| Operadores de atribuição | `=` | `resultado = 10` |
| Delimitadores | `(`, `)`, `{`, `}`, `[`, `]`, `;`, `,`, `:` | `fn main() { ... }` |

Nesta etapa, sequências compostas (`==`, `!=`, `<=`, `>=`, `&&` e `||`) devem
ser reconhecidas como um único operador, e não como dois tokens menores. O
scanner deve aplicar a regra do maior lexema possível antes de classificar o
token.

## Regras de identificação

- O scanner percorre o código da esquerda para a direita.
- Um identificador começa por uma letra ASCII ou `_` e pode continuar com
  letras ASCII, dígitos ou `_`.
- Depois de reconhecer uma palavra completa, o scanner verifica se ela é uma
  palavra reservada ou um literal booleano; caso contrário, classifica-a como
  `IDENTIFICADOR`.
- O subconjunto usa identificadores ASCII para manter a regra simples e
  previsível. Identificadores Unicode não fazem parte do escopo atual.
- Números são reconhecidos sem sinal. O sinal `-` é um operador separado; por
  exemplo, `-10` resulta em `OPERADOR(-)` e `LITERAL_INTEIRO(10)`.
- Um número com ponto deve possuir dígitos antes e depois do ponto. Formas
  como `.5`, `5.` e `1.2.3` não pertencem ao subconjunto.

## Comentários e espaços em branco

| Elemento | Tratamento |
|---|---|
| Espaço, tabulação, `\r` e `\n` | Ignorados e não geram tokens; linhas e colunas devem continuar sendo atualizadas. |
| `//` | Inicia comentário de linha, ignorado até `\n` ou o fim do arquivo. |
| `/* ... */` | Comentário de bloco, ignorado até `*/`, podendo atravessar linhas. |

Comentários não são retornados como tokens. Um comentário de bloco sem
`*/` é um erro léxico localizado no início do comentário.

## Strings e caracteres

Strings usam aspas duplas e caracteres usam aspas simples. Os escapes
suportados são `\\`, `\"`, `\'` e `\n`, conforme a categoria. Uma string ou
caractere sem delimitador de fechamento, com escape incompleto ou com mais de
um caractere não escapado em um literal de caractere deve gerar erro léxico.

## Caracteres não reconhecidos e sequências inválidas

Caracteres fora das categorias acima, como `@`, `$` e `?`, não devem quebrar a
aplicação nem ser silenciosamente descartados. O scanner deve produzir um erro
léxico contendo, no mínimo, a categoria `ERRO_LEXICO`, o lexema ou caractere
problemático, a linha, a coluna e uma mensagem didática. Exemplo:

```json
{
  "tipo": "ERRO_LEXICO",
  "lexema": "@",
  "linha": 2,
  "coluna": 10,
  "mensagem": "Caractere não reconhecido: '@'"
}
```

Após reportar o erro, o scanner deve avançar o suficiente para continuar a
tokenização e relatar outros problemas do mesmo código. Entradas vazias,
compostas apenas por espaços ou apenas por comentários não possuem tokens,
mas não são erros léxicos por si só.

## Fora do escopo atual

Não serão reconhecidos nesta etapa: módulos e `use`, macros como `println!`,
referências (`&`), operadores compostos de atribuição (`+=`, `-=`, entre
outros), operadores de intervalo, tipos complexos, lifetimes, generics,
atributos e a totalidade da gramática oficial de Rust. Esses recursos podem
ser adicionados em etapas futuras, mediante atualização deste documento e dos
testes do scanner.
