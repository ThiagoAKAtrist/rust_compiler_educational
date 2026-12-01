const LARGURA_NO = 168
const ALTURA_NO = 56
const ESPACO_X = 28
const ESPACO_Y = 104
const LIMITE_TEXTO = 22
const PADDING_AST = 24
const ID_NO = /^n\d+$/
const EXPLICACOES = {
  estrutura: 'Construção da linguagem: regra reconhecida pelo parser.',
  valor: 'Nome ou literal usado em uma expressão.',
  expressao: 'Cálculo ou chamada avaliada dentro de um comando.',
  erro: 'Ponto inválido encontrado durante a análise.'
}

function escapar(texto) {
  const div = document.createElement('div')
  div.textContent = texto ?? ''
  return div.innerHTML
}

function filhosValidos(no) {
  return Array.isArray(no?.filhos) ? no.filhos : []
}

export function astValida(ast) {
  return Boolean(ast && typeof ast === 'object' && typeof ast.tipo === 'string')
}

function resumoIndisponivel(data) {
  if (data?.parserExecutado === false) {
    return 'A análise sintática não foi executada porque o código apresenta erros léxicos.'
  }
  if (Array.isArray(data?.syntaxErrors) && data.syntaxErrors.length > 0) {
    return `A AST não foi gerada porque ${data.syntaxErrors.length} erro(s) sintático(s) foram encontrados.`
  }
  return 'A AST não está disponível para esta análise.'
}

function contarNos(no) {
  return 1 + filhosValidos(no).reduce((total, filho) => total + contarNos(filho), 0)
}

function profundidadeMaxima(no) {
  const filhos = filhosValidos(no)
  return filhos.length
    ? 1 + Math.max(...filhos.map(profundidadeMaxima))
    : 0
}

function caminhoAteNo(no, noId, chave = 'raiz', ancestors = []) {
  if (no?.id === noId) return [...ancestors, chave]
  const filhos = filhosValidos(no)
  for (let indice = 0; indice < filhos.length; indice += 1) {
    const caminho = caminhoAteNo(
      filhos[indice],
      noId,
      `${chave}.${indice}`,
      [...ancestors, chave]
    )
    if (caminho) return caminho
  }
  return null
}

function categoria(tipo) {
  if (tipo === 'NO_ERRO') return 'erro'
  if (tipo.includes('LITERAL') || tipo === 'IDENTIFICADOR') return 'valor'
  if (tipo.startsWith('EXPRESSAO') || tipo === 'CHAMADA_FUNCAO') return 'expressao'
  return 'estrutura'
}

function encurtar(texto) {
  const limpo = String(texto ?? '')
  return limpo.length > LIMITE_TEXTO
    ? `${limpo.slice(0, LIMITE_TEXTO - 1)}…`
    : limpo
}

function buscarNo(no, id) {
  if (!no) return null
  if (no.id === id) return no
  for (const filho of filhosValidos(no)) {
    const encontrado = buscarNo(filho, id)
    if (encontrado) return encontrado
  }
  return null
}

function todasChaves(no, chave = 'raiz', chaves = []) {
  chaves.push(chave)
  filhosValidos(no).forEach((filho, indice) =>
    todasChaves(filho, `${chave}.${indice}`, chaves)
  )
  return chaves
}

function tiposUnicos(no, tipos = new Set()) {
  if (no?.tipo) tipos.add(no.tipo)
  filhosValidos(no).forEach((filho) => tiposUnicos(filho, tipos))
  return tipos
}

function contemTipo(no, filtro) {
  if (no?.tipo === filtro) return true
  return filhosValidos(no).some((filho) => contemTipo(filho, filtro))
}

function filhosFiltrados(no, filtro) {
  const filhos = filhosValidos(no)
  return filtro ? filhos.filter((filho) => contemTipo(filho, filtro)) : filhos
}

