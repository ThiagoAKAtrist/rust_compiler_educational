# Registro de resultados dos testes

Este arquivo registra as verificações automatizadas executadas durante as
etapas 2 e 3 e durante a Etapa 4 (Metas 1–9) do Mini-Rust Compiler Visualizer.
Os resultados abaixo refletem as execuções realizadas em 27/10/2026, 24/11/2026
e 01/12/2026.

## Registro automático

O comando oficial para executar e registrar as verificações é:

```bash
npm run test:record
```

O script executa os testes do frontend, os testes do backend e o build de
produção. Cada execução acrescenta um único registro compacto em
`docs/test-results.jsonl`. Para evitar crescimento ilimitado, somente os 50
registros mais recentes são mantidos; a saída completa dos processos não é
armazenada. Este arquivo Markdown resume a execução mais recente e explica a
cobertura; o JSONL é a fonte do histórico.

## Execução mais recente

| Data | Funcionalidade ou módulo | Tipo de teste | Comando | Resultado |
|---|---|---|---|---|
| 01/12/2026 | Acessibilidade: anúncio de resultados/erros via `aria-live`, contraste AA e foco visível | Testes de interface e de CSS (Vitest + Testing Library) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record`; `git diff --check` | **74 testes frontend aprovados; 68 testes backend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; `git diff --check` limpo.** Cobertura: região viva `role="status"`/`aria-live="polite"`/`aria-atomic` anuncia sucesso, erros léxicos/sintáticos, falhas de entrada e de comunicação; área de resultado focável (`role="region"`, `aria-label`, `tabindex="0"`); cálculo de contraste WCAG para textos, cores semânticas, erro sobre `--error-bg` e limite de controles; `--error` ajustado para `#f87171` e `--border-control` para `#64748b`; foco global e específico com contorno de 2px, incluindo SVG da AST com traço de 4px |
| 01/12/2026 | Explicações didáticas nas caixas de erro léxico, sintático, de validação e de comunicação | Testes de interface (Vitest + Testing Library) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record`; `git diff --check` | **69 testes frontend aprovados; 68 testes backend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; `git diff --check` limpo.** Cobertura: explicação conceitual curta dentro das faixas de erro léxico e sintático, mantendo mensagem específica, linha/coluna e regra violada; erros de entrada vazia, excesso de caracteres, resposta malformada, falha do servidor e indisponibilidade de rede recebem uma orientação objetiva ao lado da mensagem |
| 01/12/2026 | Explicações didáticas em accordions nas abas Tokens e AST | Testes de interface (Vitest + Testing Library) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record`; `git diff --check` | **69 testes frontend aprovados; 68 testes backend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; `git diff --check` limpo.** Cobertura: accordions nativos `<details>` fechados por padrão, com resumo visível e conteúdo didático sobre token/lexema/tipo/posição e sobre raiz/nós/regras/precedência da AST; navegação por teclado e foco herdados do elemento nativo |
| 01/12/2026 | Barra de rolagem personalizada em todas as áreas roláveis | Testes de CSS (Vitest) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record`; `git diff --check` | **69 testes frontend aprovados; 68 testes backend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; `git diff --check` limpo.** A barra fina de 6px com trilho transparente, sem setas e polegar `var(--border)` (hover `var(--accent)`) agora cobre `.output-area`, `.token-table-wrapper`, `.source-snapshot`, `.ast-code` e `.code-input`; o Firefox recebe `scrollbar-width: thin` e `scrollbar-color`; o visualizador da AST permanece sem barras por usar pan/zoom |
| 24/11/2026 | Alinhamento parser↔gramática: rejeição de `fn` aninhado e documentação atualizada | Testes unitários do parser + verificações oficiais registradas | `npm --prefix backend test`; `npm --prefix frontend test -- --run`; `npm --prefix frontend run build`; `npm run test:record`; `git diff --check` | **1 teste novo aprovado (68 no backend); 69 testes frontend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; `git diff --check` limpo.** Cobertura: `fn` dentro de bloco gera erro didático com localização, regra `Bloco → "{" { Comando } "}"`, `esperado: ['Comando']`, ignora o corpo da função aninhada e preserva os comandos seguintes; gramática canônica e roteiro agora deixam explícito que funções só existem no nível superior, incluem `[ ]` como delimitadores reconhecidos e `ChamadaFuncao`; contagens atualizadas para 69/68 em README, artigo, casos de teste e roteiro |
| 24/11/2026 | Layout mobile: margens laterais, blocos e contenção do overflow da AST | Testes de CSS (Vitest) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record`; `git diff --check` | **1 teste novo aprovado (69 no frontend); 67 testes backend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; `git diff --check` limpo.** Cobertura: `#app` sem padding lateral no mobile, `.panel` com `padding: 8px`, `grid-template-columns: minmax(0, 1fr)`, `body` com `overflow-x: hidden`/`overflow-y: auto`, `.ast-controls` com `flex-wrap: wrap` e `.panel` com `min-width: 0` para a AST não alargar a página |
| 24/11/2026 | Proporção 40%/60% dos painéis e redução da margem interna | Testes de CSS (Vitest) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record`; `git diff --check` | **2 testes novos aprovados (68 no frontend); 67 testes backend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; `git diff --check` limpo.** Cobertura: `.main` com `grid-template-columns: minmax(0, 2fr) minmax(0, 3fr)` (40% entrada / 60% resultado) e `.panel` com `padding: 10px` |
| 24/11/2026 | Barras de rolagem personalizadas no resultado e ocultas no visualizador da AST | Testes de CSS (Vitest) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record`; `git diff --check` | **3 testes novos aprovados (66 no frontend); 67 testes backend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; `git diff --check` limpo.** Cobertura: `.ast-svg-wrapper` e `.ast-textual` com `scrollbar-width: none` e `::-webkit-scrollbar { display: none }`; `.output-area` e `.token-table-wrapper` com barra fina de 6px, trilho transparente, botões escondidos e polegar `var(--border)` (hover `var(--accent)`); regra `@supports not selector(::-webkit-scrollbar)` para o Firefox |
| 24/11/2026 | Correção do pan e do corte de nós na visualização gráfica da AST | Testes de interface (Vitest + Testing Library) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record`; `git diff --check` | **2 testes novos aprovados (63 no frontend); 67 testes backend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; `git diff --check` limpo.** Cobertura: `viewBox` calculado a partir dos limites reais dos nós com padding (raiz e nós recolhidos não são mais cortados), SVG dimensionado por `width`/`height` para permitir rolagem, zoom redimensionando o diagrama, pan com `mousemove`/`mouseup` no documento, cursor `grab`/`grabbing` e supressão do recolhimento acidental ao arrastar |
| 24/11/2026 | Refinamento de espaçamento e largura do resultado da análise | Testes de CSS (Vitest) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record`; `git diff --check` | **3 testes novos aprovados (61 no frontend); 67 testes backend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; `git diff --check` limpo.** Cobertura: `#app` alargado para 1400px, `white-space: normal` no `.output-area` (evita linhas em branco geradas pelos templates), padding e margens reduzidos no painel, na caixa de erros sintáticos e nas abas, e preservação de `pre-wrap` nas mensagens simples |
| 24/11/2026 | Ajuste de interface: rolagem interna apenas na área de resultado da análise | Testes de CSS/DOM (Vitest) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record`; `git diff --check` | **4 testes novos aprovados (58 no frontend); 67 testes backend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; `git diff --check` limpo.** Cobertura: página fixa na viewport (`height: 100dvh`, `overflow: hidden`), painéis e editor sem altura mínima expansiva, `grid-template-rows: minmax(0, 1fr)` em `.main`, `overflow: auto` somente em `.output-area`, cabeçalho/rodapé com `flex-shrink: 0` e regressão mobile que devolve a rolagem à página quando os painéis são empilhados |
| 24/11/2026 | Documentação final, artigo e validação Docker (Etapa 4, Meta 9) | Testes automatizados, validação de implantação e verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record`; `docker compose config --quiet`; `docker compose up -d --build`; `docker compose ps`; `curl`; `docker compose logs --tail=50`; `docker compose down`; `git diff --check` | **54 testes frontend e 67 backend aprovados; build concluído; 3 verificações oficiais aprovadas e 0 falhas; Docker aprovado (backend `healthy`, frontend HTTP 200, `/api/analyze` válido/léxico/sintático/inválido/acima do limite, logs sem erros); `git diff --check` limpo.** Atualização de README, fluxogramas `.md`/`.tex`, `casos-de-teste.md`, `copilot-instructions.md` e novo `docs/ARTIGO.md` com Materiais e Métodos, trabalhos relacionados e critérios de avaliação |
| 24/11/2026 | Ferramentas da AST e acessibilidade (Etapa 4, Meta 8) | Testes de interface (Vitest + Testing Library) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record` | **7 testes novos aprovados (54 no frontend); 67 testes backend aprovados; build concluído; 0 falhas.** Cobertura: expandir/recolher toda a árvore, filtro por tipo de nó na visão gráfica e textual, exportação JSON com anúncio acessível, destaque do trecho no código com retorno ao nó e seleção no editor, explicação e regra por categoria de nó, navegação por setas, pan por arrasto, escape de HTML, seis exemplos Mini-Rust e integração das ferramentas no painel |
| 24/11/2026 | Simulação passo a passo do parser (Etapa 4, Meta 7) | Testes de interface (Vitest + Testing Library, timers falsos) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record` | **10 testes novos aprovados (47 no frontend); 67 testes backend aprovados; build concluído; 0 falhas.** Cobertura: aba **Passos**, sequência determinística de EXPANDIR/CONSUMIR/REDUZIR, Play/Pause com parada no último passo e reinício, Avançar/Voltar/Reiniciar, atalhos Espaço/setas, pilha/regra/token atual/nó da AST, `steps: []`, JSON malformado, escape de HTML e seleção do nó na AST com expansão dos ancestrais |
| 24/11/2026 | Interface com AST gráfica/textual e abas (Etapa 4, Meta 6) | Testes de interface (Vitest + Testing Library) + verificação oficial registrada | `npm --prefix frontend test -- --run`; `npm --prefix backend test`; `npm --prefix frontend run build`; `npm run test:record` | **11 testes novos aprovados (37 no frontend); 67 testes backend aprovados; build concluído; 0 falhas.** Cobertura: aba Tokens como padrão, abertura da aba AST, SVG com formas/cores por categoria, arestas, rótulos, regras e ids dos nós, visão textual indentada, colapso/expansão por clique e teclado, zoom, escape de HTML, payload ausente/malformado, faixa distinta para erros sintáticos com regra violada e limite de 10000 caracteres também no cliente |
| 24/11/2026 | Integração da AST em `POST /api/analyze` (Etapa 4, Meta 5) | Testes de endpoint (Node.js test runner) + verificação oficial registrada | `npm --prefix backend test`; `npm --prefix frontend test -- --run`; `npm run test:record` | **4 testes novos aprovados (67 no backend); 26 testes frontend aprovados; build concluído; 0 falhas.** Cobertura: campos `syntaxErrors`/`ast`/`steps`/`parserExecutado`/`stepsTruncado`, agregados `lexico`/`sintatico`, `success` com sintaxe, parser ignorado com erro léxico (`sintatico.sucesso: null`), HTTP 200 com erro sintático, limite de 10000 caracteres com aceitação na fronteira e `stepsTruncado: true` |
| 24/11/2026 | Recuperação de erros e passos completos (Etapa 4, Meta 4) | Testes unitários (Node.js test runner) + verificação oficial registrada | `node --test backend/parser.test.js`; `npm --prefix backend test`; `npm --prefix frontend test -- --run`; `npm run test:record` | **8 testes novos aprovados (41 no parser); 63 testes backend aprovados; 26 testes frontend aprovados; build concluído; 0 falhas.** Cobertura: CS-01…CS-09 com um diagnóstico cada, recuperação preservando comandos posteriores, múltiplos erros, entradas vazias/só comentários/comando único, EOF no meio da construção, teto de 20 erros e de 500 passos com `stepsTruncado`, estrutura completa dos passos. Verificação adicional: 500 entradas aleatórias sem exceder os limites |
| 24/11/2026 | Estruturas de controle e chamadas de função (Etapa 4, Meta 3) | Testes unitários (Node.js test runner) + verificação oficial registrada | `node --test backend/parser.test.js`; `npm --prefix backend test`; `npm --prefix frontend test -- --run`; `npm run test:record` | **10 testes novos aprovados (33 no parser); 55 testes backend aprovados; 26 testes frontend aprovados; build concluído; 0 falhas.** Cobertura: `if`/`else`/`else if`, `while`, `loop`, `return` com/sem valor, chamadas com 0/N argumentos e aninhadas, `else` órfão sem cascata e passos das novas produções. Falhas corrigidas: coluna final de `let total = soma(1, 2);` e nó `NO_ERRO` esperado no AST do `else` órfão |
| 24/11/2026 | Declarações, atribuição, blocos e funções (Etapa 4, Meta 2) | Testes unitários (Node.js test runner) + verificação oficial registrada | `node --test backend/parser.test.js`; `npm --prefix backend test`; `npm run test:record` | **11 testes novos aprovados (23 no parser); 45 testes backend aprovados; 26 testes frontend aprovados; build concluído; 0 falhas.** Cobertura: `let`/`let mut`/tipo opcional/sem inicializador, atribuição vs. comando de expressão, blocos e funções aninhadas, CS-01, palavra reservada como identificador, parâmetros não aceitos silenciosamente, ausência de cascata e passos das novas produções |
| 24/11/2026 | Parser de expressões (Etapa 4, Meta 1): gramática documentada, AST, precedência, associatividade, erros e passos | Testes unitários (Node.js test runner) + verificação oficial registrada | `node --test backend/parser.test.js`; `npm --prefix backend test`; `npm run test:record` | **12 testes novos aprovados; 34 testes backend aprovados; 26 testes frontend aprovados; build concluído; 0 falhas.** Falhas corrigidas: fim de literal com coluna excedente e erro em cascata após operador sem operando |
| 27/10/2026 | Interface, entrada/edição de código, exemplos, envio, tabela de tokens e mensagens de erro | Testes de interface/regressão (Vitest + Testing Library) | `cd frontend && npm test -- --run` | **26 aprovados, 0 reprovados** |
| 27/10/2026 | Scanner léxico, endpoint `POST /api/analyze`, validações e mensagens didáticas | Testes unitários e de endpoint (Node.js test runner) | `cd backend && npm test` | **22 aprovados, 0 reprovados** |
| 27/10/2026 | Aplicação frontend e mensagens de erro léxico | Build de produção | `cd frontend && npm run build` | **Concluído com sucesso** |
| 27/10/2026 | Ambiente Docker Compose e comunicação frontend-backend | Teste de implantação e integração | `docker compose config --quiet && docker compose up -d --build && docker compose ps`; verificações `curl` e `docker compose logs --tail=50` | **Construção concluída, backend saudável, frontend HTTP 200, análise válida e entrada inválida HTTP 400; logs sem erros** |
| 27/10/2026 | Validação reproduzível da entrega (item 9) | Implantação, integração, regressão e contrato da API | `npm run test:record`; `docker compose config --quiet && docker compose up -d --build`; verificações `curl` no frontend, `/api/status` e `/api/analyze`; `docker compose logs --tail=100`; `docker compose down` | **26 testes frontend, 22 backend e build aprovados; 2 serviços saudáveis; código preservado; entrada inválida HTTP 400; erro léxico estruturado; logs sem erros; ambiente encerrado** |
| 20/10/2026 | Formatação das alterações | Verificação de diff | `git diff --check` | **Concluído sem erros** |
| 20/10/2026 | Docker Compose, frontend e backend | Teste de implantação e endpoints publicados | `docker compose up -d --build`, `docker compose ps`, `curl http://localhost:8080/`, `curl http://localhost:5000/api/status` e `curl -X POST http://localhost:5000/api/analyze ...` | **Imagens construídas, 2 serviços ativos e endpoints respondendo** |
| 20/10/2026 | Validação geral reproduzível da entrega | Implantação, integração e regressão | `docker compose up -d --build`, verificações `curl`, `npm run test:record` e `docker compose logs --tail=50` | **Frontend, API válida, API inválida, healthcheck e suítes automatizadas aprovados; logs sem erros** |

