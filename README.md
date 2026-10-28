# Mini-Rust Compiler Visualizer

> **Software Educacional para o Ensino de Análise Léxica e Sintática de Compiladores**  
> *Projeto desenvolvido para a disciplina de Compiladores.*

---

## 📌 Visão Geral do Projeto

O **Mini-Rust Compiler Visualizer** é uma ferramenta educacional e interativa
concebida para auxiliar estudantes de ciência da computação no aprendizado
das etapas iniciais de construção de um compilador (*front-end*). Nesta etapa,
a aplicação permite escrever trechos de Mini-Rust, selecionar exemplos, enviar
o código ao backend e visualizar os tokens da análise léxica com suas
categorias e posições. A análise sintática (Árvore Sintática Abstrata - AST)
será implementada na próxima etapa.

---

## 🎯 Delimitação do Subconjunto da Linguagem (Mini-Rust)

**Linguagem Escolhida:** Rust.

**Subconjunto Inicial:** Declaração de funções principais (`fn main`),
*bindings* de variáveis com especificadores de mutabilidade (`let` vs
`let mut`), tipos de dados numéricos/booleanos, atribuições e expressões
aritméticas binárias. Nesta etapa, essas construções são aceitas como texto,
sem validação por parser.

O escopo léxico detalhado — incluindo palavras reservadas, identificadores,
literais, operadores, delimitadores, comentários, espaços em branco e
tratamento de caracteres inválidos — está documentado em
[`docs/LEXICAL-SCOPE.md`](docs/LEXICAL-SCOPE.md). Esse documento é a
referência para a implementação e os testes do scanner da terceira etapa.

**Justificativa Didática e Técnica:**
1. **Captura da Essência da Linguagem:** A distinção explícita entre `let` e `let mut` é um dos pilares da filosofia de segurança de memória do Rust. Incluir essa diferença no subconjunto inicial permitirá expor o aluno a esse conceito nas futuras fases léxica e sintática.
2. **Redução da Carga Cognitiva no Front-End:** Ao omitir o sistema de *ownership*, *borrow checker*, inferência de tipos avançada e tempo de vida (*lifetimes*), reduz-se a complexidade da gramática a um nível LL(1) perfeitamente abordável em um ambiente educacional.
3. **Viabilidade e Evolução Incremental:** Essa base mínima foi escolhida para
   futuramente representar nós como `ProgramNode`, `FunctionDeclNode`,
   `LetStmtNode` e `BinaryExprNode`. Esses nós ainda não existem na aplicação:
   nesta etapa, o sistema somente recebe o texto e exibe os tokens, deixando o
   parser e a AST para etapas posteriores.

---

## 🏗️ Arquitetura do Sistema

A aplicação é dividida em dois microsserviços conteinerizados via Docker:

* **Frontend:** Interface Web construída com **Vite** e HTML5/CSS/JS estático, servindo como painel do playground interativo.
* **Backend:** API REST desenvolvida em **Node.js com Express**, responsável por receber o código, validar a entrada e executar o scanner do subconjunto léxico. O parser e a AST serão adicionados posteriormente.
* **Orquestração:** **Docker Compose**, garantindo que frontend e backend subam isoladamente e se comuniquem por rede interna.

## 🧪 Exemplos de Programas Disponíveis

O playground disponibiliza três exemplos de **Mini-Rust** no seletor da área
de entrada. Ao selecionar um exemplo, seu conteúdo é carregado no editor e
continua disponível para edição antes do envio para análise.

### Exemplo 1 — Declaração de variável

```rust
fn main() {
  let x = 10;
}
```

Demonstra uma função `main` com uma declaração e inicialização de variável
imutável usando `let`.

### Exemplo 2 — Variável mutável

```rust
fn main() {
  let mut y = 5;
  y = y + 1;
}
```

Demonstra a declaração de uma variável mutável com `let mut` e uma atribuição
posterior usando uma expressão aritmética.

### Exemplo 3 — Expressão aritmética

```rust
fn main() {
  let resultado = 10 + 5 * 2;
}
```

Demonstra a declaração de uma variável cujo valor é calculado por uma
expressão aritmética binária, incluindo soma e multiplicação.

Os exemplos correspondem ao subconjunto definido para o projeto: função
`main`, declarações `let` e `let mut`, atribuições e expressões aritméticas.
Eles são carregados como texto; a seleção de um novo exemplo substitui o
conteúdo anterior, e o usuário pode modificar o código antes de solicitar a
análise.

