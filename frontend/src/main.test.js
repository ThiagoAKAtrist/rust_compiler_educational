import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/dom'

// Mock fetch globally
global.fetch = vi.fn()

// Import the main module after setting up mocks
let createApp
let setupEventListeners

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  document.body.innerHTML = '<div id="app"></div>'
  
  // Mock fetch to return successful response
  global.fetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ status: 'success', message: 'OK' })
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Code Input and Editing', () => {
  beforeEach(async () => {
    const mod = await import('./main.js')
    createApp = mod.createApp
    setupEventListeners = mod.setupEventListeners
    createApp()
  })

  it('should render code input textarea', () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    expect(textarea).toBeInTheDocument()
    expect(textarea.tagName).toBe('TEXTAREA')
  })

  it('should allow typing and preserve code in textarea', () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const testCode = 'fn main() {\n  let x = 10;\n}'
    
    fireEvent.input(textarea, { target: { value: testCode } })
    
    expect(textarea.value).toBe(testCode)
  })

  it('should allow editing existing code', () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const initialCode = 'fn main() {\n  let x = 10;\n}'
    const editedCode = 'fn main() {\n  let mut x = 10;\n  x = x + 1;\n}'
    
    fireEvent.input(textarea, { target: { value: initialCode } })
    expect(textarea.value).toBe(initialCode)
    
    fireEvent.input(textarea, { target: { value: editedCode } })
    expect(textarea.value).toBe(editedCode)
  })

  it('should handle empty code input', () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    
    fireEvent.input(textarea, { target: { value: '' } })
    
    expect(textarea.value).toBe('')
  })

  it('should handle whitespace-only input', () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const whitespace = '   \n\t  \n  '
    
    fireEvent.input(textarea, { target: { value: whitespace } })
    
    expect(textarea.value).toBe(whitespace)
  })

  it('should handle special characters in code', () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const specialCode = 'fn main() {\n  let x = 10 + 5 * 2 - 3 / 4;\n  let y = x > 5 && x < 20;\n}'
    
    fireEvent.input(textarea, { target: { value: specialCode } })
    
    expect(textarea.value).toBe(specialCode)
  })

  it('should handle Mini-Rust valid syntax examples', () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    
    // Test various Mini-Rust constructs per scope
    const examples = [
      'fn main() { let x = 10; }',
      'fn main() { let mut y = 5; y = y + 1; }',
      'fn main() { let resultado = 10 + 5 * 2; }',
      'fn main() { let a = true; let b = false; let c = a && b; }',
      'fn main() { let x: i32 = 42; }',
    ]
    
    examples.forEach(code => {
      fireEvent.input(textarea, { target: { value: code } })
      expect(textarea.value).toBe(code)
    })
  })

  it('should load example code when selecting from dropdown', () => {
    const select = screen.getByLabelText('Selecionar exemplo')
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    
    // Select first example
    fireEvent.change(select, { target: { value: 'exemplo1' } })
    
    expect(textarea.value).toContain('fn main()')
    expect(textarea.value).toContain('let x = 10')
  })

  it('should replace code when selecting different example', () => {
    const select = screen.getByLabelText('Selecionar exemplo')
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    
    fireEvent.change(select, { target: { value: 'exemplo1' } })
    const firstCode = textarea.value
    
    fireEvent.change(select, { target: { value: 'exemplo2' } })
    const secondCode = textarea.value
    
    expect(secondCode).not.toBe(firstCode)
    expect(secondCode).toContain('let mut')
  })

  it('should send code to backend when analyze button clicked', async () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })
    const testCode = 'fn main() { let x = 10; }'
    
    fireEvent.input(textarea, { target: { value: testCode } })
    fireEvent.click(button)
    
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:5000/api/analyze',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: testCode })
        })
      )
    })
  })

  it('should send source code without trimming its content', async () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })
    const sourceCode = '\n  fn main() {\n    let x = 10;\n  }\n\n'

    fireEvent.input(textarea, { target: { value: sourceCode } })
    fireEvent.click(button)

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:5000/api/analyze',
        expect.objectContaining({
          body: JSON.stringify({ code: sourceCode })
        })
      )
    })
  })

  it('should show error when analyzing empty code', async () => {
    const button = screen.getByRole('button', { name: /analisar código/i })
    const outputArea = screen.getByText('Aguardando análise...')
    
    fireEvent.click(button)
    
    await waitFor(() => {
      expect(screen.getByText(/informe um código-fonte antes de solicitar a análise/i)).toBeInTheDocument()
    })
    expect(screen.getByText(/a análise exige uma entrada não vazia/i)).toBeInTheDocument()
    
    // Should not call fetch for empty code
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('should show guidance and avoid sending whitespace-only code', async () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })

    fireEvent.input(textarea, { target: { value: ' \n\t ' } })
    fireEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText(/informe um código-fonte antes de solicitar a análise/i)).toBeInTheDocument()
    })
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('should disable button during analysis', async () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })
    
    fireEvent.input(textarea, { target: { value: 'fn main() { let x = 10; }' } })
    fireEvent.click(button)
    
    expect(button.disabled).toBe(true)
    expect(button.textContent).toBe('Analisando...')
    
    await waitFor(() => {
      expect(button.disabled).toBe(false)
      expect(button.textContent).toBe('Analisar Código')
    })
  })

  it('should display success result from backend', async () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })
    
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ 
        status: 'success', 
        tokens: ['fn', 'main', '(', ')', '{', 'let', 'x', '=', '10', ';', '}'] 
      })
    })

    fireEvent.input(textarea, { target: { value: 'fn main() { let x = 10; }' } })
    fireEvent.click(button)
    
    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument()
    })
  })

  it('should display a didactic token table with categories and positions', async () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        message: 'Análise léxica concluída',
        success: true,
        tokens: [
          { tipo: 'PALAVRA_RESERVADA', lexema: 'let', linha: 1, coluna: 1 },
          { tipo: 'LITERAL_INTEIRO', lexema: '10', linha: 1, coluna: 9 }
        ],
        errors: []
      })
    })

    fireEvent.input(textarea, { target: { value: 'let x = 10;' } })
    fireEvent.click(button)

    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument()
      expect(screen.getAllByText('PALAVRA_RESERVADA')).not.toHaveLength(0)
      expect(screen.getAllByText('LITERAL_INTEIRO')).not.toHaveLength(0)
      expect(screen.getByText('Nenhum erro léxico encontrado.')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: /código e sequência de tokens/i })).toBeInTheDocument()

      const explicacao = screen.getByText('Como ler o resultado').closest('details')
      expect(explicacao).not.toBeNull()
      expect(explicacao).not.toHaveAttribute('open')
      expect(explicacao).toHaveTextContent(/Token é a menor unidade reconhecida/i)
      expect(explicacao).toHaveTextContent(/espaços em branco e comentários não geram tokens/i)

      expect(screen.getByText('let x = 10;')).toBeInTheDocument()
      expect(screen.getByText('→')).toBeInTheDocument()
    })
  })

  it('should display lexical errors with their locations', async () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        message: 'Análise léxica concluída',
        success: false,
        tokens: [],
        errors: [{
          tipo: 'ERRO_LEXICO',
          lexema: '@',
          linha: 2,
          coluna: 4,
          mensagem: "Caractere não reconhecido: '@'"
        }]
      })
    })

    fireEvent.input(textarea, { target: { value: 'let x = @;' } })
    fireEvent.click(button)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /erros léxicos \(1\)/i })).toBeInTheDocument()
      expect(screen.getByText(/linha 2, coluna 4/i)).toBeInTheDocument()
      expect(screen.getByText(/caractere não reconhecido/i)).toBeInTheDocument()
      expect(screen.getByText('@')).toBeInTheDocument()
    })
    expect(document.querySelector('.lexical-errors .error-explanation'))
      .toHaveTextContent(/não pertence ao vocabulário da Mini-Rust/i)
  })

  it('should display error result from backend', async () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })
    
    global.fetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ message: 'Erro de sintaxe na linha 1' })
    })
    
    fireEvent.input(textarea, { target: { value: 'invalid code' } })
    fireEvent.click(button)
    
    await waitFor(() => {
      expect(screen.getByText(/erro de sintaxe na linha 1/i)).toBeInTheDocument()
    })
    expect(screen.getByText(/a requisição chegou ao servidor, mas não pôde ser processada/i))
      .toBeInTheDocument()
  })

  it('should handle network errors with a safe generic message', async () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })
    
    global.fetch.mockRejectedValueOnce(new Error('Network error'))
    
    fireEvent.input(textarea, { target: { value: 'fn main() { let x = 10; }' } })
    fireEvent.click(button)
    
    await waitFor(() => {
      expect(screen.getByText(/não foi possível comunicar com o servidor/i)).toBeInTheDocument()
    })
    expect(screen.getByText(/o frontend não conseguiu alcançar a api/i)).toBeInTheDocument()
    expect(screen.queryByText(/network error/i)).not.toBeInTheDocument()
  })

  it('should handle malformed server responses without exposing internals', async () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.reject(new Error('unexpected parser details'))
    })

    fireEvent.input(textarea, { target: { value: 'fn main() {}' } })
    fireEvent.click(button)

    await waitFor(() => {
      expect(screen.getByText(/não foi possível interpretar a resposta do servidor/i)).toBeInTheDocument()
    })
    expect(screen.getByText(/esperava um json com o resultado da análise/i)).toBeInTheDocument()
    expect(screen.queryByText(/unexpected parser details/i)).not.toBeInTheDocument()
  })

  it('should preserve code after analysis completes', async () => {
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })
    const testCode = 'fn main() { let x = 10; }'
    
    fireEvent.input(textarea, { target: { value: testCode } })
    fireEvent.click(button)
    
    await waitFor(() => {
      expect(button.disabled).toBe(false)
    })
    
    // Code should still be in textarea
    expect(textarea.value).toBe(testCode)
  })
})