function offsetPorPosicao(codigo, linha, coluna) {
  if (!Number.isInteger(linha) || linha < 1) return null
  const linhas = Array.isArray(codigo) ? codigo : String(codigo ?? '').split('\n')
  if (linha > linhas.length) return null
  let offset = 0
  for (let indice = 0; indice < linha - 1; indice += 1) {
    offset += linhas[indice].length + 1
  }
  if (!Number.isInteger(coluna) || coluna < 1) return offset
  return offset + Math.min(coluna - 1, linhas[linha - 1].length)
}

function trechoNo(codigo, no) {
  const inicio = offsetPorPosicao(codigo, no?.linha, no?.coluna)
  const bruto = offsetPorPosicao(codigo, no?.fimLinha, no?.fimColuna)
  if (inicio === null || bruto === null) return null
  const fim = Math.min(String(codigo ?? '').length, Math.max(inicio + 1, bruto + 1))
  return { inicio, fim }
}

function calcularLayout(no, profundidade, estado, colapsados, filtro, chave = 'raiz') {
  const visiveis = colapsados.has(chave)
    ? []
    : filhosFiltrados(no, filtro)
  const filhos = visiveis.map((filho, indice) =>
    calcularLayout(filho, profundidade + 1, estado, colapsados, filtro, `${chave}.${indice}`)
  )
  const x = filhos.length
    ? (filhos[0].x + filhos.at(-1).x) / 2
    : estado.coluna++ * (LARGURA_NO + ESPACO_X)
  const y = profundidade * ESPACO_Y

  estado.colunas = Math.max(estado.colunas, estado.coluna)
  estado.profundidade = Math.max(estado.profundidade, profundidade)

  return { no, chave, x, y, filhos }
}

function limitesLayout(layout, caixa) {
  // maior que a metade das formas (elipse usa rx=88) para nunca cortar o nó
  caixa.minX = Math.min(caixa.minX, layout.x - 92)
  caixa.maxX = Math.max(caixa.maxX, layout.x + 92)
  caixa.minY = Math.min(caixa.minY, layout.y - 32)
  // inclui o indicador "+N filho(s)" desenhado abaixo do nó
  caixa.maxY = Math.max(caixa.maxY, layout.y + 56)
  layout.filhos.forEach((filho) => limitesLayout(filho, caixa))
  return caixa
}

function descricaoNo(no) {
  const rotulo = no.rotulo ?? no.tipo
  const posicao = `${no.linha ?? '—'}:${no.coluna ?? '—'} → ${no.fimLinha ?? '—'}:${no.fimColuna ?? '—'}`
  return `${rotulo}\nRegra: ${no.regra ?? '—'}\nPosição: ${posicao}`
}

function desenharForma(layout, classe) {
  const { x, y } = layout
  if (classe === 'valor') {
    return `<polygon class="ast-node-forma" points="${x},${y - 28} ${x + 84},${y} ${x},${y + 28} ${x - 84},${y}" />`
  }
  if (classe === 'expressao') {
    return `<ellipse class="ast-node-forma" cx="${x}" cy="${y}" rx="88" ry="28" />`
  }
  return `<rect class="ast-node-forma" x="${x - 84}" y="${y - 28}" width="168" height="56" rx="8" />`
}

function desenharNo(layout, colapsados) {
  const { no, chave, x, y, filhos } = layout
  const classe = categoria(no.tipo)
  const ocultos = Math.max(0, filhosValidos(no).length - filhos.length)
  const titulo = escapar(descricaoNo(no))
  const rotulo = escapar(encurtar(no.rotulo ?? no.tipo))
  const tipo = escapar(encurtar(no.tipo))
  const indicador = ocultos > 0
    ? `<text class="ast-node-indicador" x="${x}" y="${y + 43}" text-anchor="middle">+${ocultos} filho(s)</text>`
    : ''

  return `
    <g class="ast-node ast-node--${classe}${colapsados.has(chave) ? ' is-collapsed' : ''}"
       data-chave="${escapar(chave)}" data-id="${escapar(no.id ?? '')}"
       role="button" tabindex="0"
       aria-label="${escapar(`${no.rotulo ?? no.tipo} (${no.tipo})`)}">
      <title>${titulo}</title>
      ${desenharForma(layout, classe)}
      <text class="ast-node-rotulo" x="${x}" y="${y - 2}" text-anchor="middle">${rotulo}</text>
      <text class="ast-node-tipo" x="${x}" y="${y + 16}" text-anchor="middle">${tipo}</text>
      ${indicador}
    </g>
  `
}