## Cobertura funcional verificada

### Frontend

- Renderização da área de entrada e do seletor de exemplos.
- Inserção, edição, preservação e substituição do código-fonte.
- Envio do conteúdo sem remover espaços ou quebras de linha nas extremidades.
- Tratamento de código vazio ou composto apenas por espaços.
- Exibição de respostas de sucesso e erros HTTP.
- Exibição didática de tabela de tokens com tipo, lexema, linha e coluna.
- Contagem de tokens por categoria e seção de erros léxicos com localização.
- Explicação de token e lexema, código-fonte analisado e sequência linear de
  tokens para comparação didática.
- Exibição do lexema problemático junto à mensagem de erro léxico.
- Mensagem segura para falha de comunicação e resposta JSON malformada.
- Estado do botão durante o processamento.

### Backend

- Testes unitários diretos para palavras reservadas, identificadores, literais,
  operadores, delimitadores, comentários, posições, casos de borda e erros.
- Recebimento e preservação do código-fonte.
- Resposta estruturada para requisições válidas.
- Rejeição de campo ausente, vazio, composto apenas por espaços ou com tipo
  inválido.
- Rejeição de JSON malformado com resposta HTTP `400`.
- Aceitação de caracteres especiais no código-fonte.
- Acúmulo de erros para caracteres inválidos, literais malformados, escapes
  inválidos e comentários não fechados.

