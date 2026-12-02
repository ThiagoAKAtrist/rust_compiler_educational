import './style.css'
import { createAstPanel, setupAstView } from './ast-view.js'
import { createParserPlayer, setupParserPlayer } from './parser-player.js'

const MAX_CODE_LENGTH = 10000
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')
let announcerTimer = null


export const examples = {
  'exemplo1': {
    name: 'Exemplo 1 — Declaração de variável',
    code: 'fn main() {\n  let x = 10;\n}'
  },
  'exemplo2': {
    name: 'Exemplo 2 — Variável mutável',
    code: 'fn main() {\n  let mut y = 5;\n  y = y + 1;\n}'
  },
  'exemplo3': {
    name: 'Exemplo 3 — Expressão aritmética',
    code: 'fn main() {\n  let resultado = 10 + 5 * 2;\n}'
  },
  'exemplo4': {
    name: 'Exemplo 4 — Condicional if/else',
    code: 'fn main() {\n  let x = 10;\n  if x >= 10 { return x; } else { x = x + 1; }\n}'
  },
  'exemplo5': {
    name: 'Exemplo 5 — Repetição while',
    code: 'fn main() {\n  let mut contador = 0;\n  while contador < 3 {\n    contador = contador + 1;\n  }\n}'
  },
  'exemplo6': {
    name: 'Exemplo 6 — Função com retorno',
    code: 'fn soma() {\n  return 10 + 5;\n}\nfn main() {\n  let x = soma();\n  return x;\n}'
  }
}

export function createApp() {
  const app = document.getElementById('app')
  app.innerHTML = `
    <header class="header">
      <h1>Mini-Rust Compiler Visualizer</h1>
      <p class="subtitle">Software Educacional de Compiladores — Linguagem: Rust (Mini-Rust)</p>
    </header>

    <main class="main">
      <section class="panel input-panel">
        <div class="panel-header">
          <h2>Entrada de Código</h2>
          <label for="example-select" class="visually-hidden">Selecionar exemplo</label>
          <select id="example-select" class="example-select" aria-label="Selecionar exemplo">
            <option value="">-- Selecionar exemplo --</option>
            ${Object.entries(examples).map(([id, exemplo]) =>
              `<option value="${id}">${escapeHtml(exemplo.name)}</option>`
            ).join('')}
          </select>
        </div>
        <textarea id="code-input" class="code-input" placeholder="Digite ou cole seu código Mini-Rust aqui..."></textarea>
        <button id="analyze-btn" class="analyze-btn">Analisar Código</button>
      </section>

      <section class="panel output-panel">
        <h2>Resultado da Análise</h2>
        <div id="output-area" class="output-area" role="region"
             aria-label="Resultado da análise" tabindex="0">
          <p class="placeholder">Aguardando análise...</p>
        </div>
        <div id="sr-announcer" class="visually-hidden" role="status"
             aria-live="polite" aria-atomic="true"></div>
      </section>
    </main>

    <footer class="footer">
      <p>Projeto educacional para a disciplina de Compiladores</p>
    </footer>
  `

  setupEventListeners()
}