describe('Example Selection', () => {
  beforeEach(async () => {
    const mod = await import('./main.js')
    createApp = mod.createApp
    createApp()
  })

  it('should have all six Mini-Rust examples in dropdown (D9)', () => {
    const select = screen.getByLabelText('Selecionar exemplo')
    const options = select.querySelectorAll('option')

    expect(options).toHaveLength(7) // 1 placeholder + 6 examples (Meta 8)
    expect(options[1].textContent).toContain('Declaração de variável')
    expect(options[2].textContent).toContain('Variável mutável')
    expect(options[3].textContent).toContain('Expressão aritmética')
    expect(options[4].textContent).toContain('Condicional if/else')
    expect(options[5].textContent).toContain('Repetição while')
    expect(options[6].textContent).toContain('Função com retorno')
  })

  it('should load example 1 - variable declaration', () => {
    const select = screen.getByLabelText('Selecionar exemplo')
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    
    fireEvent.change(select, { target: { value: 'exemplo1' } })
    
    expect(textarea.value).toContain('fn main()')
    expect(textarea.value).toContain('let x = 10')
  })

  it('should load example 2 - mutable variable', () => {
    const select = screen.getByLabelText('Selecionar exemplo')
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    
    fireEvent.change(select, { target: { value: 'exemplo2' } })
    
    expect(textarea.value).toContain('let mut y = 5')
    expect(textarea.value).toContain('y = y + 1')
  })

  it('should load example 3 - arithmetic expression', () => {
    const select = screen.getByLabelText('Selecionar exemplo')
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    
    fireEvent.change(select, { target: { value: 'exemplo3' } })
    
    expect(textarea.value).toContain('let resultado = 10 + 5 * 2')
  })

  it('should allow modifying loaded example code', () => {
    const select = screen.getByLabelText('Selecionar exemplo')
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    
    fireEvent.change(select, { target: { value: 'exemplo1' } })
    const originalCode = textarea.value
    
    const modifiedCode = originalCode + '\n  let y = 20;'
    fireEvent.input(textarea, { target: { value: modifiedCode } })
    
    expect(textarea.value).toBe(modifiedCode)
  })
})

