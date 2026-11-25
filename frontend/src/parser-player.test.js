import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent } from '@testing-library/dom'
import { createAstPanel, setupAstView } from './ast-view.js'
import { createParserPlayer, setupParserPlayer } from './parser-player.js'

const tokens = [
  { tipo: 'PALAVRA_RESERVADA', lexema: 'let', linha: 1, coluna: 1 },
  { tipo: 'IDENTIFICADOR', lexema: 'x', linha: 1, coluna: 5 },
  { tipo: 'LITERAL_INTEIRO', lexema: '10', linha: 1, coluna: 9 }
]

const steps = [
  {
    indice: 0,
    acao: 'EXPANDIR',
    regra: 'Programa → Comando*',
    tokenIndex: 0,
    noId: null,
    pilha: ['Programa'],
    descricao: 'Expandindo Programa'
  },
  {
    indice: 1,
    acao: 'CONSUMIR',
    regra: null,
    tokenIndex: 0,
    noId: null,
    pilha: ['Programa', 'Declaracao'],
    descricao: "Consumindo 'let' (PALAVRA_RESERVADA)"
  },
  {
    indice: 2,
    acao: 'REDUZIR',
    regra: 'Primaria → LITERAL',
    tokenIndex: 2,
    noId: 'n1',
    pilha: ['Programa'],
    descricao: 'Reduzindo Primaria'
  }
]

const ast = {
  id: 'n0',
  tipo: 'PROGRAMA',
  rotulo: 'Programa',
  regra: 'Programa → Comando*',
  linha: 1,
  coluna: 1,
  filhos: [
    {
      id: 'n1',
      tipo: 'DECLARACAO_VARIAVEL',
      rotulo: 'Declaração de x',
      regra: "Declaracao → 'let' IDENT",
      linha: 1,
      coluna: 1,
      filhos: [
        {
          id: 'n2',
          tipo: 'LITERAL_INTEIRO',
          rotulo: 'Literal: 10',
          linha: 1,
          coluna: 9,
          filhos: []
        }
      ]
    }
  ]
}

function renderizar(dados = { steps, tokens }) {
  document.body.innerHTML = `<div id="output-area">${createParserPlayer(dados)}</div>`
  const area = document.getElementById('output-area')
  setupParserPlayer(area)
  return area
}

