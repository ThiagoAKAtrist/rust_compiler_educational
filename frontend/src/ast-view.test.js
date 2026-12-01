import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent } from '@testing-library/dom'
import { createAstPanel, selecionarNoAst, setupAstView } from './ast-view.js'

const codigo = 'let x = 10;'

const ast = {
  id: 'n0',
  tipo: 'PROGRAMA',
  rotulo: 'Programa',
  regra: 'Programa → Comando*',
  linha: 1,
  coluna: 1,
  fimLinha: 1,
  fimColuna: 11,
  filhos: [
    {
      id: 'n1',
      tipo: 'DECLARACAO_VARIAVEL',
      rotulo: 'Declaração de x',
      regra: "Declaracao → 'let' IDENT '=' Expressao ';'",
      linha: 1,
      coluna: 1,
      fimLinha: 1,
      fimColuna: 11,
      filhos: [
        {
          id: 'n2',
          tipo: 'LITERAL_INTEIRO',
          rotulo: 'Literal: 10',
          regra: 'Primaria → LITERAL',
          linha: 1,
          coluna: 9,
          fimLinha: 1,
          fimColuna: 10,
          filhos: []
        }
      ]
    }
  ]
}

function renderizar(payload = { ast, receivedCode: codigo }) {
  document.body.innerHTML = `<div id="output-area">${createAstPanel(payload)}</div>`
  const area = document.getElementById('output-area')
  setupAstView(area)
  return area
}

beforeEach(() => {
  document.body.innerHTML = '<div id="output-area"></div>'
})

