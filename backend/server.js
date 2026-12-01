const express = require('express');
const cors = require('cors');
const { scan } = require('./lexer');
const { parse } = require('./parser');
const app = express();
const PORT = process.env.PORT || 5000;
const MAX_CODE_LENGTH = 10000;

app.use(cors());
app.use(express.json());

app.get('/api/status', (req, res) => {
  res.json({ message: 'Hello, World! Backend do Mini-Rust Compiler ativo!' });
});

app.post('/api/analyze', (req, res) => {
  const { code } = req.body ?? {};

  if (typeof code !== 'string' || !code.trim()) {
    return res.status(400).json({ message: 'Código não fornecido ou inválido' });
  }

  if (code.length > MAX_CODE_LENGTH) {
    return res.status(400).json({
      message: `Código excede o limite de ${MAX_CODE_LENGTH} caracteres`
    });
  }

  const lines = code.split('\n').length;
  const chars = code.length;
  const lexicalAnalysis = scan(code);
  const temErroLexico = lexicalAnalysis.errors.length > 0;
  const resultado = temErroLexico
    ? { ast: null, errors: [], steps: [], stepsTruncado: false, parserExecutado: false }
    : { ...parse(lexicalAnalysis.tokens, code), parserExecutado: true };

  const syntaxErrors = resultado.errors;
  const sucessoSintatico = resultado.parserExecutado && syntaxErrors.length === 0;
  const ast = sucessoSintatico ? resultado.ast : null;
  const tokens = lexicalAnalysis.tokens;
  const errors = lexicalAnalysis.errors;

  res.json({
    status: 'success',
    message: 'Análise léxica e sintática concluída',
    success: !temErroLexico && sucessoSintatico,
    tokens,
    errors,
    syntaxErrors,
    ast,
    steps: resultado.steps,
    parserExecutado: resultado.parserExecutado,
    stepsTruncado: resultado.stepsTruncado,
    lexico: { sucesso: !temErroLexico, tokens, erros: errors },
    sintatico: {
      sucesso: resultado.parserExecutado ? sucessoSintatico : null,
      ast,
      erros: syntaxErrors
    },
    stats: {
      lines,
      characters: chars
    },
    receivedCode: code
  });
});

app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'A requisição deve conter um JSON válido' });
  }

  console.error('Erro inesperado no servidor:', error);
  return res.status(500).json({ message: 'Não foi possível processar a solicitação' });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`Backend rodando na porta ${PORT}`));
}

module.exports = app;