### Parser (Etapa 4, Meta 1)

- Literais e identificadores com posições um-baseadas e fim correto.
- Precedência (`10+5*2`) e associatividade à esquerda (`20-5-3`).
- Parênteses alterando a forma da AST sem gerar nó próprio.
- Operadores unários `!` e `-` antes dos binários.
- Erro didático para operador sem operando e para fim inesperado, sem cascata.
- Passos determinísticos com pilha, regra e índice do token.
- Pureza da função: a lista de tokens recebida não é modificada.

### Parser (Etapa 4, Meta 2)

- `let`, `let mut`, tipo opcional (`: i32`) e inicializador opcional.
- Atribuição (`x = ...`) distinta de comando de expressão (`x + 1;`).
- Blocos com múltiplos comandos e funções `fn nome() { ... }` com corpo vazio
  ou preenchido; comandos e funções no nível superior.
- Diagnósticos: palavra reservada como identificador, `;` ausente antes de
  `}` (CS-01), bloco não fechado e parâmetros de função fora do escopo.
- Sem erro em cascata quando o inicializador falha.
- Passos de expansição/redução registrados para as novas produções.

### Parser (Etapa 4, Meta 3)

- `if` com e sem `else`, `else if` encadeado e blocos aninhados em funções.
- `while` com condição relational e `loop` com bloco.
- `return` com e sem expressão; `;` ausente após retorno é diagnosticado.
- Chamada de função com zero, múltiplos e argumentos aninhados, em comando e
  como inicializador de `let`.