beforeEach(() => {
  document.body.innerHTML = '<div id="output-area"></div>'
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Parser player', () => {
  it('starts before the first step with safe controls', () => {
    const area = renderizar()
    const botao = (acao) => area.querySelector(`button[data-acao="${acao}"]`)

    expect(area.querySelector('.player-progress').textContent).toBe('Passo 0 de 3')
    expect(area.querySelector('.player-step')).toHaveTextContent(/simulação começará/i)
    expect(botao('reset').disabled).toBe(true)
    expect(botao('back').disabled).toBe(true)
    expect(botao('step').disabled).toBe(false)
    expect(botao('play').getAttribute('aria-pressed')).toBe('false')
  })

  it('advances, goes back and resets in a deterministic order', () => {
    const area = renderizar()
    const botao = (acao) => area.querySelector(`button[data-acao="${acao}"]`)
    const descricoes = []

    for (let passo = 0; passo < steps.length; passo += 1) {
      fireEvent.click(botao('step'))
      descricoes.push(area.querySelector('.player-descricao').textContent)
    }

    expect(descricoes).toEqual([
      'EXPANDIR — Expandindo Programa',
      "CONSUMIR — Consumindo 'let' (PALAVRA_RESERVADA)",
      'REDUZIR — Reduzindo Primaria'
    ])
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 3 de 3')
    expect(botao('step').disabled).toBe(true)
    expect(area.querySelector('.player-lista')).toHaveTextContent(/Primaria → LITERAL/)
    expect(area.querySelector('.player-lista')).toHaveTextContent(/n1/)
    expect(area.querySelector('.player-ver-no')).toHaveAttribute('data-no-id', 'n1')

    fireEvent.click(botao('back'))
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 2 de 3')
    expect(area.querySelector('.player-lista')).toHaveTextContent(/PALAVRA_RESERVADA/)

    fireEvent.click(botao('reset'))
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 0 de 3')
    expect(botao('back').disabled).toBe(true)
  })

  it('plays automatically, stops at the end and pauses on demand', () => {
    vi.useFakeTimers()
    const area = renderizar()
    const play = area.querySelector('button[data-acao="play"]')

    fireEvent.click(play)
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 1 de 3')
    expect(play.textContent).toBe('Pause')
    expect(play.getAttribute('aria-pressed')).toBe('true')

    vi.advanceTimersByTime(600)
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 2 de 3')

    vi.advanceTimersByTime(600)
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 3 de 3')
    expect(play.textContent).toBe('Play')
    expect(play.getAttribute('aria-pressed')).toBe('false')

    vi.advanceTimersByTime(1200)
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 3 de 3')
  })

  it('pauses midway and restarts from the beginning on a new play', () => {
    vi.useFakeTimers()
    const area = renderizar()
    const play = area.querySelector('button[data-acao="play"]')

    fireEvent.click(play)
    vi.advanceTimersByTime(600)
    fireEvent.click(play)
    expect(play.textContent).toBe('Play')
    vi.advanceTimersByTime(1800)
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 2 de 3')

    fireEvent.click(play)
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 3 de 3')
    expect(play.textContent).toBe('Play')

    fireEvent.click(play)
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 1 de 3')
    expect(play.textContent).toBe('Pause')

    vi.advanceTimersByTime(600)
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 2 de 3')
  })

  it('supports arrow keys for step/back and space for play/pause', () => {
    vi.useFakeTimers()
    const area = renderizar()
    const player = area.querySelector('.parser-player')
    const play = area.querySelector('button[data-acao="play"]')

    fireEvent.keyDown(player, { key: 'ArrowRight' })
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 1 de 3')

    fireEvent.keyDown(player, { key: 'ArrowLeft' })
    expect(area.querySelector('.player-progress').textContent).toBe('Passo 0 de 3')

    fireEvent.keyDown(player, { key: ' ' })
    expect(play.textContent).toBe('Pause')
    fireEvent.keyDown(player, { key: ' ' })
    expect(play.textContent).toBe('Play')
  })

  it('handles empty, malformed and malicious payloads safely', () => {
    const vazio = renderizar({ steps: [], tokens: [] })
    expect(vazio.querySelector('.player-progress').textContent).toBe('Passo 0 de 0')
    expect(vazio.querySelector('.player-step')).toHaveTextContent(/passos indisponíveis/i)
    for (const botao of vazio.querySelectorAll('button')) {
      expect(botao.disabled).toBe(true)
    }

    document.body.innerHTML = `
      <div id="output-area">
        <section class="parser-player" data-indice="-1">
          <script type="application/json" class="steps-data">{ inválido </script>
          <button type="button" data-acao="play">Play</button>
          <button type="button" data-acao="step">Avançar</button>
          <p class="player-progress"></p>
          <div class="player-step"></div>
        </section>
      </div>
    `
    expect(() => setupParserPlayer(document.getElementById('output-area'))).not.toThrow()
    expect(document.querySelector('.player-step')).toHaveTextContent(/passos indisponíveis/i)

    const malicioso = renderizar({
      steps: [{ ...steps[0], descricao: '<img src=x onerror=alert(1)>' }],
      tokens
    })
    fireEvent.click(malicioso.querySelector('button[data-acao="step"]'))
    expect(malicioso.querySelector('img')).toBeNull()
    expect(malicioso.querySelector('.player-descricao').textContent).toContain('<img')
  })

  it('reveals and selects the AST node referenced by the current step', () => {
    document.body.innerHTML = `
      <div class="analysis-panels">
        <div>${createAstPanel({ ast })}</div>
        <div>${createParserPlayer({
          steps: [{ ...steps[2], noId: 'n2' }],
          tokens
        })}</div>
      </div>
    `
    const area = document.querySelector('.analysis-panels')
    const view = area.querySelector('.ast-view')
    view.dataset.colapsados = '["raiz.0"]'
    setupAstView(area)
    setupParserPlayer(area)

    expect(area.querySelectorAll('.ast-node')).toHaveLength(2)

    fireEvent.click(area.querySelector('button[data-acao="step"]'))

    expect(view.dataset.colapsados).not.toContain('raiz.0')
    expect(area.querySelector('.ast-node[data-id="n2"]')).not.toBeNull()
    expect(area.querySelector('.ast-node[data-id="n2"]').getAttribute('class')).toContain('is-selected')
    expect(area.querySelector('.ast-node[data-id="n2"]').getAttribute('aria-current')).toBe('true')
  })
})
