# Registros para o artigo (Etapa 4)

Este arquivo reúne o que pode ser usado nas seções **Materiais e Métodos**,
**Trabalhos relacionados**, **Critérios de avaliação** e **Resultados** de um
artigo sobre a Etapa 4 do Mini-Rust Compiler Visualizer. Ele registra apenas o
que foi implementado e verificado neste repositório.

---

## 1. Materiais e Métodos

### 1.1 Ambiente e ferramentas

| Item | Versão / ferramenta | Função |
|---|---|---|
| Runtime | Node.js 20 (imagem `node:20-alpine`) | Backend e testes |
| API | Express + CORS | Endpoint `POST /api/analyze` e healthcheck |
| Frontend | Vite 8, HTML5, CSS, JavaScript puro | Editor e visualizações |
| Testes | `node:test` (backend), Vitest + Testing Library + jsdom (frontend) | Suítes automatizadas |
| Contêineres | Docker 29.9.3, Docker Compose 5.7.1 | Execução reproduzível |
| Geração de parser | Nenhuma | Parser escrito à mão, sem etapa de build extra |

Não há dependências de IA, serviços externos ou chaves/segredos no fluxo de
análise. O diferencial opcional com Ollama/Llama 3.2 **não foi implementado**.

### 1.2 Fluxo do experimento

1. O código digitado ou escolhido entre seis exemplos é enviado ao backend.
2. O backend valida o corpo JSON e o limite de 10.000 caracteres.
3. `scan(code)` produz tokens e erros léxicos.
4. Se houver erro léxico, o parser não roda (decisão D3) e a resposta marca a
   sintaxe como não avaliada. Caso contrário, `parse(tokens, code)` produz AST,
   erros sintáticos e a sequência de passos.
5. O frontend apresenta três abas: Tokens, AST e Passos, com destaque cruzado
   entre o nó selecionado e o trecho do código.

O fluxo completo está em [`FLUXOGRAMA.md`](FLUXOGRAMA.md) e
[`FLUXOGRAMA.tex`](FLUXOGRAMA.tex).

### 1.3 Decisões de projeto registradas

| Decisão | Escolha e justificativa |
|---|---|
| Estratégia do parser | Descendente recursivo instrumentado: cada não terminal é uma função legível, adequada para demonstração em aula; evita geradores e etapa de geração no Docker |
| Comandos no topo | `Programa = { Funcao \| Comando }`; preserva exemplos válidos das Etapas 1–3 |
| Semântica de `success` | `true` apenas sem erros léxicos **e** sintáticos; HTTP 200 ainda é usado para erros de análise |
| Parser com erro léxico | Não executa; evita diagnósticos sintáticos inventados sobre tokens ausentes |
| Nomes dos nós | `tipo` em português, `rotulo` legível, `regra`, `atributos`, posições e `id` determinístico |
| Tokens | Exatamente quatro campos; nenhum campo novo é acrescentado ao contrato antigo |
| Sintaxe | Rust didático (`let`, `if` sem parênteses, `i32` como identificador), em vez dos exemplos C do enunciado |
| Limites | 10.000 caracteres de entrada, 20 erros sintáticos, 500 passos com `stepsTruncado` |
| Recuperação | Modo pânico com sincronização em `;` e `}`, priorizando múltiplos diagnósticos úteis |
| Exemplos | Seis programas gerados a partir de uma única tabela no frontend |

As decisões completas (D1–D14) estão em [`ETAPA4-ROTEIRO.md`](ETAPA4-ROTEIRO.md).

---

## 2. Trabalhos relacionados (leitura de apoio)

Não foi realizada uma revisão sistemática da literatura; as referências abaixo
são leituras clássicas e ferramentas públicas que serviram de apoio às escolhas
de projeto:

- Aho, A. V., Lam, M. S., Sethi, R. e Ullman, J. D. *Compilers: Principles,
  Techniques, and Tools*, 2ª ed., Addison-Wesley, 2006 — referência para
  gramáticas, precedência, associatividade e construção de AST.
- Wirth, N. *Algorithms + Data Structures = Programs*, Prentice-Hall, 1976 —
  formulação clássica do parser descendente recursivo.
- Grune, D., van Reeuwijk, K., Bal, H. E., Jacobs, C. J. H. e Langendoen, K.
  *Modern Compiler Design*, 2ª ed., Springer, 2012 — visão geral das fases do
  front-end e de estratégias de análise sintática.
