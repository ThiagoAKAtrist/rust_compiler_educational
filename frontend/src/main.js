import './style.css'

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
            <option value="exemplo1">Exemplo 1 — Declaração de variável</option>
            <option value="exemplo2">Exemplo 2 — Variável mutável</option>
            <option value="exemplo3">Exemplo 3 — Expressão aritmética</option>
          </select>
        </div>
        <textarea id="code-input" class="code-input" placeholder="Digite ou cole seu código Mini-Rust aqui..."></textarea>
        <button id="analyze-btn" class="analyze-btn">Analisar Código</button>
      </section>

      <section class="panel output-panel">
        <h2>Resultado da Análise</h2>
        <div id="output-area" class="output-area">
          <p class="placeholder">Aguardando análise...</p>
        </div>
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

  analyzeBtn.addEventListener('click', async () => {
    const code = codeInput.value

    if (!code.trim()) {
      showOutput('Informe um código-fonte antes de solicitar a análise.', 'error')
      return
    }

    analyzeBtn.disabled = true
    analyzeBtn.textContent = 'Analisando...'
    showOutput('Processando...', 'info')

    try {
      const response = await fetch('http://localhost:5000/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      })

      let data
      try {
        data = await response.json()
      } catch {
        showOutput('Não foi possível interpretar a resposta do servidor. Tente novamente.', 'error')
        return
      }

      if (response.ok) {
        showLexicalOutput(data, code)
      } else {
        const isClientError = response.status === 400 || response.status === undefined
        const message = isClientError && typeof data?.message === 'string'
          ? data.message
          : 'O servidor não conseguiu processar a solicitação.'
        showOutput(`Erro: ${message}`, 'error')
      }
    } catch {
      showOutput('Não foi possível comunicar com o servidor. Verifique a conexão e tente novamente.', 'error')
    } finally {
      analyzeBtn.disabled = false
      analyzeBtn.textContent = 'Analisar Código'
    }
  })
}

export function showOutput(message, type) {
  const outputArea = document.getElementById('output-area')
  outputArea.innerHTML = `<pre class="output-message ${type}">${escapeHtml(message)}</pre>`
}

export function showLexicalOutput(data, sourceCode = '') {
  const outputArea = document.getElementById('output-area')
  const tokens = Array.isArray(data?.tokens) ? data.tokens : []
  const errors = Array.isArray(data?.errors) ? data.errors : []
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

  outputArea.innerHTML = `
    <div class="lexical-result ${errors.length ? 'has-errors' : 'is-success'}">
      <section class="lexical-explanation" aria-labelledby="lexical-explanation-title">
        <h3 id="lexical-explanation-title">Como ler o resultado</h3>
        <p><strong>Token</strong> é a unidade reconhecida pelo scanner.
        <strong>Lexema</strong> é o texto original que formou esse token.
        A linha e a coluna indicam onde o lexema começa no código.</p>
      </section>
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