describe('Analysis result tabs', () => {
  async function analyze(code) {
    const mod = await import('./main.js')
    mod.createApp()
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })

    fireEvent.input(textarea, { target: { value: code } })
    fireEvent.click(button)
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Tokens' })).toBeInTheDocument()
    })
  }

  it('keeps Tokens as the default tab and reveals the AST on demand', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        status: 'success',
        message: 'Análise léxica e sintática concluída',
        success: true,
        tokens: [{ tipo: 'PALAVRA_RESERVADA', lexema: 'let', linha: 1, coluna: 1 }],
        errors: [],
        syntaxErrors: [],
        ast: {
          id: 'n0',
          tipo: 'PROGRAMA',
          rotulo: 'Programa',
          regra: 'Programa → Comando*',
          linha: 1,
          coluna: 1,
          filhos: []
        },
        parserExecutado: true
      })
    })

    await analyze('let x = 1;')

    expect(screen.getByRole('tab', { name: 'Tokens' }).getAttribute('aria-selected')).toBe('true')
    expect(document.getElementById('result-panel-tokens').hidden).toBe(false)
    expect(document.getElementById('result-panel-ast').hidden).toBe(true)
    expect(screen.getByRole('table')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'AST' }))

    expect(screen.getByRole('tab', { name: 'AST' }).getAttribute('aria-selected')).toBe('true')
    expect(document.getElementById('result-panel-tokens').hidden).toBe(true)
    expect(document.getElementById('result-panel-ast').hidden).toBe(false)
    expect(screen.getByText('1 nó(s) · profundidade 0')).toBeInTheDocument()

    const explicacao = screen.getByText('Como ler a árvore').closest('details')
    expect(explicacao).not.toBeNull()
    expect(explicacao).not.toHaveAttribute('open')
    expect(explicacao).toHaveTextContent(/o nó Programa é a raiz/i)
  })

  it('shows syntax errors in a distinct band with the violated rule', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        status: 'success',
        message: 'Análise léxica e sintática concluída',
        success: false,
        tokens: [],
        errors: [{
          tipo: 'ERRO_LEXICO',
          lexema: '@',
          linha: 1,
          coluna: 3,
          mensagem: "Caractere não reconhecido: '@'"
        }],
        syntaxErrors: [{
          tipo: 'ERRO_SINTATICO',
          lexema: '}',
          linha: 1,
          coluna: 23,
          mensagem: "Era esperado ';' ao final da declaração, mas foi encontrado '}'.",
          regra: "Declaracao → 'let' IDENT '=' Expressao ';'"
        }],
        ast: null,
        parserExecutado: true
      })
    })

    await analyze('fn main() { let x = 10 }')

    expect(screen.getByRole('heading', { name: /erros sintáticos \(1\)/i })).toBeInTheDocument()
    expect(screen.getByText(/era esperado ';'/i)).toBeInTheDocument()
    expect(screen.getByText(/Declaracao →/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /erros léxicos \(1\)/i })).toBeInTheDocument()
    expect(document.querySelector('.syntax-errors')).not.toBeNull()
    expect(document.querySelector('.syntax-errors .error-explanation'))
      .toHaveTextContent(/a ordem ou a combinação deles não forma uma construção prevista/i)
    expect(document.querySelector('.lexical-errors')).not.toBeNull()

    fireEvent.click(screen.getByRole('tab', { name: 'AST' }))
    expect(screen.getByText(/A AST não foi gerada porque 1 erro\(s\) sintático\(s\)/i)).toBeInTheDocument()
  })

  it('explains an unavailable AST when the parser was not executed', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        status: 'success',
        success: false,
        tokens: [],
        errors: [{ tipo: 'ERRO_LEXICO', linha: 1, coluna: 1, mensagem: 'Erro léxico' }],
        syntaxErrors: [],
        ast: null,
        parserExecutado: false
      })
    })

    await analyze('let x = @;')
    fireEvent.click(screen.getByRole('tab', { name: 'AST' }))

    expect(screen.getByText(/análise sintática não foi executada/i)).toBeInTheDocument()
  })

  it('renders partial payloads without exposing internals', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ tokens: ['let', 'x', '=', '1', ';'] })
    })

    await analyze('let x = 1;')

    expect(screen.getByRole('table')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'AST' }))

    expect(screen.getByText(/AST não está disponível/i)).toBeInTheDocument()
  })

  it('rejects code above the client-side limit before calling the API', async () => {
    const mod = await import('./main.js')
    mod.createApp()
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    const button = screen.getByRole('button', { name: /analisar código/i })

    fireEvent.input(textarea, { target: { value: 'a'.repeat(10001) } })
    fireEvent.click(button)

    expect(global.fetch).not.toHaveBeenCalled()
    expect(screen.getByText(/excede o limite de 10000 caracteres/i)).toBeInTheDocument()
    expect(screen.getByText(/o limite mantém a análise rápida/i)).toBeInTheDocument()
  })
})

