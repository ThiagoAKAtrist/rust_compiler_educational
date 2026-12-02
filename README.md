# Mini-Rust Compiler Visualizer

> **Software Educacional para o Ensino de Análise Léxica e Sintática de Compiladores**  
> *Projeto desenvolvido para a disciplina de Compiladores.*

---

## 📌 Visão Geral do Projeto

O **Mini-Rust Compiler Visualizer** é uma ferramenta interativa para estudar as
primeiras fases do front-end de um compilador. O usuário escreve ou seleciona um
programa Mini-Rust, envia o código ao backend e acompanha:

- a **análise léxica** (tokens com tipo, lexema, linha e coluna e diagnósticos
  léxicos);
- a **análise sintática** com construção da **AST** (Árvore Sintática Abstrata);
- os **passos do parser** em uma simulação com Play/Pause/Avançar/Voltar;
- o **destaque cruzado** entre um nó da árvore e o trecho correspondente no
  código-fonte.

A análise sintática foi acrescentada de forma **aditiva** às Etapas 1–3: o
scanner, a API e a tabela de tokens continuam com o mesmo contrato básico.

---

## 🎯 Delimitação do Subconjunto da Linguagem (Mini-Rust)

**Linguagem:** Rust (subconjunto didático).

**Suportado:** funções sem parâmetros (`fn main() { ... }`), blocos, `let` e
`let mut` com tipo opcional e inicialização opcional, atribuição, chamada de
função, expressões aritméticas/relacionais/lógicas com parênteses, `if/else`
(inclusive `else if`), `while`, `loop` e `return`.

**Gramática:** a fonte da verdade é [`docs/gramatica.md`](docs/gramatica.md),
com regras EBNF, símbolo inicial, terminais/não terminais, precedência,
associatividade, mapeamento terminal ↔ token, exemplos válidos/inválidos e a
justificativa da estratégia do parser. O escopo léxico está em
[`docs/LEXICAL-SCOPE.md`](docs/LEXICAL-SCOPE.md).

**Fora do escopo:** `for`, `break`, parâmetros e tipo de retorno (`->`), macros
(`println!`), `use`/módulos, ownership/borrowing/lifetimes, checagem de tipos,
análise semântica, tabela de símbolos e geração de código.

### Adaptação do enunciado (C → Rust)

O enunciado da Etapa 4 ilustra a gramática com exemplos em C
(`int resultado = 10 + 5 * 2;`, `if (condicao) {...}`). O projeto mantém a
sintaxe Mini-Rust já usada pelo scanner:

```rust
let resultado = 10 + 5 * 2;
if x >= 10 { return x; } else { x = x + 1; }
```

Tipos como `i32` são `IDENTIFICADOR`, não palavra reservada, e o `if` não usa
parênteses. Nenhuma regra cujo terminal o scanner não produz é aceita
silenciosamente.

---

## 🏗️ Arquitetura do Sistema

* **Frontend:** Vite + HTML5/CSS/JS estático. Editor, abas de resultados,
  visualizador da AST e player do parser.
* **Backend:** Node.js + Express. Valida a entrada, chama `scan()` do
  `backend/lexer.js` e, quando não há erro léxico, chama `parse()` do
  `backend/parser.js`, que consome **os tokens do scanner** e devolve AST,
  erros sintáticos e passos.
* **Orquestração:** Docker Compose (frontend `8080`, backend `5000`, healthcheck
  em `/api/status`).

Fluxo resumido:

```text
código → scan() → tokens/erros léxicos
              ├─ com erro léxico → parser NÃO roda (ast null, steps [])
              └─ sem erro léxico → parse() → AST + syntaxErrors + steps
                                      → resposta HTTP 200 → abas Tokens / AST / Passos
```

---

## 🧪 Exemplos de Programas Disponíveis

O seletor contém seis exemplos de Mini-Rust, carregados no editor e ainda
editáveis antes do envio:

| # | Exemplo | Conteúdo |
|---|---|---|
| 1 | Declaração de variável | `fn main() { let x = 10; }` |
| 2 | Variável mutável | `fn main() { let mut y = 5; y = y + 1; }` |
| 3 | Expressão aritmética | `fn main() { let resultado = 10 + 5 * 2; }` |
| 4 | Condicional `if/else` | `fn main() { let x = 10; if x >= 10 { return x; } else { x = x + 1; } }` |
| 5 | Repetição `while` | `fn main() { let mut contador = 0; while contador < 3 { contador = contador + 1; } }` |
| 6 | Função com retorno | `fn soma() { return 10 + 5; } fn main() { let x = soma(); return x; }` |

Os exemplos são definidos em uma única tabela em `frontend/src/main.js`, usada
tanto para gerar as opções quanto para carregar o código.

---

## ⚙️ Pré-requisitos e Ambiente de Execução

* Linux (Fedora/WSL2 recomendado no Windows) ou macOS
* **Docker Engine** v20.10+ — testado na v29.9.3
* **Docker Compose** v2.0+ — testado na v5.7.1

---

## 🚀 Como Executar o Projeto

Na raiz do repositório:

```bash
docker compose up --build
```

Acesse:

* **Interface Web:** <http://localhost:8080>
* **API (status):** <http://localhost:5000/api/status>

Para executar em segundo plano: `docker compose up -d --build`. Para encerrar:
`docker compose down` (ou `Ctrl + C` se estiver em primeiro plano).

---

## 🔌 Contrato da API

### Requisição

`POST http://localhost:5000/api/analyze`:

```json
{ "code": "fn main() { let x = 10; }" }
```

`code` deve ser string não vazia (após remover espaços) e ter no máximo
**10.000 caracteres**. O texto é enviado e preservado exatamente como digitado.

### Resposta (HTTP 200)

Campos da Etapa 3 preservados + campos da Etapa 4:

```json
{
  "status": "success",
  "message": "Análise léxica e sintática concluída",
  "success": true,
  "tokens": [
    { "tipo": "PALAVRA_RESERVADA", "lexema": "fn", "linha": 1, "coluna": 1 }
  ],
  "errors": [],
  "syntaxErrors": [],
  "ast": { "id": "n0", "tipo": "PROGRAMA", "filhos": [] },
  "steps": [],
  "parserExecutado": true,
  "stepsTruncado": false,
  "lexico": { "sucesso": true, "tokens": [], "erros": [] },
  "sintatico": { "sucesso": true, "ast": {}, "erros": [] },
  "stats": { "lines": 1, "characters": 26 },
  "receivedCode": "fn main() { let x = 10; }"
}
```

| Campo | Significado |
|---|---|
| `tokens`, `errors`, `stats`, `receivedCode` | Contrato da Etapa 3, inalterado; tokens têm exatamente `tipo`, `lexema`, `linha`, `coluna` |
| `syntaxErrors` | Diagnósticos sintáticos com linha, coluna, lexema, encontrado, esperado, regra e mensagem didática |
| `ast` | Árvore sintática abstrata, com `id`, `tipo`, `rotulo`, `regra`, posições início/fim, `atributos` e `filhos` |
| `steps` | Passos determinísticos (`EXPANDIR`, `CONSUMIR`, `REDUZIR`) com pilha, regra, token e `noId` |
| `parserExecutado` | `false` quando há erro léxico (o parser não roda) |
| `stepsTruncado` | `true` quando o limite de 500 passos é atingido |
| `success` | `true` somente quando **não há erros léxicos nem sintáticos** |
| `lexico`, `sintatico` | Visões derivadas dos campos planos, para conveniência didática |

**Decisão sobre erro léxico (D3):** se o scanner encontra qualquer erro léxico,
o parser **não é executado**. Nesse caso `ast: null`, `steps: []`,
`parserExecutado: false` e `sintatico.sucesso: null` (não há verdadeiro/falso
para uma sintaxe que não foi avaliada). Erros léxicos e sintáticos são
apresentados em faixas distintas na interface. Com erro sintático a resposta
continua HTTP 200, `ast: null` e `sintatico.sucesso: false`.