Os testes automatizados do frontend verificam a existência dos três exemplos,
o carregamento individual de cada código, a substituição ao selecionar outro
exemplo e a edição do conteúdo carregado.

---

## ⚙️ Pré-requisitos e Ambiente de Execução

* **Ambiente:** Linux (Fedora/WSL2 - recomendado no Windows) ou macOS
* **Docker Engine** (v20.10+ ou superior) — *Testado na v29.8.2*
* **Docker Compose** (v2.0+ ou utilitário `docker-compose`) — *Testado na v5.6.0*

---

## 🚀 Como Executar o Projeto

1. **Clonar o Repositório:**
   ```bash
   git clone https://github.com/SEU_USUARIO/rust_compiler_educational.git
   cd rust_compiler_educational
   ```

2. **Construir e Subir os Contêineres:**
   Na raiz do repositório, rode o comando abaixo para realizar a compilação das imagens e iniciar a aplicação:
   ```bash
   docker compose up --build
   ```
   *(Caso utilize a versão autônoma do compose, use `docker-compose up --build`)*

3. **Acessar no Navegador:**
   * **Interface Web (Frontend):** [`http://localhost:8080`](http://localhost:8080)
   * **Endpoint do Backend (API):** [`http://localhost:5000/api/status`](http://localhost:5000/api/status)

---

## 🔌 Comunicação entre Frontend e Backend

A comunicação entre os componentes é feita por HTTP e pode ser verificada ao
selecionar ou digitar um programa no frontend e clicar em **Analisar Código**.
O frontend envia o conteúdo do editor ao backend, e exibe no painel de
resultado a resposta recebida ou uma mensagem de erro.

No ambiente Docker, o navegador acessa o backend pela porta publicada no host
(`http://localhost:5000`), enquanto os serviços permanecem na rede interna do
Compose. O frontend aguarda o healthcheck do backend antes de ser iniciado,
evitando que a aplicação suba antes de a API estar disponível.

### Contrato de análise

O endpoint `POST http://localhost:5000/api/analyze` recebe JSON no formato:

```json
{
  "code": "fn main() {\n  let x = 10;\n}"
}
```

O campo `code` é obrigatório, deve ser uma string e não pode estar vazio ou
conter apenas espaços em branco. O código é tratado como texto: o backend não
executa o programa nem valida sua estrutura sintática.

Para uma entrada válida, o backend responde com HTTP `200` e um JSON
estruturado, preservando o texto recebido e retornando os tokens e erros
encontrados:

```json
{
  "status": "success",
  "message": "Análise léxica concluída",
  "success": true,
  "tokens": [
    {
      "tipo": "PALAVRA_RESERVADA",
      "lexema": "fn",
      "linha": 1,
      "coluna": 1
    }
  ],
  "errors": [],
  "stats": {
    "lines": 1,
    "characters": 12
  },
  "receivedCode": "fn main() {}"
}
```

Cada token contém `tipo`, `lexema`, `linha` e `coluna`. O campo `success` é
`true` quando não há erros léxicos. Caracteres ou sequências inválidas são
reportados em `errors`, sem impedir a continuação da tokenização. Para campos
ausentes, inválidos ou sem conteúdo, o endpoint responde HTTP
`400`:

```json
{
  "message": "Código não fornecido ou inválido"
}
```

Se o corpo da requisição não for um JSON válido, a resposta também será HTTP
`400`, com a mensagem:

```json
{
  "message": "A requisição deve conter um JSON válido"
}
```

No frontend, erros HTTP são exibidos como erro de entrada e falhas de rede
são apresentadas separadamente com a orientação para verificar a conexão. Uma
resposta malformada recebe uma mensagem específica, sem expor detalhes
internos. O código digitado é enviado sem remover espaços ou quebras de linha
nas extremidades.

O endpoint de status também está disponível em
[`http://localhost:5000/api/status`](http://localhost:5000/api/status) e
responde:
  ```json
  {
    "message": "Hello, World! Backend do Mini-Rust Compiler ativo!"
  }
  ```

O detalhamento das categorias reconhecidas e das regras do scanner está em
[`docs/LEXICAL-SCOPE.md`](docs/LEXICAL-SCOPE.md). Os testes automatizados
validam requisições válidas, tokens e posições, comentários, literais,
preservação do código, erros léxicos, códigos HTTP para entradas inválidas,
caracteres especiais e falhas de comunicação no frontend.

Na interface, o resultado também explica a diferença entre token e lexema,
mantém uma cópia do código analisado para comparação, mostra a sequência
linear produzida pelo scanner e contabiliza os tokens por categoria. A tabela
e a sequência usam rótulos textuais e bordas, além de cores, para que a
compreensão não dependa apenas da percepção de cor.

### Implementação do scanner

O scanner foi implementado em JavaScript no módulo
[`backend/lexer.js`](backend/lexer.js), sem dependências externas. Ele percorre
o texto caractere a caractere, agrupa lexemas pela regra do maior lexema
possível, atualiza linha e coluna, ignora espaços e comentários e acumula
erros léxicos para continuar a análise. A escolha de uma implementação direta
em JavaScript mantém o módulo pequeno, transparente para demonstração em aula
e simples de testar com o mesmo runtime Node.js usado pela API. O endpoint
Express chama `scan(code)` e incorpora seus `tokens` e `errors` na resposta.

### Exemplo de entrada e saída do scanner

Entrada:

```rust
fn main() {
  let numero = 10;
  let invalido = @;
}
```

Trecho da saída JSON:

```json
{
  "tokens": [
    { "tipo": "PALAVRA_RESERVADA", "lexema": "fn", "linha": 1, "coluna": 1 },
    { "tipo": "IDENTIFICADOR", "lexema": "main", "linha": 1, "coluna": 4 },
    { "tipo": "PALAVRA_RESERVADA", "lexema": "let", "linha": 2, "coluna": 3 },
    { "tipo": "IDENTIFICADOR", "lexema": "numero", "linha": 2, "coluna": 7 },
    { "tipo": "LITERAL_INTEIRO", "lexema": "10", "linha": 2, "coluna": 16 }
  ],
  "errors": [
    {
      "tipo": "ERRO_LEXICO",
      "lexema": "@",
      "linha": 3,
      "coluna": 18,
      "mensagem": "Caractere não reconhecido: '@'"
    }
  ],
  "success": false
}
```

O erro não interrompe a tokenização: os tokens reconhecidos antes e depois do
caractere inválido continuam disponíveis para a explicação didática.

Os comandos de teste e os resultados registrados durante o desenvolvimento
estão disponíveis em [`docs/TEST-RESULTS.md`](docs/TEST-RESULTS.md).
Para executar a suíte oficial e registrar automaticamente um resumo compacto,
use `npm run test:record` na raiz. O histórico estruturado fica em
[`docs/test-results.jsonl`](docs/test-results.jsonl), limitado aos 50 registros
mais recentes e sem armazenar a saída completa dos comandos.

---

## 🛑 Comandos de Encerramento

Para parar a execução e liberar os recursos do ambiente:

* **Parar a exibição do terminal:**
  Aperte `Ctrl + C` na janela do terminal em que o Docker Compose está rodando.

* **Parar e remover contêineres e redes em segundo plano:**
  Na raiz do projeto, execute:
  ```bash
  docker compose down
  ```
  *(Ou `docker-compose down`)*

* **Verificar se os contêineres estão em execução:**
  ```bash
  docker ps
  ```
  *(Ou `docker ps`)*
  * Se containers ainda tiverem em execução e quiser parar:
  ```bash
  docker stop <container_id>
  ```
  *(Ou `docker stop $(docker ps -q)` para parar todos os contêineres em execução)*

---

## ✅ Testes, resultados e limitações

### Comandos de teste

Os testes podem ser executados individualmente:

```bash
cd frontend && npm test -- --run
cd backend && npm test
```

Ou por meio do comando oficial na raiz, que executa os testes do frontend, os
testes do backend e o build de produção, registrando um resumo automático:

```bash
npm run test:record
```

### Resultado registrado

Na última execução registrada, foram aprovados **26 testes do frontend** e
**22 testes do backend**, sem reprovações. O build de produção do frontend
também foi concluído com sucesso. O histórico compacto está em
[`docs/test-results.jsonl`](docs/test-results.jsonl), e a descrição detalhada
da cobertura e das verificações Docker está em
[`docs/TEST-RESULTS.md`](docs/TEST-RESULTS.md).

### Limitações conhecidas

- O sistema ainda não executa análise sintática, análise semântica ou geração
  de AST.
- O scanner cobre somente o subconjunto léxico documentado em
  `docs/LEXICAL-SCOPE.md`; a linguagem Rust completa não faz parte do escopo.
- Ainda não há testes end-to-end automatizados usando os contêineres reais;
  a inicialização Docker e os endpoints foram verificados manualmente.
- O histórico JSONL mantém somente os 50 registros mais recentes para evitar
  crescimento ilimitado.