- `else` sem `if` correspondente: mensagem específica, sem erros em cascata.
- Passos registrados para `Se`, `Enquanto`, `Loop`, `Retorno` e
  `ChamadaFuncao`.

### Parser (Etapa 4, Meta 4)

- Recuperação em modo pânico: sincronização em `;`/`}`, com comandos válidos
  antes e depois do erro preservados.
- CS-01…CS-09 com uma mensagem didática cada; dois erros em comandos distintos
  são relatados separadamente.
- Código vazio, apenas espaços, apenas comentários, comando único e fim
  inesperado no meio de uma construção.
- Limites: no máximo 20 diagnósticos e 500 passos, com `stepsTruncado: true`.
- Cada passo contém índice, ação, regra, posição do token, `noId`, pilha e
  descrição; pares EXPANDIR/REDUZIR balanceados.

### API `POST /api/analyze` (Etapa 4, Meta 5)

- Campos da Etapa 3 preservados, incluindo tokens com exatamente quatro
  propriedades; novos campos `syntaxErrors`, `ast`, `steps`, `parserExecutado`,
  `stepsTruncado`, `lexico` e `sintatico`.
- `success` considera os resultados léxico e sintático; erro sintático mantém
  HTTP 200, AST `null` e `sintatico.sucesso: false`.