function desenharArestas(layouts) {
  return layouts.flatMap((layout) => layout.filhos.map((filho) => `
    <line class="ast-aresta" x1="${layout.x}" y1="${layout.y + 28}"
          x2="${filho.x}" y2="${filho.y - 28}" />
  `)).concat(layouts.flatMap((layout) => desenharArestas(layout.filhos))).join('')
}

function desenharTodosOsNos(layouts, colapsados) {
  return layouts.map((layout) =>
    desenharNo(layout, colapsados) + desenharTodosOsNos(layout.filhos, colapsados)
  ).join('')
}

function conteudoGrafico(ast, colapsados, filtro) {
  const estado = { coluna: 0, colunas: 0, profundidade: 0 }
  const raiz = calcularLayout(ast, 0, estado, colapsados, filtro)
  const layouts = [raiz]
  const caixa = limitesLayout(raiz, {
    minX: Infinity,
    maxX: -Infinity,
    minY: Infinity,
    maxY: -Infinity
  })
  const largura = caixa.maxX - caixa.minX + 2 * PADDING_AST
  const altura = caixa.maxY - caixa.minY + 2 * PADDING_AST
  const viewBox = `${caixa.minX - PADDING_AST} ${caixa.minY - PADDING_AST} ${largura} ${altura}`

  return `
    <div class="ast-controls" role="group" aria-label="Controles da árvore">
      <button type="button" data-acao="expandir-tudo">Expandir tudo</button>
      <button type="button" data-acao="recolher-tudo">Recolher tudo</button>
      <button type="button" data-acao="zoom" data-zoom="in" aria-label="Aumentar zoom">+</button>
      <button type="button" data-acao="zoom" data-zoom="out" aria-label="Diminuir zoom">−</button>
      <button type="button" data-acao="zoom" data-zoom="reset" aria-label="Restaurar zoom">100%</button>
    </div>
    <div class="ast-svg-wrapper">
      <svg class="ast-svg" viewBox="${viewBox}" width="${largura}" height="${altura}"
           data-largura="${largura}" data-altura="${altura}" aria-label="Árvore sintática abstrata">
        <g class="ast-arestas">${desenharArestas(layouts)}</g>
        <g class="ast-nos">${desenharTodosOsNos(layouts, colapsados)}</g>
      </svg>
    </div>
    <p class="ast-dica">Clique em um nó (ou pressione Enter) para recolher/expandir seus filhos; arraste a área da árvore para navegar.</p>
  `
}

function conteudoTextual(ast, colapsados, filtro, chave = 'raiz', nivel = 0, linhas = []) {
  const filhosVisiveis = colapsados.has(chave) ? [] : filhosFiltrados(ast, filtro)
  const posicao = `${ast.linha ?? '—'}:${ast.coluna ?? '—'} → ${ast.fimLinha ?? '—'}:${ast.fimColuna ?? '—'}`
  linhas.push(`${'  '.repeat(nivel)}└─ ${ast.tipo} — ${ast.rotulo ?? ''} (${posicao})`)
  if (ast.regra) linhas.push(`${'  '.repeat(nivel + 1)}regra: ${ast.regra}`)
  filhosVisiveis.forEach((filho, indice) =>
    conteudoTextual(filho, colapsados, filtro, `${chave}.${indice}`, nivel + 1, linhas)
  )
  const ocultos = filhosValidos(ast).length - filhosVisiveis.length
  if (ocultos > 0) linhas.push(`${'  '.repeat(nivel + 1)}… ${ocultos} filho(s) recolhido(s)`)
  return linhas.map((linha) => escapar(linha)).join('\n')
}