describe('AST visualization', () => {
  it('renders an accessible graphical tree with rules, node ids and edges', () => {
    const area = renderizar()

    expect(area.querySelector('.ast-svg')).not.toBeNull()
    expect(area.querySelectorAll('.ast-node')).toHaveLength(3)
    expect(area.querySelectorAll('.ast-aresta')).toHaveLength(2)
    expect(area.querySelector('.ast-node--valor')).not.toBeNull()
    expect(area.querySelector('.ast-node').dataset.id).toBe('n0')
    expect(area.querySelector('.ast-node title').textContent).toContain('Programa → Comando*')
    expect(area.querySelector('.ast-summary').textContent).toContain('3 nó(s)')
    const explicacao = area.querySelector('.ast-explanation')
    expect(explicacao.tagName).toBe('DETAILS')
    expect(explicacao).not.toHaveAttribute('open')
    expect(explicacao.querySelector('summary')).toHaveTextContent('Como ler a árvore')
    expect(explicacao).toHaveTextContent(/multiplicação fica abaixo da adição/i)
    expect(explicacao).toHaveTextContent(/sequência linear reconhecida antes da árvore/i)
  })

  it('switches to the indented textual view and back', () => {
    const area = renderizar()

    fireEvent.click(area.querySelector('button[data-view="textual"]'))

    expect(area.querySelector('.ast-textual')).not.toBeNull()
    expect(area.querySelector('.ast-textual').textContent).toContain('PROGRAMA')
    expect(area.querySelector('.ast-textual').textContent).toContain('regra: Programa → Comando*')
    expect(area.querySelector('.ast-svg')).toBeNull()
    expect(area.querySelector('button[data-view="textual"]').getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(area.querySelector('button[data-view="grafica"]'))
    expect(area.querySelector('.ast-svg')).not.toBeNull()
  })

  it('collapses and expands a node by click and by keyboard', () => {
    const area = renderizar()
    const noPai = area.querySelector('.ast-node[data-id="n1"]')

    expect(area.querySelectorAll('.ast-node')).toHaveLength(3)
    fireEvent.click(noPai)
    expect(area.querySelectorAll('.ast-node')).toHaveLength(2)
    expect(area.querySelector('.ast-node[data-id="n1"]').getAttribute('class')).toContain('is-collapsed')

    fireEvent.keyDown(area.querySelector('.ast-node[data-id="n1"]'), { key: 'Enter' })
    expect(area.querySelectorAll('.ast-node')).toHaveLength(3)
  })

  it('changes zoom by resizing the diagram so it can be panned', () => {
    const area = renderizar()
    const svgBase = area.querySelector('.ast-svg')
    const largura = Number(svgBase.dataset.largura)
    const altura = Number(svgBase.dataset.altura)
    expect(largura).toBeGreaterThan(0)
    expect(altura).toBeGreaterThan(0)

    fireEvent.click(area.querySelector('button[data-zoom="in"]'))
    const ampliado = area.querySelector('.ast-svg')
    expect(ampliado.style.width).toBe(`${largura * 1.25}px`)
    expect(ampliado.style.height).toBe(`${altura * 1.25}px`)

    fireEvent.click(area.querySelector('button[data-zoom="reset"]'))
    expect(area.querySelector('.ast-svg').style.width).toBe(`${largura}px`)
  })

  it('escapes dynamic text instead of injecting HTML', () => {
    const malicioso = {
      ...ast,
      rotulo: '<img src=x onerror=alert(1)>',
      filhos: []
    }
    const area = renderizar({ ast: malicioso })

    expect(area.querySelector('img')).toBeNull()
    expect(area.querySelector('.ast-node').getAttribute('aria-label')).toContain('<img')
    expect(area.querySelector('.ast-node title').textContent).toContain('<img')
  })

  it('reports unavailable AST without throwing for missing or malformed data', () => {
    const semAst = renderizar({
      parserExecutado: false,
      ast: null,
      syntaxErrors: []
    })
    expect(semAst.querySelector('.ast-empty')).toHaveTextContent(/não foi executada/i)

    const comErro = renderizar({
      ast: null,
      syntaxErrors: [{ mensagem: 'Erro sintático' }]
    })
    expect(comErro.querySelector('.ast-empty')).toHaveTextContent(/1 erro\(s\) sintático\(s\)/i)

    document.body.innerHTML = `
      <div id="output-area">
        <div class="ast-view" data-view="grafica" data-colapsados="[]" data-zoom="1">
          <script type="application/json" class="ast-data">{ inválido </script>
          <div class="ast-content"></div>
        </div>
      </div>
    `
    expect(() => setupAstView(document.getElementById('output-area'))).not.toThrow()
    expect(document.querySelector('.ast-content').innerHTML).toBe('')
  })
})

describe('AST tools, cross-highlighting and accessibility', () => {
  it('expands and collapses the entire tree with one command each', () => {
    const area = renderizar()

    fireEvent.click(area.querySelector('button[data-acao="recolher-tudo"]'))
    expect(area.querySelectorAll('.ast-node')).toHaveLength(2)
    expect(area.querySelector('.ast-node[data-id="n2"]')).toBeNull()

    fireEvent.click(area.querySelector('button[data-acao="expandir-tudo"]'))
    expect(area.querySelectorAll('.ast-node')).toHaveLength(3)
    expect(area.querySelector('.ast-node[data-id="n2"]')).not.toBeNull()
  })

  it('filters by node type in both graphical and textual views', () => {
    const astFiltravel = {
      id: 'n0',
      tipo: 'PROGRAMA',
      rotulo: 'Programa',
      filhos: [
        {
          id: 'n1',
          tipo: 'DECLARACAO_VARIAVEL',
          rotulo: 'Declaração',
          filhos: [{ id: 'n2', tipo: 'LITERAL_INTEIRO', rotulo: 'Literal', filhos: [] }]
        },
        { id: 'n3', tipo: 'FUNCAO', rotulo: 'Função', filhos: [] }
      ]
    }
    const area = renderizar({ ast: astFiltravel, receivedCode: codigo })
    const filtro = area.querySelector('.ast-filtro')

    fireEvent.change(filtro, { target: { value: 'LITERAL_INTEIRO' } })

    expect(area.querySelector('.ast-node[data-id="n3"]')).toBeNull()
    expect(area.querySelector('.ast-node[data-id="n2"]')).not.toBeNull()
    expect(area.querySelector('.ast-node[data-id="n1"]')).not.toBeNull()

    fireEvent.click(area.querySelector('button[data-view="textual"]'))
    expect(area.querySelector('.ast-textual').textContent).toContain('LITERAL_INTEIRO')
    expect(area.querySelector('.ast-textual').textContent).not.toContain('FUNCAO')

    fireEvent.change(area.querySelector('.ast-filtro'), { target: { value: '' } })
    expect(area.querySelector('.ast-textual').textContent).toContain('FUNCAO')
  })

  it('exports the AST as JSON and announces the export accessibly', () => {
    const area = renderizar()
    let exported = null
    area.addEventListener('ast:export', (evento) => {
      exported = evento.detail.json
    })

    fireEvent.click(area.querySelector('button[data-acao="exportar"]'))

    expect(JSON.parse(exported)).toEqual(ast)
    expect(area.querySelector('.ast-status')).toHaveTextContent(/AST exportada em JSON/i)
  })

  it('highlights the source fragment for a node and returns to the node from the code', () => {
    const area = renderizar()
    const eventos = []
    area.addEventListener('mini-rust:selecionar-trecho', (evento) => {
      eventos.push(evento.detail)
    })

    expect(area.querySelector('.ast-code-selecao')).toBeNull()
    selecionarNoAst(area, 'n2')

    const mark = area.querySelector('.ast-code-selecao')
    expect(mark.textContent).toBe('10')
    expect(mark.dataset.noId).toBe('n2')
    expect(area.querySelector('.ast-detalhes')).toHaveTextContent(/LITERAL_INTEIRO/)
    expect(area.querySelector('.ast-detalhes')).toHaveTextContent(/Primaria → LITERAL/)

    selecionarNoAst(area, 'n1')
    expect(area.querySelector('.ast-code-selecao').textContent).toBe('let x = 10;')

    selecionarNoAst(area, 'n2')
    const markN2 = area.querySelector('.ast-code-selecao')
    area.querySelector('.ast-view').dataset.selecionado = 'n1'

    fireEvent.click(markN2)
    expect(area.querySelector('.ast-code-selecao').textContent).toBe('10')
    expect(area.querySelector('.ast-node[data-id="n2"]').getAttribute('class')).toContain('is-selected')

    fireEvent.click(area.querySelector('button[data-acao="destacar-editor"]'))
    expect(eventos).toHaveLength(1)
    expect(eventos[0]).toEqual({ inicio: 8, fim: 10 })
  })

  it('moves focus between nodes with arrow keys and pans the diagram by dragging', () => {
    const area = renderizar()
    const nos = [...area.querySelectorAll('.ast-node')]
    nos[0].focus()

    fireEvent.keyDown(nos[0], { key: 'ArrowRight' })
    expect(document.activeElement).toBe(nos[1])

    const wrapper = area.querySelector('.ast-svg-wrapper')
    fireEvent.mouseDown(wrapper, { clientX: 100, clientY: 10 })
    expect(wrapper.classList.contains('is-panning')).toBe(true)
    fireEvent.mouseMove(wrapper, { clientX: 40, clientY: 10 })
    expect(wrapper.scrollLeft).toBe(60)

    fireEvent.mouseUp(wrapper)
    expect(wrapper.classList.contains('is-panning')).toBe(false)
    fireEvent.mouseMove(wrapper, { clientX: 10, clientY: 10 })
    expect(wrapper.scrollLeft).toBe(60)
  })

  it('does not collapse nodes when the drag moved the diagram', () => {
    const area = renderizar()
    const noPai = area.querySelector('.ast-node[data-id="n1"]')

    fireEvent.mouseDown(noPai, { clientX: 100, clientY: 10 })
    fireEvent.mouseMove(noPai, { clientX: 40, clientY: 10 })
    fireEvent.mouseUp(noPai)
    fireEvent.click(noPai)

    expect(area.querySelectorAll('.ast-node')).toHaveLength(3)
    expect(area.querySelector('.ast-node[data-id="n2"]')).not.toBeNull()
  })

  it('keeps every node inside the padded viewBox before and after collapsing all', () => {
    const area = renderizar()

    const dentroDoViewBox = () => {
      const [minX, minY, largura, altura] = (area.querySelector('.ast-svg')
        ?.getAttribute('viewBox') || '')
        .split(/\s+/)
        .map(Number)
      const maxX = minX + largura
      const maxY = minY + altura

      return [...area.querySelectorAll('.ast-node-forma')].every((forma) => {
        const tag = forma.tagName.toLowerCase()
        if (tag === 'rect') {
          const x = Number(forma.getAttribute('x'))
          const y = Number(forma.getAttribute('y'))
          return x >= minX && y >= minY &&
            x + Number(forma.getAttribute('width')) <= maxX &&
            y + Number(forma.getAttribute('height')) <= maxY
        }
        if (tag === 'ellipse') {
          const cx = Number(forma.getAttribute('cx'))
          const cy = Number(forma.getAttribute('cy'))
          const rx = Number(forma.getAttribute('rx'))
          const ry = Number(forma.getAttribute('ry'))
          return cx - rx >= minX && cy - ry >= minY &&
            cx + rx <= maxX && cy + ry <= maxY
        }
        return forma.getAttribute('points').trim().split(/\s+/).every((ponto) => {
          const [x, y] = ponto.split(',').map(Number)
          return x >= minX && y >= minY && x <= maxX && y <= maxY
        })
      })
    }

    expect(dentroDoViewBox()).toBe(true)

    fireEvent.click(area.querySelector('button[data-acao="recolher-tudo"]'))
    expect(area.querySelectorAll('.ast-node')).toHaveLength(2)
    expect(dentroDoViewBox()).toBe(true)
  })

  it('escapes code and details text instead of injecting HTML', () => {
    const perigoso = '<img src=x onerror=alert(1)>'
    const astPerigoso = {
      ...ast,
      rotulo: perigoso,
      filhos: []
    }
    const area = renderizar({ ast: astPerigoso, receivedCode: perigoso })
    selecionarNoAst(area, 'n0')

    expect(area.querySelector('img')).toBeNull()
    expect(area.querySelector('.ast-code').textContent).toContain(perigoso)
    expect(area.querySelector('.ast-detalhes').textContent).toContain(perigoso)
  })
})