- Erro léxico impede a execução do parser: `steps: []`, `parserExecutado:
  false` e `sintatico.sucesso: null`.
- Limite de 10000 caracteres com HTTP 400 e mensagem clara; código exatamente
  no limite é aceito e sinaliza `stepsTruncado: true`.

### Interface da AST (Etapa 4, Meta 6)

- Abas **Tokens** (padrão, conforme D8) e **AST** com `aria-selected` e painéis
  associados por `aria-controls`/`aria-labelledby`.
- Árvore SVG com retângulos/losangos/elipses por categoria, arestas, rótulo,
  tipo, regra e posição em tooltip; `data-id` dos nós preparado para ligar os
  passos do parser à árvore.
- Visão textual indentada com regra e posições; colapso individual por clique
  ou `Enter`/`Espaço`; botões de zoom com estado preservado.
- Explicação didática sobre AST versus sequência linear de tokens e contagem de
  nós/profundidade.
- Erros sintáticos em faixa própria, distinta dos erros léxicos, com regra
  violada; AST indisponível é explicada sem detalhes internos.
- Todo texto dinâmico é escapado; payloads parciais ou JSON inválido não quebram
  a interface; limite de 10000 caracteres também é aplicado no cliente.

### Simulação do parser (Etapa 4, Meta 7)

