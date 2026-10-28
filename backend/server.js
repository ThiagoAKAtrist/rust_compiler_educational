const express = require('express');
const cors = require('cors');
const { scan } = require('./lexer');
const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.get('/api/status', (req, res) => {
  res.json({ message: 'Hello, World! Backend do Mini-Rust Compiler ativo!' });
});

app.post('/api/analyze', (req, res) => {
  const { code } = req.body;

  if (typeof code !== 'string' || !code.trim()) {
    return res.status(400).json({ message: 'Código não fornecido ou inválido' });
  }

  const lines = code.split('\n').length;
  const chars = code.length;
  const lexicalAnalysis = scan(code);

  res.json({
    status: 'success',
    message: 'Análise léxica concluída',
    success: lexicalAnalysis.errors.length === 0,
    tokens: lexicalAnalysis.tokens,
    errors: lexicalAnalysis.errors,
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