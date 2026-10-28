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
      expect(screen.getByRole('heading', { name: /como ler o resultado/i })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: /código e sequência de tokens/i })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: /como ler o resultado/i }).parentElement)
        .toHaveTextContent(/Token é a unidade reconhecida/i)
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

  it('should have all three Mini-Rust examples in dropdown', () => {
    const select = screen.getByLabelText('Selecionar exemplo')
    const options = select.querySelectorAll('option')
    
    expect(options).toHaveLength(4) // 1 placeholder + 3 examples
    expect(options[1].textContent).toContain('Declaração de variável')
    expect(options[2].textContent).toContain('Variável mutável')
    expect(options[3].textContent).toContain('Expressão aritmética')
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