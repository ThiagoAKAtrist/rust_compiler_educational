import { selecionarNoAst } from './ast-view.js'

const INTERVALO_MS = 600
const ID_NO = /^n\d+$/

function escapar(texto) {
  const div = document.createElement('div')
  div.textContent = texto ?? ''
  return div.innerHTML
}

function dadosValidos(data) {
  const steps = Array.isArray(data?.steps) ? data.steps : []
  const tokens = Array.isArray(data?.tokens) ? data.tokens : []
  return { steps, tokens }
}

export function createParserPlayer(data) {
  const { steps, tokens } = dadosValidos(data)
  const json = JSON.stringify({ steps, tokens }).replace(/</g, '\\u003c')

  return `
    <section class="parser-player" data-indice="-1" aria-labelledby="player-title">
      <script type="application/json" class="steps-data">${json}</script>
      <h3 id="player-title">Simulação passo a passo</h3>
      <p class="player-explanation">
        Cada passo mostra uma expansão de regra, um token consumido ou uma redução
        que constrói um nó da AST. Use os controles ou o teclado:
        <kbd>Espaço</kbd> play/pause, <kbd>seta direita</kbd> avançar e
        <kbd>seta esquerda</kbd> voltar.
      </p>
      <div class="player-controls" role="group" aria-label="Controles da simulação">
        <button type="button" data-acao="reset">Reiniciar</button>
        <button type="button" data-acao="back">Voltar</button>
        <button type="button" data-acao="play" aria-pressed="false">Play</button>
        <button type="button" data-acao="step">Avançar</button>
      </div>
      <p class="player-progress" aria-live="polite">Passo 0 de ${steps.length}</p>
      <div class="player-step" aria-live="polite"></div>
    </section>
  `
}

function tokenAtual(tokens, indice) {
  if (!Number.isInteger(indice) || indice < 0 || indice >= tokens.length) {
    return { lexema: '<EOF>', tipo: 'FIM_DE_CODIGO' }
  }
  const token = tokens[indice]
  return {
    lexema: typeof token === 'object' ? token.lexema ?? '' : token,
    tipo: typeof token === 'object' ? token.tipo ?? 'TOKEN' : 'TOKEN'
  }
}

function detalhesPasso(passo, tokens) {
  if (!passo) {
    return `
      <p class="player-vazio">A simulação começará no primeiro passo.</p>
      <dl class="player-lista">
        <div><dt>Pilha</dt><dd>—</dd></div>
        <div><dt>Token atual</dt><dd>—</dd></div>
        <div><dt>Regra</dt><dd>—</dd></div>
      </dl>
    `
  }

  const token = tokenAtual(tokens, passo.tokenIndex)
  const pilha = Array.isArray(passo.pilha) && passo.pilha.length
    ? passo.pilha.map((simbolo) => `<code>${escapar(simbolo)}</code>`).join(' <span aria-hidden="true">›</span> ')
    : '—'
  const noId = ID_NO.test(passo.noId ?? '') ? passo.noId : null

  return `
    <p class="player-descricao"><strong>${escapar(passo.acao ?? 'PASSO')}</strong> — ${escapar(passo.descricao ?? '')}</p>
    <dl class="player-lista">
      <div><dt>Pilha</dt><dd>${pilha}</dd></div>
      <div><dt>Token atual</dt><dd><code>${escapar(token.lexema)}</code> (${escapar(token.tipo)}, índice ${escapar(passo.tokenIndex ?? '—')})</dd></div>
      <div><dt>Regra</dt><dd>${escapar(passo.regra ?? '—')}</dd></div>
      <div><dt>Nó da AST</dt><dd>${noId ? `<code>${escapar(noId)}</code>` : '—'}</dd></div>
    </dl>
    ${noId ? `<button type="button" class="player-ver-no" data-no-id="${escapar(noId)}">Ver nó na AST</button>` : ''}
  `
}

export function setupParserPlayer(root) {
  const player = root?.querySelector?.('.parser-player')
  if (!player) return

  let steps = []
  let tokens = []
  try {
    const dados = JSON.parse(player.querySelector('.steps-data')?.textContent || '{}')
    ;({ steps, tokens } = dadosValidos(dados))
  } catch {
    steps = []
    tokens = []
  }

  const botao = (acao) => player.querySelector(`button[data-acao="${acao}"]`)
  const botaoPlay = botao('play')
  let timer = null
  const indiceAtual = () => Number(player.dataset.indice ?? -1)

  function atualizarBotoes() {
    const indice = indiceAtual()
    const reiniciar = botao('reset')
    const voltar = botao('back')
    const avancarBotao = botao('step')
    if (reiniciar) reiniciar.disabled = indice === -1 && !timer
    if (voltar) voltar.disabled = indice <= -1
    if (avancarBotao) avancarBotao.disabled = indice >= steps.length - 1
    if (botaoPlay) {
      botaoPlay.disabled = steps.length === 0
      botaoPlay.textContent = timer ? 'Pause' : 'Play'
      botaoPlay.setAttribute('aria-pressed', String(Boolean(timer)))
    }
  }

  function atualizar() {
    const indice = indiceAtual()
    const passo = indice >= 0 ? steps[indice] : null
    const progresso = player.querySelector('.player-progress')
    const detalhes = player.querySelector('.player-step')
    if (progresso) progresso.textContent = `Passo ${indice + 1} de ${steps.length}`
    if (detalhes) {
      detalhes.innerHTML = steps.length
        ? detalhesPasso(passo, tokens)
        : '<p class="player-vazio">Passos indisponíveis para esta análise.</p>'
    }

    const area = player.closest('.analysis-panels') ?? document
    selecionarNoAst(area, passo && ID_NO.test(passo.noId ?? '') ? passo.noId : null)
    atualizarBotoes()
  }

  function parar() {
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
    atualizarBotoes()
  }

  function avancar() {
    const indice = indiceAtual()
    if (indice < steps.length - 1) {
      player.dataset.indice = String(indice + 1)
    }
    atualizar()
    if (indiceAtual() >= steps.length - 1) parar()
  }

  function voltar() {
    const indice = indiceAtual()
    if (indice > -1) player.dataset.indice = String(indice - 1)
    atualizar()
  }

  function reiniciar() {
    parar()
    player.dataset.indice = '-1'
    atualizar()
  }

  function alternarPlay() {
    if (steps.length === 0) return
    if (timer !== null) {
      parar()
      return
    }
    if (indiceAtual() >= steps.length - 1) player.dataset.indice = '-1'
    avancar()
    if (indiceAtual() >= steps.length - 1) return
    timer = setInterval(avancar, INTERVALO_MS)
    atualizarBotoes()
  }

  player.addEventListener('click', (evento) => {
    const acao = evento.target.closest?.('button[data-acao]')?.dataset.acao
    if (acao === 'reset') return reiniciar()
    if (acao === 'back') return voltar()
    if (acao === 'step') return avancar()
    if (acao === 'play') return alternarPlay()

    if (evento.target.closest?.('button[data-no-id]')) {
      const abaAst = document.querySelector('button[data-result-tab="ast"]')
      if (abaAst) abaAst.click()
    }
  })

  player.addEventListener('keydown', (evento) => {
    if (evento.key === 'ArrowRight') {
      evento.preventDefault()
      avancar()
      return
    }
    if (evento.key === 'ArrowLeft') {
      evento.preventDefault()
      voltar()
      return
    }
    if (
      (evento.key === ' ' || evento.key === 'Spacebar') &&
      !evento.target.closest?.('button')
    ) {
      evento.preventDefault()
      alternarPlay()
    }
  })

  atualizar()
}
