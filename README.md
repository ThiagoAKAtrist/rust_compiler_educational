 ### Delimitação do Subconjunto da Linguagem
 
 
 **Linguagem Escolhida:** Rust.
 
 **Subconjunto Inicial:** Declaração de funções principais (`fn main`), *bindings* de variáveis com especificadores de mutabilidade (`let` vs `let mut`), tipos de dados numéricos/booleanos e expressões aritméticas binárias.
 **Justificativa Didática e Técnica:**
 1. **Captura da Essência da Linguagem:** A distinção explícita entre `let` e `let mut` é um dos pilares da filosofia de segurança de memória do Rust. Incluir essa diferença já no subconjunto inicial permite expor o aluno a esse conceito desde a fase de análise léxica (distinção de tokens) e sintática (atributos no nó da AST).
 2. **Redução da Carga Cognitiva no Front-End:** Ao omitir o sistema de *ownership*, *borrow checker*, inferência de tipos avançada e tempo de vida (*lifetimes*), reduz-se a complexidade da gramática a um nível LL(1) perfeitamente abordável em um ambiente educacional.
 3. **Viabilidade e Evolução Incremental:** Essa base mínima fornece os nós fundamentais da Árvore Sintática Abstrata (`ProgramNode`, `FunctionDeclNode`, `LetStmtNode`, `BinaryExprNode`), permitindo construir um visualizador interativo funcional na primeira iteração e expandir futuramente para estruturas de controle (`if/else`, `loop`).
 
