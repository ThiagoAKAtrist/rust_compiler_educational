const RESERVED_WORDS = new Set([
  'fn', 'let', 'mut', 'if', 'else', 'while', 'loop', 'return'
]);

const BOOLEAN_LITERALS = new Set(['true', 'false']);
const TWO_CHARACTER_OPERATORS = new Set(['==', '!=', '<=', '>=', '&&', '||']);
const ONE_CHARACTER_OPERATORS = new Set(['+', '-', '*', '/', '%', '=', '<', '>', '!']);
const DELIMITERS = new Set(['(', ')', '{', '}', '[', ']', ';', ',', ':']);
const ESCAPES = new Set(['\\', '"', "'", 'n']);

function token(tipo, lexema, linha, coluna) {
  return { tipo, lexema, linha, coluna };
}

function lexicalError(lexema, linha, coluna, mensagem) {
  return { tipo: 'ERRO_LEXICO', lexema, linha, coluna, mensagem };
}

function isAsciiLetter(character) {
  return typeof character === 'string' && /^[A-Za-z]$/.test(character);
}

function isDigit(character) {
  return character >= '0' && character <= '9';
}

function isIdentifierStart(character) {
  return character === '_' || isAsciiLetter(character);
}

function isIdentifierPart(character) {
  return isIdentifierStart(character) || isDigit(character);
}

function scan(source) {
  const tokens = [];
  const errors = [];
  let index = 0;
  let line = 1;
  let column = 1;

  const current = () => source[index];
  const next = () => source[index + 1];

  function advance() {
    const character = source[index++];
    if (character === '\n') {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
    return character;
  }

  function addError(lexema, errorLine, errorColumn, message) {
    errors.push(lexicalError(lexema, errorLine, errorColumn, message));
  }

  function scanNumber() {
    const startIndex = index;
    const startLine = line;
    const startColumn = column;

    while (isDigit(current())) advance();

    let hasDecimalPoint = false;
    if (current() === '.') {
      hasDecimalPoint = true;
      advance();
      while (isDigit(current())) advance();
    }

    if (current() === '.') {
      while (isDigit(current()) || current() === '.') advance();
      const lexema = source.slice(startIndex, index);
      addError(
        lexema,
        startLine,
        startColumn,
        `Literal numérico malformado: '${lexema}'`
      );
      return;
    }

    const lexema = source.slice(startIndex, index);
    if (hasDecimalPoint && !isDigit(source[index - 1])) {
      addError(
        lexema,
        startLine,
        startColumn,
        `Literal real malformado: '${lexema}'`
      );
      return;
    }

    tokens.push(token(
      hasDecimalPoint ? 'LITERAL_REAL' : 'LITERAL_INTEIRO',
      lexema,
      startLine,
      startColumn
    ));
  }

  function scanInvalidNumberStartingWithDot() {
    const startLine = line;
    const startColumn = column;
    const startIndex = index;
    advance();
    while (isDigit(current())) advance();
    const lexema = source.slice(startIndex, index);
    addError(lexema, startLine, startColumn, `Literal numérico malformado: '${lexema}'`);
  }

  function scanIdentifier() {
    const startLine = line;
    const startColumn = column;
    const startIndex = index;
    while (isIdentifierPart(current())) advance();
    const lexema = source.slice(startIndex, index);

    if (RESERVED_WORDS.has(lexema)) {
      tokens.push(token('PALAVRA_RESERVADA', lexema, startLine, startColumn));
    } else if (BOOLEAN_LITERALS.has(lexema)) {
      tokens.push(token('LITERAL_BOOLEANO', lexema, startLine, startColumn));
    } else {
      tokens.push(token('IDENTIFICADOR', lexema, startLine, startColumn));
    }
  }

  function scanDelimitedLiteral(delimiter, type) {
    const startLine = line;
    const startColumn = column;
    const startIndex = index;
    advance();
    let valueLength = 0;
    let closed = false;

    while (current() !== undefined) {
      if (current() === delimiter) {
        advance();
        closed = true;
        break;
      }

      if (current() === '\n') {
        break;
      }

      if (current() === '\\') {
        advance();
        if (current() === undefined) break;
        if (!ESCAPES.has(current())) {
          const invalidEscape = `\\${current()}`;
          advance();
          addError(
            invalidEscape,
            line,
            Math.max(1, column - 2),
            `Sequência de escape não suportada: '${invalidEscape}'`
          );
        } else {
          advance();
        }
        valueLength += 1;
        continue;
      }

      advance();
      valueLength += 1;
    }

    const lexema = source.slice(startIndex, index);
    if (!closed) {
      addError(
        lexema,
        startLine,
        startColumn,
        `Literal ${type === 'LITERAL_STRING' ? 'de string' : 'de caractere'} não fechado`
      );
      return;
    }

    if (type === 'LITERAL_CHAR' && valueLength !== 1) {
      addError(
        lexema,
        startLine,
        startColumn,
        'Literal de caractere deve conter exatamente um caractere'
      );
      return;
    }

    tokens.push(token(type, lexema, startLine, startColumn));
  }

  while (current() !== undefined) {
    const character = current();

    if (character === ' ' || character === '\t' || character === '\r' || character === '\n') {
      advance();
      continue;
    }

    if (character === '/' && next() === '/') {
      while (current() !== undefined && current() !== '\n') advance();
      continue;
    }

    if (character === '/' && next() === '*') {
      const startLine = line;
      const startColumn = column;
      advance();
      advance();
      let closed = false;
      while (current() !== undefined) {
        if (current() === '*' && next() === '/') {
          advance();
          advance();
          closed = true;
          break;
        }
        advance();
      }
      if (!closed) {
        addError('/*', startLine, startColumn, 'Comentário de bloco não fechado');
      }
      continue;
    }

    if (isIdentifierStart(character)) {
      scanIdentifier();
      continue;
    }

    if (isDigit(character)) {
      scanNumber();
      continue;
    }

    if (character === '.' && isDigit(next())) {
      scanInvalidNumberStartingWithDot();
      continue;
    }

    if (character === '"' || character === "'") {
      scanDelimitedLiteral(character, character === '"' ? 'LITERAL_STRING' : 'LITERAL_CHAR');
      continue;
    }

    const operator = `${character}${next() || ''}`;
    if (TWO_CHARACTER_OPERATORS.has(operator)) {
      tokens.push(token('OPERADOR', operator, line, column));
      advance();
      advance();
      continue;
    }

    if (ONE_CHARACTER_OPERATORS.has(character)) {
      tokens.push(token('OPERADOR', character, line, column));
      advance();
      continue;
    }

    if (DELIMITERS.has(character)) {
      tokens.push(token('DELIMITADOR', character, line, column));
      advance();
      continue;
    }

    const errorLine = line;
    const errorColumn = column;
    advance();
    addError(character, errorLine, errorColumn, `Caractere não reconhecido: '${character}'`);
  }

  return { tokens, errors };
}

module.exports = { scan };
