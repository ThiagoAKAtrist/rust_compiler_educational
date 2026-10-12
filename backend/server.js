const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.get('/api/status', (req, res) => {
  res.json({ message: 'Hello, World! Backend do Mini-Rust Compiler ativo!' });
});

app.listen(PORT, () => console.log(`Backend rodando na porta ${PORT}`));