function codigoDaView(view) {
  try {
    return JSON.parse(view.querySelector('.code-data')?.textContent || '""')
  } catch {
    return ''
  }
}

function atualizarDetalhes(view, ast) {
  const destino = view.querySelector('.ast-detalhes')
  if (!destino) return

  const id = view.dataset.selecionado
  const no = ID_NO.test(id ?? '') ? buscarNo(ast, id) : null
  if (!no) {
    destino.innerHTML = '<p class="ast-detalhes-vazio">Selecione um nó para ver sua regra, posição e explicação.</p>'
    return
  }

  const classe = categoria(no.tipo)
  const posicao = `${no.linha ?? '—'}:${no.coluna ?? '—'} até ${no.fimLinha ?? '—'}:${no.fimColuna ?? '—'}`
  destino.innerHTML = `
    <h4>${escapar(no.rotulo ?? no.tipo)}</h4>
    <dl class="ast-detalhes-lista">
      <div><dt>Tipo</dt><dd><code>${escapar(no.tipo)}</code></dd></div>
      <div><dt>Categoria</dt><dd>${escapar(classe)} — ${escapar(EXPLICACOES[classe])}</dd></div>
      <div><dt>Regra</dt><dd>${escapar(no.regra ?? '—')}</dd></div>
      <div><dt>Posição</dt><dd>${escapar(posicao)}</dd></div>
    </dl>
  `
}

function atualizarCodigo(view, ast) {
  const destino = view.querySelector('.ast-code')
  const botaoEditor = view.querySelector('button[data-acao="destacar-editor"]')
  if (!destino) return

  const codigo = codigoDaView(view)
  if (!codigo) {
    destino.innerHTML = '<span class="ast-code-vazio">Código-fonte indisponível nesta resposta.</span>'
    if (botaoEditor) botaoEditor.disabled = true
    view.dataset.trechoInicio = ''
    view.dataset.trechoFim = ''
    return
  }

  const id = view.dataset.selecionado
  const no = ID_NO.test(id ?? '') ? buscarNo(ast, id) : null
  const trecho = no ? trechoNo(codigo, no) : null
  if (!trecho) {
    destino.innerHTML = `<code>${escapar(codigo)}</code>`
    if (botaoEditor) botaoEditor.disabled = true
    view.dataset.trechoInicio = ''
    view.dataset.trechoFim = ''
    return
  }

  destino.innerHTML = `
    <code>${escapar(codigo.slice(0, trecho.inicio))}<mark class="ast-code-selecao"
      data-no-id="${escapar(no.id)}" role="button" tabindex="0"
      aria-label="Selecionar nó ${escapar(no.rotulo ?? no.tipo)}">${escapar(codigo.slice(trecho.inicio, trecho.fim))}</mark>${escapar(codigo.slice(trecho.fim))}</code>
  `
  if (botaoEditor) botaoEditor.disabled = false
  view.dataset.trechoInicio = String(trecho.inicio)
  view.dataset.trechoFim = String(trecho.fim)
}

