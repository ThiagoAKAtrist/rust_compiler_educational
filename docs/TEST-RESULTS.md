# Registro de resultados dos testes

Este arquivo registra as verificações automatizadas executadas durante a
segunda etapa do Mini-Rust Compiler Visualizer. Os resultados abaixo refletem
as execuções realizadas em 20/10/2026.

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
| 20/10/2026 | Interface, entrada/edição de código, exemplos, envio e mensagens de erro | Testes de interface/regressão (Vitest + Testing Library) | `cd frontend && npm test -- --run` | **24 aprovados, 0 reprovados** |
| 20/10/2026 | Endpoint `POST /api/analyze`, validações e respostas HTTP | Testes de endpoint (Node.js test runner) | `cd backend && npm test` | **5 aprovados, 0 reprovados** |
| 20/10/2026 | Aplicação frontend | Build de produção | `cd frontend && npm run build` | **Concluído com sucesso** |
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
- Mensagem segura para falha de comunicação e resposta JSON malformada.
- Estado do botão durante o processamento.

### Backend

- Recebimento e preservação do código-fonte.
- Resposta estruturada para requisições válidas.
- Rejeição de campo ausente, vazio, composto apenas por espaços ou com tipo
  inválido.
- Rejeição de JSON malformado com resposta HTTP `400`.
- Aceitação de caracteres especiais no código-fonte.

### Ambiente Docker

- Construção das imagens `frontend` e `backend` com Docker Compose.
- Inicialização dos dois contêineres com portas `8080` e `5000` publicadas.
- Healthcheck do backend respondendo HTTP `200`.
- Disponibilidade do HTML do frontend e dos endpoints `/api/status` e
  `/api/analyze`.
- Fluxo reproduzível de inicialização, acesso, envio de código válido e
  rejeição de entrada apenas com espaços.

## Limitações e pendências

- Ainda não existem analisadores léxico ou sintático; o endpoint apenas recebe
  o código e retorna estatísticas básicas.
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