export function setupEventListeners() {
  const codeInput = document.getElementById('code-input')
  const exampleSelect = document.getElementById('example-select')
  const analyzeBtn = document.getElementById('analyze-btn')
  const outputArea = document.getElementById('output-area')

  exampleSelect.addEventListener('change', (e) => {
    const value = e.target.value
    if (value && examples[value]) {
      codeInput.value = examples[value].code
    }
  })

  outputArea.addEventListener('mini-rust:selecionar-trecho', (event) => {
    const textarea = document.getElementById('code-input')
    const { inicio, fim } = event.detail ?? {}
    if (!textarea || !Number.isInteger(inicio) || !Number.isInteger(fim)) return
    textarea.focus()
    textarea.setSelectionRange(inicio, fim)
  })

  outputArea.addEventListener('click', (event) => {
    const botaoAba = event.target.closest?.('button[data-result-tab]')
    if (!botaoAba) return
    const alvo = botaoAba.dataset.resultTab
    outputArea.querySelectorAll('button[data-result-tab]').forEach((botao) => {
      botao.setAttribute('aria-selected', String(botao.dataset.resultTab === alvo))
    })
    outputArea.querySelectorAll('[data-result-panel]').forEach((painel) => {
      painel.hidden = painel.dataset.resultPanel !== alvo
    })
  })

  analyzeBtn.addEventListener('click', async () => {
    const code = codeInput.value

    if (!code.trim()) {
      showOutput(
        'Informe um código-fonte antes de solicitar a análise.',
        'error',
        'A análise exige uma entrada não vazia: sem código-fonte, o scanner não tem nada para reconhecer.'
      )
      return
    }

    if (code.length > MAX_CODE_LENGTH) {
      showOutput(
        `Código excede o limite de ${MAX_CODE_LENGTH} caracteres.`,
        'error',
        'O limite mantém a análise rápida e evita entradas muito grandes. Ele é pensado para programas didáticos curtos.'
      )
      return
    }

    analyzeBtn.disabled = true
    analyzeBtn.textContent = 'Analisando...'
    showOutput('Processando...', 'info')

    try {
      const response = await fetch(`${API_URL}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      })

      let data
      try {
        data = await response.json()
      } catch {
        showOutput(
          'Não foi possível interpretar a resposta do servidor. Tente novamente.',
          'error',
          'O frontend esperava um JSON com o resultado da análise, mas a resposta veio em outro formato.'
        )
        return
      }

      if (response.ok) {
        showAnalysisOutput(data, code)
      } else {
        const isClientError = response.status === 400 || response.status === undefined
        const message = isClientError && typeof data?.message === 'string'
          ? data.message
          : 'O servidor não conseguiu processar a solicitação.'
        showOutput(
          `Erro: ${message}`,
          'error',
          'A requisição chegou ao servidor, mas não pôde ser processada. A mensagem acima indica o motivo informado pela API.'
        )
      }
    } catch {
      showOutput(
        'Não foi possível comunicar com o servidor. Verifique a conexão e tente novamente.',
        'error',
        'O frontend não conseguiu alcançar a API. Verifique se o backend está em execução e se a URL da API está configurada corretamente.'
      )
    } finally {
      analyzeBtn.disabled = false
      analyzeBtn.textContent = 'Analisar Código'
    }
  })
}

function announce(message) {
  const announcer = document.getElementById('sr-announcer')
  if (!announcer) return

  if (announcerTimer) clearTimeout(announcerTimer)
  announcer.textContent = ''
  announcerTimer = setTimeout(() => {
    announcer.textContent = message
    announcerTimer = null
  }, 50)
}

function resumoAnuncio(data) {
  const tokens = Array.isArray(data?.tokens) ? data.tokens.length : 0
  const errosLexicos = Array.isArray(data?.errors) ? data.errors.length : 0
  const errosSintaticos = Array.isArray(data?.syntaxErrors) ? data.syntaxErrors.length : 0
  const totalTokens = `${tokens} token${tokens === 1 ? '' : 's'} reconhecido${tokens === 1 ? '' : 's'}`

  if (errosLexicos > 0) {
    return `Análise concluída com ${errosLexicos} erro${errosLexicos === 1 ? '' : 's'} léxico${errosLexicos === 1 ? '' : 's'}. ${totalTokens}; o parser não foi executado.`
  }

  if (errosSintaticos > 0) {
    return `Análise concluída com ${errosSintaticos} erro${errosSintaticos === 1 ? '' : 's'} sintático${errosSintaticos === 1 ? '' : 's'}. ${totalTokens}.`
  }

  return `Análise concluída com sucesso. ${totalTokens}.`
}

export function showOutput(message, type, explanation = '') {
  const outputArea = document.getElementById('output-area')
  const explanationMarkup = explanation
    ? `<p class="error-explanation output-error-explanation">${escapeHtml(explanation)}</p>`
    : ''
  outputArea.innerHTML = `<pre class="output-message ${type}">${escapeHtml(message)}</pre>${explanationMarkup}`
  announce(explanation ? `${message} ${explanation}` : message)
}

function lexicalMarkup(data, sourceCode = '') {
  const tokens = Array.isArray(data?.tokens) ? data.tokens : []
  const errors = Array.isArray(data?.errors) ? data.errors : []
  const syntaxErrors = Array.isArray(data?.syntaxErrors) ? data.syntaxErrors : []
  const counts = tokens.reduce((result, currentToken) => {
    const type = typeof currentToken === 'object' ? currentToken.tipo : 'TOKEN'
    result[type] = (result[type] || 0) + 1
    return result
  }, {})
  const countSummary = Object.entries(counts)
    .map(([type, count]) => `${escapeHtml(type)}: ${count}`)
    .join(' · ')
  const tokenSequence = tokens.length
    ? tokens.map((currentToken) => {
      const normalizedToken = typeof currentToken === 'object'
        ? currentToken
        : { tipo: 'TOKEN', lexema: currentToken }
      return `<span class="token-chip"><strong>${escapeHtml(normalizedToken.tipo ?? 'TOKEN')}</strong><code>${escapeHtml(normalizedToken.lexema ?? '')}</code></span>`
    }).join('<span class="token-arrow" aria-hidden="true">→</span>')
    : '<span class="empty-result">Nenhum token produzido.</span>'

  const tokenRows = tokens.length
    ? tokens.map((currentToken) => {
      const normalizedToken = typeof currentToken === 'object'
        ? currentToken
        : { tipo: 'TOKEN', lexema: currentToken, linha: '—', coluna: '—' }
      return `
        <tr>
          <td>${escapeHtml(normalizedToken.tipo ?? '—')}</td>
          <td><code>${escapeHtml(normalizedToken.lexema ?? '')}</code></td>
          <td>${escapeHtml(normalizedToken.linha ?? '—')}</td>
          <td>${escapeHtml(normalizedToken.coluna ?? '—')}</td>
        </tr>
      `
    }).join('')
    : '<tr><td colspan="4" class="empty-result">Nenhum token identificado.</td></tr>'

  const errorSection = errors.length
    ? `
      <section class="lexical-errors" aria-labelledby="lexical-errors-title">
        <h3 id="lexical-errors-title">Erros léxicos (${errors.length})</h3>
        <p class="error-explanation">Um erro léxico ocorre quando o scanner encontra
        um caractere ou uma sequência que não pertence ao vocabulário da Mini-Rust.
        Por isso o parser não é executado: sem tokens válidos, não há como montar a AST.</p>
        <ul>
          ${errors.map((error) => `
            <li>
              Erro léxico — linha ${escapeHtml(error.linha ?? '—')}, coluna ${escapeHtml(error.coluna ?? '—')}:
              ${escapeHtml(error.mensagem ?? 'Sequência não reconhecida.')}
              ${error.lexema !== undefined ? `<code>${escapeHtml(error.lexema)}</code>` : ''}
            </li>
          `).join('')}
        </ul>
      </section>
    `
    : '<p class="lexical-success">Nenhum erro léxico encontrado.</p>'

  return `
    <div class="lexical-result ${errors.length ? 'has-errors' : 'is-success'}">
      <details class="concept-accordion lexical-explanation">
        <summary>Como ler o resultado</summary>
        <div class="concept-accordion-conteudo">
          <p><strong>Token</strong> é a menor unidade reconhecida pelo scanner.
          <strong>Lexema</strong> é o texto original que formou esse token, e
          <strong>tipo</strong> é a categoria atribuída a ele — por exemplo,
          <code>PALAVRA_RESERVADA</code>, <code>IDENTIFICADOR</code> ou
          <code>LITERAL_INTEIRO</code>.</p>
          <p><strong>Linha</strong> e <strong>coluna</strong> indicam onde o
          lexema começa no código. A sequência de tokens mostra a ordem em que
          o scanner os entrega ao parser; espaços em branco e comentários não
          geram tokens.</p>
        </div>
      </details>
      <p class="lexical-summary">
        ${escapeHtml(data?.message ?? 'Análise léxica concluída.')}
        <strong>${tokens.length} token${tokens.length === 1 ? '' : 's'}</strong>
      </p>
      ${countSummary ? `<p class="token-counts"><strong>Por categoria:</strong> ${countSummary}</p>` : ''}
      <section class="lexical-comparison" aria-labelledby="lexical-comparison-title">
        <h3 id="lexical-comparison-title">Código e sequência de tokens</h3>
        <pre class="source-snapshot"><code>${escapeHtml(sourceCode)}</code></pre>
        <div class="token-sequence" aria-label="Sequência de tokens">${tokenSequence}</div>
      </section>
      <div class="token-table-wrapper">
        <table class="token-table">
          <caption class="visually-hidden">Tokens identificados pelo analisador léxico</caption>
          <thead>
            <tr><th scope="col">Tipo</th><th scope="col">Lexema</th><th scope="col">Linha</th><th scope="col">Coluna</th></tr>
          </thead>
          <tbody>${tokenRows}</tbody>
        </table>
      </div>
      ${errorSection}
    </div>
  `
}

export function showLexicalOutput(data, sourceCode = '') {
  document.getElementById('output-area').innerHTML = lexicalMarkup(data, sourceCode)
  announce(resumoAnuncio(data))
}

function syntaxErrorsMarkup(syntaxErrors) {
  if (!syntaxErrors.length) return ''

  const itens = syntaxErrors.map((erro) => `
    <li>
      <strong>Erro sintático</strong> — linha ${escapeHtml(erro.linha ?? '—')},
      coluna ${escapeHtml(erro.coluna ?? '—')}:
      ${escapeHtml(erro.mensagem ?? 'Construção inválida.')}
      ${erro.regra ? `<span class="syntax-regra">Regra: ${escapeHtml(erro.regra)}</span>` : ''}
    </li>
  `).join('')

  return `
    <section class="syntax-errors" aria-labelledby="syntax-errors-title">
      <h3 id="syntax-errors-title">Erros sintáticos (${syntaxErrors.length})</h3>
      <p class="error-explanation">Um erro sintático ocorre quando os tokens são
      válidos, mas a ordem ou a combinação deles não forma uma construção prevista
      pela gramática. O parser aponta o ponto exato e, quando possível, a regra
      que esperava aplicar.</p>
      <ul>${itens}</ul>
    </section>
  `
}

export function showAnalysisOutput(data, sourceCode = '') {
  const outputArea = document.getElementById('output-area')
  const syntaxErrors = Array.isArray(data?.syntaxErrors) ? data.syntaxErrors : []

  outputArea.innerHTML = `
    ${syntaxErrorsMarkup(syntaxErrors)}
    <div class="analysis-tabs" role="tablist" aria-label="Resultados da análise">
      <button type="button" class="analysis-tab" role="tab" id="result-tab-tokens"
              aria-controls="result-panel-tokens" aria-selected="true"
              data-result-tab="tokens">Tokens</button>
      <button type="button" class="analysis-tab" role="tab" id="result-tab-ast"
              aria-controls="result-panel-ast" aria-selected="false"
              data-result-tab="ast">AST</button>
      <button type="button" class="analysis-tab" role="tab" id="result-tab-steps"
              aria-controls="result-panel-steps" aria-selected="false"
              data-result-tab="steps">Passos</button>
    </div>
    <div class="analysis-panels">
      <div class="analysis-panel" role="tabpanel" id="result-panel-tokens"
           aria-labelledby="result-tab-tokens" data-result-panel="tokens">
        ${lexicalMarkup(data, sourceCode)}
      </div>
      <div class="analysis-panel" role="tabpanel" id="result-panel-ast"
           aria-labelledby="result-tab-ast" data-result-panel="ast" hidden>
        ${createAstPanel({ ...data, receivedCode: sourceCode })}
      </div>
      <div class="analysis-panel" role="tabpanel" id="result-panel-steps"
           aria-labelledby="result-tab-steps" data-result-panel="steps" hidden>
        ${createParserPlayer(data)}
      </div>
    </div>
  `

  setupAstView(outputArea)
  setupParserPlayer(outputArea)
  announce(resumoAnuncio(data))
}

export function formatOutput(data) {
  if (typeof data === 'object') {
    return JSON.stringify(data, null, 2)
  }
  return String(data)
}

export function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

// Auto-initialize when run directly (not in tests)
if (typeof window !== 'undefined' && !window.__VITEST__) {
  createApp()
}