- Terceira aba (**Passos**) com os controles Reiniciar, Voltar, Play/Pause e
  Avançar; estados desabilitados conforme a posição na sequência.
- Sequência dos passos determinística, exibindo ação, descrição, pilha, regra,
  token atual (com índice e tipo) e nó da AST quando houver.
- Play avança automaticamente a cada 600 ms e para no último passo; um novo
  Play reinicia do início; Pause congela o estado atual.
- Atalhos: `Espaço` alterna play/pause e as setas avançam/retornam.
- O nó referenciado pelo passo é destacado na árvore, com os ancestrais
  recolhidos reabertos; o botão **Ver nó na AST** leva à aba da árvore.
- Sem passos, a simulação explica a indisponibilidade e não oferece controles
  utilizáveis; JSON malformado e texto hostil são tratados com segurança.

### Ferramentas da AST e acessibilidade (Etapa 4, Meta 8)

- Botões para **expandir tudo** e **recolher tudo**, além do colapso individual
  já existente, mantendo a seleção e o modo de visualização.
- Filtro por tipo de nó aplicado tanto ao SVG quanto à visão textual; os ancestrais
  dos nós relevantes permanecem visíveis para preservar o contexto.
- **Exportar JSON** dispara um evento `ast:export` com a árvore formatada,
  oferece download do arquivo `ast-mini-rust.json` e anuncia o resultado em uma
  região `role="status"`.
- Destaque cruzado: selecionar um nó mostra sua regra, categoria, posição e uma
  explicação didática, além de marcar no código o trecho correspondente
  (linha/coluna). O trecho marcado volta ao nó, e **Selecionar no editor**
  posiciona o cursor no `textarea` original.
- O código-fonte da resposta é repassado ao painel da AST, de modo que o
  destaque funcione também pela integração completa frontend/API.
- Navegação por setas entre os nós, arrasto para mover o diagrama (`pan`), foco
  visível nos controles e textos dinâmicos sempre escapados.
- Seis exemplos Mini-Rust no seletor (declaração, variável mutável, expressão
  aritmética, `if/else`, `while` e função com retorno), gerados a partir de uma
  única tabela para evitar divergência entre opções e conteúdo.

### Documentação, artigo e registro (Etapa 4, Meta 9)

- README reescrito para descrever o estado atual: gramática e estratégia do
  parser, contrato estendido (incluindo `lexico`/`sintatico`, limites e decisão
  D3), seis exemplos, abas da interface, resultados e relação com a Etapa 5.