function renderizarConteudo(view, ast) {
  const colapsados = new Set(JSON.parse(view.dataset.colapsados || '[]'))
  const filtro = view.dataset.filtro || ''
  const conteudo = view.dataset.view === 'textual'
    ? `<pre class="ast-textual" aria-label="Árvore sintática em formato textual">${conteudoTextual(ast, colapsados, filtro)}</pre>`
    : conteudoGrafico(ast, colapsados, filtro)

  view.querySelector('.ast-content').innerHTML = conteudo

  const selecionado = view.dataset.selecionado
  if (ID_NO.test(selecionado ?? '')) {
    const alvo = view.querySelector(`.ast-node[data-id="${selecionado}"]`)
    if (alvo) {
      alvo.classList.add('is-selected')
      alvo.setAttribute('aria-current', 'true')
    }
  }

  const zoom = Number(view.dataset.zoom || '1')
  const svg = view.querySelector('.ast-svg')
  if (svg) {
    const largura = Number(svg.dataset.largura)
    const altura = Number(svg.dataset.altura)
    if (Number.isFinite(largura) && Number.isFinite(altura) && largura > 0 && altura > 0) {
      svg.style.width = `${largura * zoom}px`
      svg.style.height = `${altura * zoom}px`
    }
  }
  atualizarDetalhes(view, ast)
  atualizarCodigo(view, ast)
}

export function createAstPanel(data) {
  if (!astValida(data?.ast)) {
    return `<div class="ast-empty"><p>${escapar(resumoIndisponivel(data))}</p></div>`
  }

  const ast = data.ast
  const json = JSON.stringify(ast).replace(/</g, '\\u003c')
  const codigo = typeof data.receivedCode === 'string'
    ? data.receivedCode
    : typeof data.code === 'string'
      ? data.code
      : ''
  const codigoJson = JSON.stringify(codigo).replace(/</g, '\\u003c')
  const totalNos = contarNos(ast)
  const profundidade = profundidadeMaxima(ast)
  const opcoes = [...tiposUnicos(ast)]
    .sort()
    .map((tipo) => `<option value="${escapar(tipo)}">${escapar(tipo)}</option>`)
    .join('')

  return `
    <div class="ast-view" data-view="grafica" data-colapsados="[]" data-zoom="1"
         data-filtro="" data-selecionado="" data-trecho-inicio="" data-trecho-fim="">
      <script type="application/json" class="ast-data">${json}</script>
      <script type="application/json" class="code-data">${codigoJson}</script>
      <details class="concept-accordion ast-explanation">
        <summary>Como ler a árvore</summary>
        <div class="concept-accordion-conteudo">
          <p><strong>AST</strong> é a Árvore Sintática Abstrata: o nó
          <strong>Programa</strong> é a raiz, e cada nó abaixo dele representa
          uma construção da linguagem; seus filhos são as partes que compõem
          essa construção.</p>
          <p><strong>Tipo</strong>, <strong>rótulo</strong> e <strong>regra</strong>
          identificam o nó e a produção gramatical reconhecida.
          <strong>Linha</strong> e <strong>coluna</strong> localizam o trecho no
          código, e a posição na árvore reflete a precedência — em
          <code>10 + 5 * 2</code>, a multiplicação fica abaixo da adição.</p>
          <p>Clique em um nó, ou pressione <strong>Enter</strong>, para
          recolher ou expandir seus filhos. A aba <strong>Tokens</strong>
          mostra a sequência linear reconhecida antes da árvore.</p>
        </div>
      </details>
      <p class="ast-summary">${totalNos} nó(s) · profundidade ${profundidade}</p>
      <div class="ast-tools">
        <label class="ast-filtro-label" for="ast-filtro">Filtrar por tipo de nó</label>
        <select id="ast-filtro" class="ast-filtro">
          <option value="">Todos os tipos</option>
          ${opcoes}
        </select>
        <button type="button" data-acao="exportar">Exportar JSON</button>
      </div>
      <p class="ast-status" role="status"></p>
      <div class="ast-view-switch" role="group" aria-label="Modo de visualização da AST">
        <button type="button" data-view="grafica" aria-pressed="true">Visualização gráfica</button>
        <button type="button" data-view="textual" aria-pressed="false">Visualização textual</button>
      </div>
      <div class="ast-content"></div>
      <section class="ast-code-panel" aria-labelledby="ast-code-title">
        <h4 id="ast-code-title">Trecho correspondente no código</h4>
        <pre class="ast-code"></pre>
        <button type="button" data-acao="destacar-editor" disabled>Selecionar no editor</button>
      </section>
      <section class="ast-detalhes" aria-live="polite" aria-label="Detalhes do nó selecionado"></section>
    </div>
  `
}

