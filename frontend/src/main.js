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
        showOutput(formatOutput(data), 'success')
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