describe('Parser simulation tab', () => {
  async function analyzeWithSteps(payload) {
    const mod = await import('./main.js')
    mod.createApp()
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(payload)
    })

    fireEvent.input(textarea, { target: { value: 'let x = 10;' } })
    fireEvent.click(screen.getByRole('button', { name: /analisar código/i }))
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Passos' })).toBeInTheDocument()
    })
  }

  it('exposes the deterministic player in its own tab', async () => {
    await analyzeWithSteps({
      status: 'success',
      success: true,
      message: 'Análise léxica e sintática concluída',
      tokens: [{ tipo: 'PALAVRA_RESERVADA', lexema: 'let', linha: 1, coluna: 1 }],
      errors: [],
      syntaxErrors: [],
      ast: { id: 'n0', tipo: 'PROGRAMA', rotulo: 'Programa', filhos: [] },
      steps: [{ indice: 0, acao: 'EXPANDIR', regra: 'Programa → Comando*', tokenIndex: 0, noId: null, pilha: ['Programa'], descricao: 'Expandindo Programa' }],
      parserExecutado: true
    })

    expect(document.getElementById('result-panel-steps').hidden).toBe(true)
    fireEvent.click(screen.getByRole('tab', { name: 'Passos' }))
    expect(document.getElementById('result-panel-steps').hidden).toBe(false)
    expect(screen.getByRole('heading', { name: /simulação passo a passo/i })).toBeInTheDocument()
    expect(screen.getByText('Passo 0 de 1')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /avançar/i }))
    expect(screen.getByText('Passo 1 de 1')).toBeInTheDocument()
    expect(screen.getByText(/Expandindo Programa/)).toBeInTheDocument()
  })

  it('switches to the AST and selects the node referenced by a step', async () => {
    await analyzeWithSteps({
      status: 'success',
      success: true,
      tokens: [],
      errors: [],
      syntaxErrors: [],
      ast: {
        id: 'n0',
        tipo: 'PROGRAMA',
        rotulo: 'Programa',
        linha: 1,
        coluna: 1,
        filhos: [{
          id: 'n1',
          tipo: 'LITERAL_INTEIRO',
          rotulo: 'Literal: 10',
          linha: 1,
          coluna: 9,
          filhos: []
        }]
      },
      steps: [{
        indice: 0,
        acao: 'REDUZIR',
        regra: 'Primaria → LITERAL',
        tokenIndex: 0,
        noId: 'n1',
        pilha: ['Programa'],
        descricao: 'Reduzindo Primaria'
      }],
      parserExecutado: true
    })

    fireEvent.click(screen.getByRole('tab', { name: 'Passos' }))
    fireEvent.click(screen.getByRole('button', { name: /avançar/i }))
    fireEvent.click(screen.getByRole('button', { name: /ver nó na AST/i }))

    expect(screen.getByRole('tab', { name: 'AST' }).getAttribute('aria-selected')).toBe('true')
    expect(document.getElementById('result-panel-ast').hidden).toBe(false)
    const no = document.querySelector('.ast-node[data-id="n1"]')
    expect(no).not.toBeNull()
    expect(no.getAttribute('class')).toContain('is-selected')
    expect(no.getAttribute('aria-current')).toBe('true')
  })

  it('explains unavailable steps without offering broken controls', async () => {
    await analyzeWithSteps({
      status: 'success',
      success: false,
      tokens: [],
      errors: [{ tipo: 'ERRO_LEXICO', linha: 1, coluna: 1, mensagem: 'Erro léxico' }],
      syntaxErrors: [],
      ast: null,
      steps: [],
      parserExecutado: false
    })

    fireEvent.click(screen.getByRole('tab', { name: 'Passos' }))

    expect(screen.getByText(/passos indisponíveis para esta análise/i)).toBeInTheDocument()
    for (const botao of screen.getAllByRole('button', { name: /reiniciar|voltar|play|avançar/i })) {
      expect(botao.disabled).toBe(true)
    }
  })
})

