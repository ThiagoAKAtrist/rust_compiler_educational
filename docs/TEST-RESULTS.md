# Registro de resultados dos testes

Este arquivo registra as verificações automatizadas executadas durante as
etapas 2 e 3 do Mini-Rust Compiler Visualizer. Os resultados abaixo refletem
as execuções realizadas em 27/10/2026.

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

### Ambiente Docker

- Construção das imagens `frontend` e `backend` com Docker Compose.
- Inicialização dos dois contêineres com portas `8080` e `5000` publicadas.
- Healthcheck do backend respondendo HTTP `200`.
- Disponibilidade do HTML do frontend e dos endpoints `/api/status` e
  `/api/analyze`.
- Fluxo reproduzível de inicialização, acesso, envio de código válido e
  rejeição de entrada apenas com espaços.
- Na verificação mais recente, os dois contêineres iniciaram com `docker
  compose up -d --build`; o backend ficou `healthy`, o frontend respondeu em
  `http://localhost:8080/` e a comunicação publicada pelas portas 5000/8080
  funcionou conforme o contrato.

## Limitações e pendências

- O analisador léxico está implementado; o analisador sintático ainda não foi
  implementado e será tratado nas próximas etapas.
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
