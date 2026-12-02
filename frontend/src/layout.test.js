import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const arquivoCss = [
  resolve(process.cwd(), 'src/style.css'),
  resolve(process.cwd(), 'frontend/src/style.css')
].find(existsSync)

if (!arquivoCss) throw new Error('frontend/src/style.css não encontrado')

const css = readFileSync(arquivoCss, 'utf8')
const cssNormalizado = css.replace(/\s+/g, ' ')

function bloco(seletor) {
  const escapado = seletor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const encontrado = cssNormalizado.match(
    new RegExp(`(?:^|\\})\\s*${escapado}\\s*\\{([^}]*)\\}`)
  )
  if (!encontrado) throw new Error(`Bloco CSS "${seletor}" não encontrado`)
  return encontrado[1]
}

const raiz = cssNormalizado.match(/:root\s*\{([^}]*)\}/)[1]

function variavel(nome) {
  const encontrada = raiz.match(new RegExp(`--${nome}:\\s*([^;]+);`))
  if (!encontrada) throw new Error(`Variável CSS "--${nome}" não encontrada`)
  return encontrada[1].trim()
}

function canais(hex) {
  return [1, 3, 5].map((inicio) => parseInt(hex.slice(inicio, inicio + 2), 16))
}

function linear(canal) {
  const valor = canal / 255
  return valor <= 0.03928 ? valor / 12.92 : ((valor + 0.055) / 1.055) ** 2.4
}

function luminancia(hex) {
  const [r, g, b] = canais(hex)
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

function contraste(corA, corB) {
  const a = luminancia(corA)
  const b = luminancia(corB)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

function comporSobre(corRgba, fundoHex) {
  const [r, g, b, alfa] = corRgba.match(/[\d.]+/g).map(Number)
  const fundo = canais(fundoHex)
  const misturado = [r, g, b].map((canal, indice) =>
    Math.round(canal * alfa + fundo[indice] * (1 - alfa))
  )
  return `#${misturado.map((canal) => canal.toString(16).padStart(2, '0')).join('')}`
}

describe('Altura fixa da página e rolagem interna do resultado', () => {
  it('limita a página à viewport e contém o crescimento nos painéis', () => {
    expect(bloco('html, body')).toMatch(/height:\s*100%/)
    expect(bloco('body')).toMatch(/height:\s*100dvh/)
    expect(bloco('body')).toMatch(/overflow:\s*hidden/)
    expect(bloco('#app')).toMatch(/min-height:\s*0/)
    expect(bloco('#app')).toMatch(/overflow:\s*hidden/)
    expect(bloco('.main')).toMatch(/min-height:\s*0/)
    expect(bloco('.main')).toMatch(/overflow:\s*hidden/)
    expect(bloco('.main')).toMatch(/grid-template-rows:\s*minmax\(0, 1fr\)/)
    expect(bloco('.panel')).toMatch(/overflow:\s*hidden/)
    expect(bloco('.header')).toMatch(/flex-shrink:\s*0/)
    expect(bloco('.footer')).toMatch(/flex-shrink:\s*0/)
  })

  it('faz o scroll acontecer somente dentro da área de resultado', () => {
    expect(bloco('.output-panel')).toMatch(/min-height:\s*0/)
    expect(bloco('.output-area')).toMatch(/overflow:\s*auto/)
    expect(bloco('.output-area')).toMatch(/min-height:\s*0/)
    expect(bloco('.output-area')).toMatch(/flex:\s*1 1 auto/)
  })

  it('remove as alturas mínimas que expandiam editor e resultado', () => {
    expect(bloco('.code-input')).toMatch(/min-height:\s*0/)
    expect(bloco('.code-input')).toMatch(/resize:\s*none/)
    expect(bloco('.code-input')).not.toMatch(/min-height:\s*300px/)
    expect(bloco('.output-panel')).not.toMatch(/min-height:\s*400px/)
    expect(bloco('.output-area')).not.toMatch(/min-height:\s*300px/)
  })

  it('mantém a página rolável apenas na vertical quando os painéis são empilhados', () => {
    const mobile = cssNormalizado.slice(cssNormalizado.indexOf('@media (max-width: 900px)', cssNormalizado.indexOf('.footer')))
    expect(mobile).toMatch(/body \{[^}]*overflow-x:\s*hidden/)
    expect(mobile).toMatch(/body \{[^}]*overflow-y:\s*auto/)
    expect(mobile).toMatch(/#app \{[^}]*padding-left:\s*0/)
    expect(mobile).toMatch(/#app \{[^}]*padding-right:\s*0/)
    expect(mobile).toMatch(/#app, \.main, \.panel \{[^}]*overflow:\s*visible/)
    expect(mobile).toMatch(/\.panel \{[^}]*padding:\s*8px/)
    expect(mobile).toMatch(/\.main \{[^}]*grid-template-rows:\s*auto auto/)
    expect(mobile).toMatch(/\.code-input \{[^}]*min-height:\s*260px/)
    expect(mobile).toMatch(/\.output-area \{[^}]*min-height:\s*320px/)
  })

  it('empilha sem crescer a página na horizontal e permite quebrar os controles da AST', () => {
    expect(cssNormalizado).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\)/)
    expect(bloco('.ast-controls')).toMatch(/flex-wrap:\s*wrap/)
    expect(bloco('.panel')).toMatch(/min-width:\s*0/)
  })
})

describe('Largura e espaçamento do resultado da análise', () => {
  it('alarga os blocos horizontais para espalhar o texto', () => {
    expect(bloco('#app')).toMatch(/max-width:\s*1400px/)
  })

  it('reduz as margens verticais e internas do resultado', () => {
    expect(bloco('.output-panel h2')).toMatch(/margin-bottom:\s*8px/)
    expect(bloco('.output-area')).toMatch(/padding:\s*8px 10px/)
    expect(bloco('.syntax-errors')).toMatch(/margin-bottom:\s*8px/)
    expect(bloco('.syntax-errors')).toMatch(/padding:\s*8px 10px/)
    expect(bloco('.syntax-errors h3')).toMatch(/margin:\s*0 0 6px/)
    expect(bloco('.syntax-errors ul')).toMatch(/padding-left:\s*16px/)
    expect(bloco('.syntax-errors li \+ li')).toMatch(/margin-top:\s*4px/)
    expect(bloco('.analysis-tabs')).toMatch(/margin-bottom:\s*8px/)
  })

  it('colapsa os espaços dos templates, mantendo quebras nas mensagens simples', () => {
    expect(bloco('.output-area')).toMatch(/white-space:\s*normal/)
    expect(bloco('.output-message')).toMatch(/white-space:\s*pre-wrap/)
  })
})

describe('Proporção dos painéis e margem interna', () => {
  it('reserva 40% para a entrada de código e 60% para o resultado', () => {
    expect(bloco('.main')).toMatch(
      /grid-template-columns:\s*minmax\(0, 2fr\) minmax\(0, 3fr\)/
    )
  })

  it('reduz a margem interna que delimita o conteúdo dos blocos', () => {
    expect(bloco('.panel')).toMatch(/padding:\s*10px/)
  })
})

describe('Barras de rolagem', () => {
  it('esconde as barras do visualizador da AST', () => {
    expect(bloco('.ast-svg-wrapper')).toMatch(/scrollbar-width:\s*none/)
    expect(bloco('.ast-textual')).toMatch(/scrollbar-width:\s*none/)
    expect(cssNormalizado).toMatch(
      /\.ast-svg-wrapper::-webkit-scrollbar,\s*\.ast-textual::-webkit-scrollbar\s*\{[^}]*display:\s*none/
    )
  })

  it('substitui as barras de todas as áreas roláveis por uma linha fina e sem trilho branco', () => {
    const areasRolaveis = [
      '.output-area',
      '.token-table-wrapper',
      '.source-snapshot',
      '.ast-code',
      '.code-input'
    ]

    for (const area of areasRolaveis) {
      expect(cssNormalizado).toContain(`${area}::-webkit-scrollbar`)
      expect(cssNormalizado).toContain(`${area}::-webkit-scrollbar-track`)
      expect(cssNormalizado).toContain(`${area}::-webkit-scrollbar-thumb`)
      expect(cssNormalizado).toContain(`${area}::-webkit-scrollbar-button`)
      expect(cssNormalizado).toContain(`${area}::-webkit-scrollbar-corner`)
    }

    expect(cssNormalizado).toMatch(
      /\.output-area::-webkit-scrollbar,[^}]*width:\s*6px/
    )
    expect(cssNormalizado).toMatch(
      /\.output-area::-webkit-scrollbar-track,[^}]*background:\s*transparent/
    )
    expect(cssNormalizado).toMatch(
      /\.output-area::-webkit-scrollbar-thumb,[^}]*background:\s*var\(--border\)/
    )
    expect(cssNormalizado).toMatch(
      /\.output-area::-webkit-scrollbar-button,[^}]*display:\s*none/
    )
  })

  it('mantém a barra fina no Firefox em todas as áreas roláveis', () => {
    const firefox = cssNormalizado.slice(
      cssNormalizado.indexOf('@supports not selector(::-webkit-scrollbar)')
    )
    const areasRolaveis = [
      '.output-area',
      '.token-table-wrapper',
      '.source-snapshot',
      '.ast-code',
      '.code-input'
    ]

    for (const area of areasRolaveis) {
      expect(firefox).toContain(area)
    }
    expect(firefox).toMatch(/scrollbar-width:\s*thin/)
    expect(firefox).toMatch(/scrollbar-color:\s*var\(--border\)\s*transparent/)
  })
})