- `docs/casos-de-teste.md` atualizado: CS-01…CS-09 e casos de borda aprovados,
  casos semânticos pendentes (Etapa 5), novos casos CV-14…CV-16, CB-12/CB-13 e
  CI-01…CI-12 para AST/player/acessibilidade.
- Fluxogramas `.md` e `.tex` mostram parser, AST, passos e destaque como
  implementados, deixando apenas semântica/tabela de símbolos como previsto.
- `.github/copilot-instructions.md` acompanha a arquitetura e as convenções da
  Etapa 4, e `docs/ARTIGO.md` registra Materiais e Métodos, leituras de apoio,
  critérios de avaliação definidos antes dos resultados e limitações.
- Nenhuma afirmação de funcionalidade foi acrescentada sem evidência em testes
  ou na validação Docker.

### Ambiente Docker

- Construção das imagens `frontend` e `backend` com Docker Compose.
- Inicialização dos dois contêineres com portas `8080` e `5000` publicadas.
- Healthcheck do backend respondendo HTTP `200`.
- Disponibilidade do HTML do frontend e dos endpoints `/api/status` e
  `/api/analyze`.
- Fluxo reproduzível de inicialização, acesso, envio de código válido e
  rejeição de entrada apenas com espaços.
- Na verificação mais recente (24/11/2026, Docker 29.9.3 / Compose 5.7.1),
  `docker compose config --quiet` passou e `docker compose up -d --build`
  reconstruiu as duas imagens; o backend ficou `healthy` e o frontend respondeu
  HTTP `200` em `http://localhost:8080/`. O bundle servido pelo Vite no
  contêiner contém o player (`/src/main.js` referencia `parser-player`),
  confirmando que a imagem foi reconstruída com as alterações da Etapa 4.
- Resultados observados via `curl` no ambiente publicado:
  - `/api/status` → HTTP 200 com a mensagem de status esperada;
  - `POST /api/analyze` com `fn main() { let resultado = 10 + 5 * 2; }` →
    `success: true`, `parserExecutado: true`, 15 tokens, 51 passos,
    `ast.tipo: PROGRAMA`, `stepsTruncado: false` e ambos os agregados `sucesso:
    true`;
  - `let x = @;` → HTTP 200, `success: false`, `parserExecutado: false`,
    `ast: null`, `steps: []`, erro léxico em `@` e `sintatico.sucesso: null`;
  - `let x = 10 }` → HTTP 200, `syntaxErrors` com linha 1/coluna 12,
    `esperado: [";"]`, `encontrado: "}"`, `sintatico.sucesso: false`;
  - `""`, `"   "` e JSON malformado → HTTP 400 com as mensagens documentadas;
  - 10.001 caracteres → HTTP 400 `Código excede o limite de 10000 caracteres`.
- `docker compose logs --tail=50` mostrou apenas a inicialização do Vite e do
  backend, sem erros; `docker compose down` encerrou e removeu os contêineres e
  a rede.

## Limitações e pendências

- Scanner, parser, AST, API, player passo a passo, ferramentas da AST,
  documentação final e validação Docker estão concluídos (Etapa 4, Metas 1–9).
  Ainda pendem a Etapa 5 (semântica) e o diferencial opcional de IA.
- A interação de seleção/edição é validada pela suíte de interface; ainda não
  há um navegador end-to-end automatizado executando essa interação dentro dos
  contêineres reais.
- A verificação Docker foi executada manualmente; ainda não há um comando
  automatizado de CI que suba e derrube o Compose para repetir esse teste.
- A cobertura deverá ser atualizada quando novas fases do compilador e novos
  endpoints forem implementados.

## Histórico de falhas corrigidas

Durante a implementação das validações, uma execução inicial do frontend
falhou porque o teste existente esperava que qualquer mensagem retornada por
um status HTTP de erro fosse exibida. Após a política de mensagens seguras,
o comportamento foi ajustado para preservar mensagens de cliente (`400`) e
usar uma mensagem genérica para outros erros. A suíte final foi executada
novamente e passou integralmente.