function alternarNo(view, chave, ast) {
  const colapsados = new Set(JSON.parse(view.dataset.colapsados || '[]'))
  if (colapsados.has(chave)) colapsados.delete(chave)
  else colapsados.add(chave)
  view.dataset.colapsados = JSON.stringify([...colapsados])
  renderizarConteudo(view, ast)
}

function ajustarZoom(view, acao, ast) {
  const atual = Number(view.dataset.zoom || '1')
  const proximo = acao === 'in'
    ? Math.min(2, Number((atual + 0.25).toFixed(2)))
    : acao === 'out'
      ? Math.max(0.5, Number((atual - 0.25).toFixed(2)))
      : 1
  view.dataset.zoom = String(proximo)
  renderizarConteudo(view, ast)
}

export function selecionarNoAst(root, noId) {
  const view = root?.classList?.contains?.('ast-view')
    ? root
    : root?.querySelector?.('.ast-view')
  if (!view) return false

  let ast = null
  try {
    ast = JSON.parse(view.querySelector('.ast-data')?.textContent || 'null')
  } catch {
    ast = null
  }
  if (!astValida(ast)) return false

  const colapsados = new Set(JSON.parse(view.dataset.colapsados || '[]'))
  if (ID_NO.test(noId ?? '')) {
    const caminho = caminhoAteNo(ast, noId)
    if (!caminho) return false
    const selecionadoNo = buscarNo(ast, noId)
    if (view.dataset.filtro && selecionadoNo?.tipo !== view.dataset.filtro) {
      view.dataset.filtro = ''
      const filtroSelect = view.querySelector('.ast-filtro')
      if (filtroSelect) filtroSelect.value = ''
    }
    caminho.forEach((chave) => colapsados.delete(chave))
    view.dataset.colapsados = JSON.stringify([...colapsados])
    view.dataset.selecionado = noId
  } else {
    view.dataset.selecionado = ''
  }

  renderizarConteudo(view, ast)
  const alvo = ID_NO.test(noId ?? '')
    ? view.querySelector(`.ast-node[data-id="${noId}"]`)
    : null
  return Boolean(alvo)
}

function exportarAst(view, ast) {
  const json = JSON.stringify(ast, null, 2)
  view.dispatchEvent(new CustomEvent('ast:export', {
    bubbles: true,
    detail: { json }
  }))

  const status = view.querySelector('.ast-status')
  if (status) status.textContent = `AST exportada em JSON (${json.length} caracteres).`

  if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'ast-mini-rust.json'
    link.click()
    URL.revokeObjectURL(url)
  }
}

function alternarTodos(view, ast, recolher) {
  const chaves = todasChaves(ast).filter((chave) => chave !== 'raiz')
  view.dataset.colapsados = JSON.stringify(recolher ? chaves : [])
  renderizarConteudo(view, ast)
}