describe('AST tooling integration', () => {
  it('offers filters, export and cross-highlighting wired to the source editor', async () => {
    const mod = await import('./main.js')
    mod.createApp()
    const textarea = screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...')
    fireEvent.input(textarea, { target: { value: 'let x = 10;' } })

    mod.showAnalysisOutput({
      status: 'success',
      success: true,
      tokens: [],
      errors: [],
      syntaxErrors: [],
      ast: {
        id: 'n0',
        tipo: 'PROGRAMA',
        rotulo: 'Programa',
        linha: 1,
        coluna: 1,
        fimLinha: 1,
        fimColuna: 11,
        filhos: [{
          id: 'n1',
          tipo: 'LITERAL_INTEIRO',
          rotulo: 'Literal: 10',
          regra: 'Primaria → LITERAL',
          linha: 1,
          coluna: 9,
          fimLinha: 1,
          fimColuna: 10,
          filhos: []
        }]
      },
      steps: [],
      parserExecutado: true
    }, 'let x = 10;')

    const filtro = screen.getByLabelText('Filtrar por tipo de nó')
    const painelAst = document.getElementById('result-panel-ast')
    const botao = (acao) => painelAst.querySelector(`button[data-acao="${acao}"]`)

    expect(filtro).toHaveValue('')
    expect(filtro.querySelectorAll('option')).toHaveLength(3)
    expect(botao('exportar')).not.toBeNull()
    expect(botao('recolher-tudo')).not.toBeNull()

    fireEvent.click(painelAst.querySelector('.ast-node[data-id="n1"]'))

    const mark = painelAst.querySelector('.ast-code-selecao')
    expect(mark).not.toBeNull()
    expect(mark.textContent).toBe('10')
    expect(botao('destacar-editor')).not.toBeDisabled()

    fireEvent.click(botao('destacar-editor'))
    expect(textarea.selectionStart).toBe(8)
    expect(textarea.selectionEnd).toBe(10)
  })
})

