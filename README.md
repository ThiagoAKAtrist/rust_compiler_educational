# Mini-Rust Compiler Visualizer

> **Software Educacional para o Ensino de Análise Léxica e Sintática de Compiladores**  
> *Projeto desenvolvido para a disciplina de Compiladores.*

---

## 📌 Visão Geral do Projeto

O **Mini-Rust Compiler Visualizer** é uma ferramenta educacional e interativa concebida para auxiliar estudantes de ciência da computação no aprendizado das etapas iniciais de construção de um compilador (*front-end*). A aplicação permite escrever trechos da linguagem Rust e visualizar, em tempo real, o processo de **Análise Léxica** (tabela de *tokens*) e **Análise Sintática** (Árvore Sintática Abstrata - AST).

---

## 🎯 Delimitação do Subconjunto da Linguagem (Mini-Rust)

**Linguagem Escolhida:** Rust.

**Subconjunto Inicial:** Declaração de funções principais (`fn main`), *bindings* de variáveis com especificadores de mutabilidade (`let` vs `let mut`), tipos de dados numéricos/booleanos e expressões aritméticas binárias.

**Justificativa Didática e Técnica:**
1. **Captura da Essência da Linguagem:** A distinction explícita entre `let` e `let mut` é um dos pilares da filosofia de segurança de memória do Rust. Incluir essa diferença já no subconjunto inicial permite expor o aluno a esse conceito desde a fase de análise léxica (distinção de tokens) e sintática (atributos no nó da AST).
2. **Redução da Carga Cognitiva no Front-End:** Ao omitir o sistema de *ownership*, *borrow checker*, inferência de tipos avançada e tempo de vida (*lifetimes*), reduz-se a complexidade da gramática a um nível LL(1) perfeitamente abordável em um ambiente educacional.
3. **Viabilidade e Evolução Incremental:** Essa base mínima fornece os nós fundamentais da Árvore Sintática Abstrata (`ProgramNode`, `FunctionDeclNode`, `LetStmtNode`, `BinaryExprNode`), permitindo construir um visualizador interativo funcional na primeira iteração e expandir futuramente para estruturas de controle (`if/else`, `loop`).

---

## 🏗️ Arquitetura do Sistema

A aplicação é dividida em dois microsserviços conteinerizados via Docker:

* **Frontend:** Interface Web construída com **Vite** e HTML5/CSS/JS estático, servindo como painel do playground interativo.
* **Backend:** API REST desenvolvida em **Node.js com Express**, responsável pelo processamento de compilação, análise léxica e geração da AST.
* **Orquestração:** **Docker Compose**, garantindo que frontend e backend subam isoladamente e se comuniquem por rede interna.

---

## ⚙️ Pré-requisitos e Ambiente de Execução

* **Ambiente:** Linux (Fedora/WSL2 - recomendado no Windows) ou macOS
* **Docker Engine** (v20.10+ ou superior) — *Testado na v29.7.2*
* **Docker Compose** (v2.0+ ou utilitário `docker-compose`) — *Testado na v5.5.1*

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

## 🌐 Validação do "Hello, World!" (Comunicação Frontend-Backend)

A validação da primeira etapa do projeto é confirmada acessando [`http://localhost:8080`](http://localhost:8080):

* O **Frontend** envia uma requisição `GET` assíncrona (`fetch`) para `http://localhost:5000/api/status`.
* O **Backend** processa a requisição e responde com o JSON:
  ```json
  {
    "message": "Hello, World! Backend do Mini-Rust Compiler ativo e operacional!"
  }
  ```
* A interface exibe dinamicamente a mensagem na tela, comprovando a integração completa da cadeia de execução (Frontend ↔ Backend ↔ Docker Network).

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