export function setupAstView(root) {
  const view = root?.querySelector?.('.ast-view')
  if (!view) return

  let ast = null
  try {
    ast = JSON.parse(view.querySelector('.ast-data')?.textContent || 'null')
  } catch {
    ast = null
  }
  if (!astValida(ast)) return

  renderizarConteudo(view, ast)

  let ignorarProximoClique = false

  view.addEventListener('click', (evento) => {
    if (ignorarProximoClique) {
      ignorarProximoClique = false
      return
    }

    const botaoModo = evento.target.closest?.('button[data-view]')
    if (botaoModo && botaoModo.dataset.view) {
      view.dataset.view = botaoModo.dataset.view
      view.querySelectorAll('button[data-view]').forEach((botao) => {
        botao.setAttribute('aria-pressed', String(botao.dataset.view === view.dataset.view))
      })
      renderizarConteudo(view, ast)
      return
    }

    const botaoAcao = evento.target.closest?.('button[data-acao]')
    if (botaoAcao) {
      const acao = botaoAcao.dataset.acao
      if (acao === 'expandir-tudo') return alternarTodos(view, ast, false)
      if (acao === 'recolher-tudo') return alternarTodos(view, ast, true)
      if (acao === 'exportar') return exportarAst(view, ast)
      if (acao === 'destacar-editor') {
        const inicio = Number(view.dataset.trechoInicio)
        const fim = Number(view.dataset.trechoFim)
        if (Number.isInteger(inicio) && Number.isInteger(fim)) {
          view.dispatchEvent(new CustomEvent('mini-rust:selecionar-trecho', {
            bubbles: true,
            detail: { inicio, fim }
          }))
        }
        return
      }
    }

    const botaoZoom = evento.target.closest?.('button[data-zoom]')
    if (botaoZoom) {
      ajustarZoom(view, botaoZoom.dataset.zoom, ast)
      return
    }

    const marco = evento.target.closest?.('.ast-code-selecao')
    if (marco) {
      selecionarNoAst(view, marco.dataset.noId)
      return
    }

    const no = evento.target.closest?.('.ast-node')
    if (no) {
      view.dataset.selecionado = no.dataset.id ?? ''
      alternarNo(view, no.dataset.chave, ast)
    }
  })

  view.addEventListener('keydown', (evento) => {
    const marco = evento.target.closest?.('.ast-code-selecao')
    if (marco && (evento.key === 'Enter' || evento.key === ' ')) {
      evento.preventDefault()
      selecionarNoAst(view, marco.dataset.noId)
      return
    }

    const no = evento.target.closest?.('.ast-node')
    if (no && ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(evento.key)) {
      evento.preventDefault()
      const nos = [...view.querySelectorAll('.ast-node')]
      const atual = nos.indexOf(no)
      const passo = evento.key === 'ArrowRight' || evento.key === 'ArrowDown' ? 1 : -1
      nos[(atual + passo + nos.length) % nos.length]?.focus()
      return
    }

    if (evento.key !== 'Enter' && evento.key !== ' ') return
    if (!no) return
    evento.preventDefault()
    view.dataset.selecionado = no.dataset.id ?? ''
    alternarNo(view, no.dataset.chave, ast)
  })

  view.addEventListener('change', (evento) => {
    if (!evento.target.matches?.('.ast-filtro')) return
    view.dataset.filtro = evento.target.value
    renderizarConteudo(view, ast)
  })

  let arrasto = null

  const moverArrasto = (evento) => {
    if (!arrasto) return
    const dx = evento.clientX - arrasto.x
    const dy = evento.clientY - arrasto.y
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) arrasto.moveu = true
    arrasto.wrapper.scrollLeft = arrasto.esquerda - dx
    arrasto.wrapper.scrollTop = arrasto.topo - dy
  }

  const finalizarArrasto = () => {
    if (!arrasto) return
    arrasto.wrapper.classList.remove('is-panning')
    ignorarProximoClique = arrasto.moveu
    arrasto = null
  }

  view.addEventListener('mousedown', (evento) => {
    if (evento.button) return
    if (!evento.target.closest?.('.ast-svg-wrapper')) return
    const wrapper = view.querySelector('.ast-svg-wrapper')
    if (!wrapper) return
    ignorarProximoClique = false
    arrasto = {
      wrapper,
      x: evento.clientX,
      y: evento.clientY,
      esquerda: wrapper.scrollLeft,
      topo: wrapper.scrollTop,
      moveu: false
    }
    wrapper.classList.add('is-panning')
  })

  const documento = view.ownerDocument
  documento.addEventListener('mousemove', moverArrasto)
  documento.addEventListener('mouseup', finalizarArrasto)
}