describe('Acessibilidade da análise', () => {
  async function montar() {
    const mod = await import('./main.js')
    mod.createApp()
    return {
      textarea: screen.getByPlaceholderText('Digite ou cole seu código Mini-Rust aqui...'),
      button: screen.getByRole('button', { name: /analisar código/i }),
      announcer: document.getElementById('sr-announcer')
    }
  }

  it('mantém uma região viva fora do resultado e anuncia o sucesso', async () => {
    const { textarea, button, announcer } = await montar()

    expect(announcer).toHaveAttribute('role', 'status')
    expect(announcer).toHaveAttribute('aria-live', 'polite')
    expect(announcer).toHaveAttribute('aria-atomic', 'true')
    expect(announcer.closest('#output-area')).toBeNull()

    const outputArea = document.getElementById('output-area')
    expect(outputArea).toHaveAttribute('role', 'region')
    expect(outputArea).toHaveAttribute('aria-label', 'Resultado da análise')
    expect(outputArea).toHaveAttribute('tabindex', '0')

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        status: 'success',
        message: 'Análise concluída',
        success: true,
        tokens: [
          { tipo: 'PALAVRA_RESERVADA', lexema: 'let', linha: 1, coluna: 1 },
          { tipo: 'IDENTIFICADOR', lexema: 'x', linha: 1, coluna: 5 }
        ],
        errors: [],
        syntaxErrors: [],
        ast: null,
        parserExecutado: true
      })
    })

    fireEvent.input(textarea, { target: { value: 'let x;' } })
    fireEvent.click(button)

    await waitFor(() => {
      expect(announcer).toHaveTextContent(/análise concluída com sucesso/i)
      expect(announcer).toHaveTextContent(/2 tokens reconhecidos/i)
    })
  })

  it('resume erros léxicos e sintáticos para leitores de tela', async () => {
    const { textarea, button, announcer } = await montar()

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        status: 'success',
        success: false,
        tokens: [{ tipo: 'IDENTIFICADOR', lexema: 'x', linha: 1, coluna: 1 }],
        errors: [{ tipo: 'ERRO_LEXICO', lexema: '@', linha: 1, coluna: 9, mensagem: 'Caractere não reconhecido' }],
        syntaxErrors: [],
        ast: null,
        parserExecutado: false
      })
    })

    fireEvent.input(textarea, { target: { value: 'let x = @;' } })
    fireEvent.click(button)

    await waitFor(() => {
      expect(announcer).toHaveTextContent(/1 erro léxico/i)
      expect(announcer).toHaveTextContent(/o parser não foi executado/i)
      expect(button).not.toBeDisabled()
    })

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        status: 'success',
        success: false,
        tokens: [{ tipo: 'PALAVRA_RESERVADA', lexema: 'let', linha: 1, coluna: 1 }],
        errors: [],
        syntaxErrors: [{
          tipo: 'ERRO_SINTATICO',
          lexema: '}',
          linha: 1,
          coluna: 23,
          mensagem: "Era esperado ';'",
          regra: 'Declaracao'
        }],
        ast: null,
        parserExecutado: true
      })
    })

    fireEvent.click(button)

    await waitFor(() => {
      expect(announcer).toHaveTextContent(/1 erro sintático/i)
      expect(announcer).toHaveTextContent(/1 token reconhecido/i)
    })
  })

  it('anuncia falhas de entrada e de comunicação', async () => {
    const { textarea, button, announcer } = await montar()

    fireEvent.click(button)
    await waitFor(() => {
      expect(announcer).toHaveTextContent(/informe um código-fonte antes de solicitar a análise/i)
    })

    global.fetch.mockRejectedValueOnce(new Error('Network error'))
    fireEvent.input(textarea, { target: { value: 'fn main() {}' } })
    fireEvent.click(button)

    await waitFor(() => {
      expect(announcer).toHaveTextContent(/não foi possível comunicar com o servidor/i)
    })
  })
})