describe('Contraste e foco', () => {
  it('mantém contraste WCAG AA para textos, cores semânticas e erros', () => {
    const fundoErro = comporSobre(variavel('error-bg'), variavel('bg-panel'))

    expect(contraste(variavel('text'), variavel('bg'))).toBeGreaterThanOrEqual(7)
    expect(contraste(variavel('text-muted'), variavel('bg-panel'))).toBeGreaterThanOrEqual(4.5)
    expect(contraste(variavel('accent'), variavel('bg-panel'))).toBeGreaterThanOrEqual(4.5)
    expect(contraste(variavel('success'), variavel('bg-panel'))).toBeGreaterThanOrEqual(4.5)
    expect(contraste(variavel('info'), variavel('bg-panel'))).toBeGreaterThanOrEqual(4.5)
    expect(contraste(variavel('error'), fundoErro)).toBeGreaterThanOrEqual(4.5)
  })

  it('garante limite visível e indicador de foco consistente', () => {
    expect(contraste(variavel('border-control'), variavel('bg-panel'))).toBeGreaterThanOrEqual(3)
    expect(bloco(':focus-visible')).toMatch(/outline:\s*2px solid var\(--accent\)/)
    expect(bloco('.example-select:focus-visible')).toMatch(
      /outline:\s*2px solid var\(--accent\)/
    )
    expect(bloco('.code-input:focus-visible')).toMatch(
      /outline:\s*2px solid var\(--accent\)/
    )
    expect(bloco('.ast-node:focus-visible .ast-node-forma')).toMatch(
      /stroke:\s*var\(--border-focus\)/
    )
    expect(bloco('.ast-node:focus-visible .ast-node-forma')).toMatch(
      /stroke-width:\s*4/
    )
  })
})