- **AST Explorer** (<https://astexplorer.net/>) e **tree-sitter**
  (<https://tree-sitter.github.io/tree-sitter/>) — referências públicas para a
  ideia de inspecionar árvores sintáticas interativamente.
- **D3.js** (<https://d3js.org/>) — alternativa de biblioteca para visualização;
  o projeto optou por SVG gerado diretamente para evitar dependências extras e
  manter o código didático.

**Diferença em relação ao projeto:** ferramentas como AST Explorer e tree-sitter
são voltadas a linguagens reais e públicos amplos. Aqui a árvore é limitada a um
subconjunto Tiny/Rust, usa vocabulário em português, mostra a regra gramatical em
cada nó e mantém um passo a passo determinístico ligado aos nós, com foco em
sala de aula.

---

## 3. Critérios de avaliação (definidos antes da análise dos resultados)

Os critérios abaixo foram fixados com base nos casos de teste
([`casos-de-teste.md`](casos-de-teste.md)) antes de interpretar as execuções da
Etapa 4:

1. **Correção sintática:** todos os programas válidos CV-01…CV-16 devem gerar
   AST sem erros; todos os inválidos CS-01…CS-09 devem gerar diagnóstico com
   linha, coluna e regra, sem cascata.
2. **Compatibilidade:** campos da Etapa 3 preservados, tokens com exatamente
   quatro campos e nenhuma regressão nas suítes antigas.
3. **Robustez:** entradas vazias, só comentários, EOF no meio da construção e
   caracteres hostis não podem quebrar backend ou frontend; limites de 20
   erros e 500 passos devem ser respeitados.
4. **Validação de entrada:** limite de 10.000 caracteres aplicado no backend e
   no cliente, com HTTP 400 e mensagem clara na fronteira.
5. **Didática e acessibilidade:** AST navegável e textual, regra por nó,
   explicação por categoria, filtro, exportação, player com estado visível,
   destaque cruzado nos dois sentidos, foco visível e navegação por teclado.
6. **Reprodutibilidade:** suítes automatizadas, build de produção e inicialização
   por Docker Compose com endpoints respondendo e logs sem erros.

A nota de corte implícita é "todos os critérios verdes"; qualquer falha impede
a conclusão da meta correspondente no roteiro.

---

## 4. Resultados obtidos

| Verificação | Evidência |
|---|---|
| Parser e API | 68 testes backend aprovados, incluindo precedência, associatividade, aninhamento, rejeição de `fn` aninhado, CS-01…CS-09, EOF, limites e contrato |
| Interface | 69 testes frontend aprovados: abas, AST gráfica/textual, ferramentas, destaque cruzado, player, payloads malformados e escape de HTML |
| Build | `npm --prefix frontend run build` concluído |
| Docker | `docker compose config --quiet` OK; imagens construídas; backend `healthy`; frontend HTTP 200; análise válida, léxica, sintática e entradas inválidas/acima do limite conforme o contrato; logs sem erros |
| Qualidade do diff | `git diff --check` sem problemas |
| Registro oficial | `npm run test:record`: 3 verificações aprovadas, 0 falhas |

Exemplo observado em container para `fn main() { let resultado = 10 + 5 * 2; }`:
`success: true`, `parserExecutado: true`, 15 tokens, 51 passos, `ast.tipo:
PROGRAMA`, `syntaxErrors: []`, `lexico.sucesso: true`, `sintatico.sucesso: true`.
Para `let x = @;`: `success: false`, `parserExecutado: false`, `ast: null`,
`steps: []`, `sintatico.sucesso: null`. Para `let x = 10 }`: HTTP 200,
`sintatico.sucesso: false`, erro na coluna 12 com `esperado: [";"]` e
`encontrado: "}"`.

Detalhes e falhas corrigidas durante o desenvolvimento estão em
[`TEST-RESULTS.md`](TEST-RESULTS.md).

---

## 5. Discussão e limitações

- O parser cobre um subconjunto deliberadamente pequeno: construções como
  `for`, `break`, parâmetros, `->` e macros ficam de fora até que léxico,
  gramática, documentação e testes sejam estendidos juntos.
- A recuperação em modo pânico é simples e prioriza a continuidade da análise;
  mensagens podem ser menos específicas do que em parsers com conjuntos
  FIRST/FOLLOW completos.
- A simulação é determinística e pré-computada no backend, o que permite
  voltar sem reexecutar o parser, mas não mostra a pilha em tempo real nem é
  uma animação de autômato.
- Os testes de interface usam jsdom; não há teste end-to-end em navegador real
  dentro dos contêineres. A validação Docker cobre inicialização, endpoints e
  logs.
- A análise semântica (Etapa 5) não foi iniciada: nomes, tipos e escopos ainda
  não são verificados.

---

## 6. Como reproduzir

```bash
npm run test:record
npm --prefix frontend test -- --run
npm --prefix backend test
docker compose config --quiet
docker compose up -d --build
docker compose ps
curl -s http://localhost:8080/ -o /dev/null -w '%{http_code}\n'
curl -s http://localhost:5000/api/status
docker compose logs --tail=50
docker compose down
```

Os comandos para demonstração manual no navegador estão no
[`README.md`](../README.md), seção "Como Executar o Projeto".