Na interface, cada faixa de erro inclui uma explicação curta do conceito:
erros léxicos explicam por que o scanner rejeitou a sequência e por que o
parser não roda; erros sintáticos explicam que os tokens são válidos, mas a
ordem ou a combinação não forma uma construção da gramática. Falhas de
validação, de comunicação e de resposta do servidor também recebem uma
orientação objetiva ao lado da mensagem específica.

### Erros de entrada (HTTP 400)

| Situação | Resposta |
|---|---|
| `code` ausente, vazio ou só espaços | `{ "message": "Código não fornecido ou inválido" }` |
| Mais de 10.000 caracteres | `{ "message": "Código excede o limite de 10000 caracteres" }` |
| Corpo sem JSON válido | `{ "message": "A requisição deve conter um JSON válido" }` |

Falhas internas não expõem detalhes: retornam
`{ "message": "Não foi possível processar a solicitação" }` com HTTP 500.

### Exemplos de saída

**Erro léxico** (`let x = @;`):

```json
{
  "success": false,
  "errors": [{ "tipo": "ERRO_LEXICO", "lexema": "@", "linha": 1, "coluna": 9 }],
  "syntaxErrors": [],
  "ast": null,
  "parserExecutado": false,
  "sintatico": { "sucesso": null }
}
```

**Erro sintático** (`let x = 10 }`):

```json
{
  "success": false,
  "errors": [],
  "syntaxErrors": [{
    "tipo": "ERRO_SINTATICO",
    "linha": 1,
    "coluna": 12,
    "encontrado": "}",
    "esperado": [";"],
    "regra": "Declaracao → 'let' IDENTIFICADOR [':' Tipo] ['=' Expressao] ';'",
    "mensagem": "Era esperado ';' ao final da declaração, mas foi encontrado '}'."
  }],
  "ast": null,
  "parserExecutado": true,
  "sintatico": { "sucesso": false }
}
```

---

## 🧠 Implementação do scanner e do parser

**Scanner** (`backend/lexer.js`): percorre o texto, aplica o maior lexema
possível, mantém linha/coluna, ignora espaços e comentários e acumula erros
léxicos sem interromper a leitura.

**Parser** (`backend/parser.js`): **descendente recursivo instrumentado**, em
JavaScript puro, sem dependências de build. Cada não terminal vira uma função
legível (`programa()`, `declaracao()`, `aditiva()`, ...), o que facilita a
explicação em aula e permite registrar os passos da simulação. Alternativas
como LL(1) com tabela FIRST/FOLLOW, LR/LALR e geradores (ANTLR, PEG.js,
Tree-sitter) foram consideradas e preteridas por exigirem etapa de geração ou
por produzirem artefatos menos transparentes para o estudante. O parser não
reimplementa a tokenização: recebe `tokens` de `scan()`.

A recuperação de erros usa **múltiplos diagnósticos** em modo pânico, com
sincronização em `;` e `}`, limites de 20 erros e 500 passos, evitando cascata.
As mesmas decisões e equivalências de nomes dos nós estão em
[`docs/gramatica.md`](docs/gramatica.md).

---

## 🌳 AST e visualização

Cada nó da AST contém `id` determinístico (`n0`, `n1`, ...), `tipo`, `rotulo`,
`regra`, posição início/fim, `atributos` e `filhos`. Tipos como
`EXPRESSAO_BINARIA` com `atributos.operador` representam as operações de
soma/multiplicação/comparação do enunciado. A AST é uma versão simplificada da
árvore de derivação: os passos em `steps` mostram a construção/derivação, e as
duas ideias são explicadas na interface.

A interface organiza o resultado em três abas:

* **Tokens** (padrão): tabela, sequência linear e contagem por categoria.
* **AST:** visualização gráfica (SVG com forma/cor por categoria, arestas,
  rótulos, regras e ids) e textual indentada; colapso individual, expandir/recolher
  tudo, pan/zoom, filtro por tipo, exportação JSON, explicação por categoria e
  destaque do trecho no código com retorno ao nó e seleção no editor.
* **Passos:** player determinístico com Reiniciar/Voltar/Play-Pause/Avançar,
  atalhos de teclado (Espaço, setas), progresso, pilha, regra, token atual e
  seleção do nó correspondente na AST.

Todo texto dinâmico é escapado, e a interface também impõe o limite de 10.000
caracteres antes de enviar a requisição.

### Acessibilidade

* O resultado da análise e os erros são anunciados por uma região
  `role="status"`/`aria-live="polite"`, sem duplicar o conteúdo visual.
* A área de resultado é uma região focável (`role="region"`, `aria-label` e
  `tabindex="0"`) para permitir rolagem por teclado.
* Botões, abas, seletores, editor, accordions e nós da AST têm indicador de foco
  visível e consistente.
* Os textos e as cores semânticas mantêm contraste mínimo WCAG AA; os limites
  dos controles usam `--border-control` para atingir 3:1 contra o painel.
* Abas usam ARIA, accordions usam `<details>` nativo, a tabela de tokens tem
  `caption` e a AST gráfica possui alternativa textual.

---

## ✅ Testes, resultados e limitações

### Comandos de teste

```bash
# na raiz do repositório (oficial, registra um resumo em docs/test-results.jsonl)
npm run test:record

# suítes individualmente
npm --prefix frontend test -- --run
npm --prefix backend test
node --test backend/parser.test.js
npm --prefix frontend run build

# verificação de Docker
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail=50
docker compose down
```

### Resultado registrado

Última execução: **69 testes frontend** e **68 testes backend** aprovados, build
de produção concluído, validação Docker aprovada (frontend HTTP 200, backend
`healthy`, `/api/analyze` válido/léxico/sintático/inválido/acima do limite, logs
sem erros) e `git diff --check` sem problemas. Detalhes e histórico em
[`docs/TEST-RESULTS.md`](docs/TEST-RESULTS.md) e
[`docs/test-results.jsonl`](docs/test-results.jsonl).

Os casos de teste planejados e seus estados estão em
[`docs/casos-de-teste.md`](docs/casos-de-teste.md); os registros para o artigo
(Materiais e Métodos, relacionamento com trabalhos anteriores e critérios de
avaliação) estão em [`docs/ARTIGO.md`](docs/ARTIGO.md).

### Limitações conhecidas

- O parser aceita apenas o subconjunto documentado; não há análise semântica,
  checagem de tipos, tabela de símbolos nem geração de código.
- `for`, `break`, parâmetros de função, tipo de retorno (`->`) e macros não são
  reconhecidos.
- A simulação mostra a sequência de passos pré-computada pelo backend; ela não
  é uma animação AFD/AFND nem reexecuta o parser no navegador.
- Não há teste end-to-end em navegador real dentro dos contêineres; a validação
  Docker cobre inicialização, endpoints e logs.
- O histórico JSONL mantém somente os 50 registros mais recentes.

### Relação com a Etapa 5

Esta etapa termina na AST e na apresentação didática. A **Etapa 5 (análise
semântica)** ainda não foi iniciada: identificadores declarados, tipos, escopos
e regras de mutabilidade não são verificados. O fluxograma
([`docs/FLUXOGRAMA.md`](docs/FLUXOGRAMA.md),
[`docs/FLUXOGRAMA.tex`](docs/FLUXOGRAMA.tex)) deixa essa continuação explícita.

---

## 🛑 Comandos de Encerramento

* `Ctrl + C` no terminal que executa o Compose em primeiro plano; ou
* `docker compose down` para parar e remover contêineres/rede;
* `docker ps` para conferir se restou algum contêiner ativo.
