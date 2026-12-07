/**
 * Skorpion Runtime (JavaScript Port)
 * Файл: run.js
 */

// ============================================================================
// 1. ERROR REPORTER (Порт printer.go)
// ============================================================================

class ErrorReporter {
    constructor(sourceCode, fileName = "main.sk") {
        this.sourceLines = sourceCode.split('\n');
        this.fileName = fileName;
        this.errors = [];
        this.warnings = [];
    }

    addError(code, message, line, col) {
        this.errors.push({ code, message, line, col });
    }

    addWarning(code, message, line, col) {
        this.warnings.push({ code, message, line, col });
    }

    hasErrors() { return this.errors.length > 0; }

    // Аналог printDiag из Go
    _printDiag(diag, isWarn) {
        const label = isWarn ? `Warn+${diag.code}` : `Err+${diag.code}`;
        const color = isWarn ? '\x1b[33m' : '\x1b[31m'; // Yellow / Red
        const reset = '\x1b[0m';
        const dim = '\x1b[2m';
        const bold = '\x1b[1m';
        const cyan = '\x1b[36m';

        let out = `${dim}[${new Date().toISOString().replace('T', ' > ').substring(0, 21)}]${reset} `;
        out += `${color}${label}${reset}:${color} ${bold}${diag.message}${reset}\n`;

        const arrowPrefix = '  >>>';
        out += `${dim}${arrowPrefix} ${cyan}${this.fileName}${reset} ${dim}| L:${diag.line} C:${diag.col}${reset}\n`;
        
        const pipePrefix = '   |';
        out += `${dim}${pipePrefix}${reset}\n`;

        // Контекст (3 строки до и 2 после)
        const ctxStart = Math.max(0, diag.line - 3);
        const ctxEnd = Math.min(this.sourceLines.length, diag.line + 2);
        const width = String(ctxEnd).length;

        for (let i = ctxStart; i < ctxEnd; i++) {
            const lineNum = i + 1;
            const line = this.sourceLines[i] || "";
            const numStr = String(lineNum).padStart(width, ' ');

            if (lineNum === diag.line) {
                out += ` ${bold}${numStr}${reset} ${dim}|${reset} ${line}\n`;
                // Указатель на ошибку
                const pointerIndent = width + 4 + Math.max(0, diag.col - 1);
                out += `${' '.repeat(pointerIndent)}${color}~~~${reset}\n`;
            } else {
                out += ` ${dim}${numStr}${reset} ${dim}|${reset} ${dim}${line}${reset}\n`;
            }
        }
        out += `${dim}${pipePrefix}${reset}\n`;
        return out;
    }

    getReport() {
        let out = "";
        if (this.warnings.length > 0) {
            for (let w of this.warnings) out += this._printDiag(w, true) + "\n";
        }
        if (this.errors.length > 0) {
            for (let e of this.errors) out += this._printDiag(e, false) + "\n";
            out += `\x1b[31mFailed\x1b[0m in ${this.fileName} with \x1b[31merrors\x1b[0m (count ${this.errors.length}).\n`;
        } else if (this.warnings.length > 0) {
            out += `\x1b[33mSucceeded\x1b[0m in ${this.fileName} with \x1b[33mwarnings\x1b[0m (count ${this.warnings.length}).\n`;
        }
        return out;
    }
}

// ============================================================================
// 2. LEXER (Порт lexer.go)
// ============================================================================

const TT = {
    EOF: 'EOF', IDENT: 'IDENT', NUMBER: 'NUMBER', STRING: 'STRING', KEYWORD: 'KEYWORD',
    PLUS: '+', MINUS: '-', STAR: '*', SLASH: '/', POW: '**', EQUALS: '=', LT: '<', GT: '>',
    NOT: '!', AND: '&&', OR: '||', AMPERSAND: '&', HASH: '#', DOLLAR: '$', DOT: '.', DOTDOT: '..',
    QUESTION: '?', COLON: ':', PERCENT: '%', TILDE: '~~~',
    LPAREN: '(', RPAREN: ')', LBRACE: '{', RBRACE: '}', LBRACKET: '[', RBRACKET: ']',
    SEMICOLON: ';', COMMA: ',',
    NEQ: '!=', EQEQ: '==', PLUSEQ: '+=', MINUSEQ: '-=', STAREQ: '*=', SLASHEQ: '/=',
    PERCENTEQ: '%=', POWEQ: '**=', LTE: '<=', GTE: '>=', PLUSPLUS: '++', MINUSMINUS: '--',
    ELLIPSIS: '...', SHL: '<<', SHR: '>>', VERSION: 'VERSION'
};

class Lexer {
    constructor(input, reporter) {
        this.input = input;
        this.pos = 0;
        this.line = 1;
        this.col = 1;
        this.reporter = reporter;
        this.lastComment = "";
    }

    nextToken() {
        this.skipWhitespace();
        if (this.pos >= this.input.length) return { type: TT.EOF, literal: "", line: this.line, col: this.col };

        let ch = this.input[this.pos];

        // Комментарии
        if (ch === '/' && this.peek() === '/') {
            let start = this.pos;
            while (this.pos < this.input.length && this.input[this.pos] !== '\n') this.pos++;
            this.lastComment = this.input.slice(start, this.pos).trim();
            return this.nextToken();
        }
        if (ch === '/' && this.peek() === '*') {
            this.pos += 2; this.col += 2;
            while (this.pos < this.input.length - 1 && !(this.input[this.pos] === '*' && this.peek() === '/')) {
                if (this.input[this.pos] === '\n') { this.line++; this.col = 1; } else { this.col++; }
                this.pos++;
            }
            this.pos += 2; this.col += 2;
            return this.nextToken();
        }
        if (ch === '~') return this.readTildes();

        // Числа
        if (/[0-9]/.test(ch) || (ch === '-' && /[0-9]/.test(this.peek()))) return this.readNumber();

        // Строки
        if (ch === '"') {
            if (this.input.startsWith('"""', this.pos)) return this.readMultilineString();
            return this.readString();
        }
        if (ch === "'") return this.readCharLit();

        // Идентификаторы и ключевые слова
        if (/[a-zA-Z_]/.test(ch)) return this.readIdent();

        // Символы
        switch (ch) {
            case '(': return this.makeToken(TT.LPAREN, "(");
            case ')': return this.makeToken(TT.RPAREN, ")");
            case '{': return this.makeToken(TT.LBRACE, "{");
            case '}': return this.makeToken(TT.RBRACE, "}");
            case '[': return this.makeToken(TT.LBRACKET, "[");
            case ']': return this.makeToken(TT.RBRACKET, "]");
            case ';': return this.makeToken(TT.SEMICOLON, ";");
            case ',': return this.makeToken(TT.COMMA, ",");
            case '+':
                if (this.peek() === '=') return this.makeMultiToken(TT.PLUSEQ, "+=", 2);
                if (this.peek() === '+') return this.makeMultiToken(TT.PLUSPLUS, "++", 2);
                return this.makeToken(TT.PLUS, "+");
            case '-':
                if (this.peek() === '=') return this.makeMultiToken(TT.MINUSEQ, "-=", 2);
                if (this.peek() === '-') return this.makeMultiToken(TT.MINUSMINUS, "--", 2);
                return this.makeToken(TT.MINUS, "-");
            case '*':
                if (this.peek() === '*') {
                    if (this.input[this.pos + 2] === '=') return this.makeMultiToken(TT.POWEQ, "**=", 3);
                    return this.makeMultiToken(TT.POW, "**", 2);
                }
                if (this.peek() === '=') return this.makeMultiToken(TT.STAREQ, "*=", 2);
                return this.makeToken(TT.STAR, "*");
            case '/':
                if (this.peek() === '=') return this.makeMultiToken(TT.SLASHEQ, "/=", 2);
                return this.makeToken(TT.SLASH, "/");
            case '=':
                if (this.peek() === '=') return this.makeMultiToken(TT.EQEQ, "==", 2);
                return this.makeToken(TT.EQUALS, "=");
            case '!':
                if (this.peek() === '=') return this.makeMultiToken(TT.NEQ, "!=", 2);
                return this.makeToken(TT.NOT, "!");
            case '<':
                if (this.peek() === '<') return this.makeMultiToken(TT.SHL, "<<", 2);
                if (this.peek() === '=') return this.makeMultiToken(TT.LTE, "<=", 2);
                return this.makeToken(TT.LT, "<");
            case '>':
                if (this.peek() === '>') return this.makeMultiToken(TT.SHR, ">>", 2);
                if (this.peek() === '=') return this.makeMultiToken(TT.GTE, ">=", 2);
                return this.makeToken(TT.GT, ">");
            case '&':
                if (this.peek() === '&') return this.makeMultiToken(TT.AND, "&&", 2);
                return this.makeToken(TT.AMPERSAND, "&");
            case '|':
                if (this.peek() === '|') return this.makeMultiToken(TT.OR, "||", 2);
                this.reporter.addError("0101", "Unknown character '|'", this.line, this.col);
                this.pos++; this.col++;
                return this.nextToken();
            case '.': 
                if (this.input.startsWith('...', this.pos)) return this.makeMultiToken(TT.ELLIPSIS, "...", 3);
                if (this.peek() === '.') return this.makeMultiToken(TT.DOTDOT, "..", 2);
                return this.makeToken(TT.DOT, ".");
            case '?': return this.makeToken(TT.QUESTION, "?");
            case ':': return this.makeToken(TT.COLON, ":");
            case '%': 
                if (this.peek() === '=') return this.makeMultiToken(TT.PERCENTEQ, "%=", 2);
                return this.makeToken(TT.PERCENT, "%");
            case '#': return this.makeToken(TT.HASH, "#");
            case '$': return this.makeToken(TT.DOLLAR, "$");
            case '@': return this.readVersion();
            default:
                this.reporter.addError("0100", `Unknown character '${ch}'`, this.line, this.col);
                this.pos++; this.col++;
                return this.nextToken();
        }
    }

    makeToken(type, lit) {
        const tok = { type, literal: lit, line: this.line, col: this.col };
        this.pos++; this.col++;
        return tok;
    }

    makeMultiToken(type, lit, len) {
        const tok = { type, literal: lit, line: this.line, col: this.col };
        this.pos += len; this.col += len;
        return tok;
    }

    readIdent() {
        let start = this.pos;
        let startCol = this.col;
        while (this.pos < this.input.length && /[a-zA-Z0-9_]/.test(this.input[this.pos])) {
            this.pos++; this.col++;
        }
        let lit = this.input.slice(start, this.pos);
        let keywords = ["use", "const", "func", "if", "elsif", "else", "case", "for", "in", "break", "continue", "do", "while", "type", "return", "null", "void", "int", "char", "string", "async", "await", "notready", "arr", "dict", "float", "double", "bool", "any", "true", "false", "defer", "T", "new", "inherit", "Error", "throw", "try", "catch", "as", "IknowIdo"];
        if (keywords.includes(lit)) return { type: TT.KEYWORD, literal: lit, line: this.line, col: startCol };
        return { type: TT.IDENT, literal: lit, line: this.line, col: startCol };
    }

    readNumber() {
        let start = this.pos;
        let startCol = this.col;
        if (this.input[this.pos] === '-') { this.pos++; this.col++; }

        // Hex, Bin, Oct
        if (this.pos + 1 < this.input.length && this.input[this.pos] === '0') {
            let next = this.input[this.pos + 1];
            if (next === 'x' || next === 'X' || next === 'b' || next === 'B' || next === 'o' || next === 'O') {
                this.pos += 2; this.col += 2;
                while (this.pos < this.input.length && /[0-9a-fA-F]/.test(this.input[this.pos])) { this.pos++; this.col++; }
                return { type: TT.NUMBER, literal: this.input.slice(start, this.pos), line: this.line, col: startCol };
            }
        }

        while (this.pos < this.input.length && /[0-9]/.test(this.input[this.pos])) { this.pos++; this.col++; }
        if (this.pos + 1 < this.input.length && this.input[this.pos] === '.' && /[0-9]/.test(this.input[this.pos + 1])) {
            this.pos++; this.col++;
            while (this.pos < this.input.length && /[0-9]/.test(this.input[this.pos])) { this.pos++; this.col++; }
        }
        if (this.pos < this.input.length && (this.input[this.pos] === 'f' || this.input[this.pos] === 'F')) {
            this.pos++; this.col++;
        }
        return { type: TT.NUMBER, literal: this.input.slice(start, this.pos), line: this.line, col: startCol };
    }

    readString() {
        let startCol = this.col;
        this.pos++; this.col++;
        let str = '';
        while (this.pos < this.input.length && this.input[this.pos] !== '"') {
            if (this.input[this.pos] === '\\' && this.pos + 1 < this.input.length) {
                this.pos++; this.col++;
                let esc = this.input[this.pos];
                switch (esc) {
                    case 'n': str += '\n'; break;
                    case 't': str += '\t'; break;
                    case 'r': str += '\r'; break;
                    case '\\': str += '\\'; break;
                    case '"': str += '"'; break;
                    default: this.reporter.addWarning("0105", `Unknown escape '\\${esc}'`, this.line, this.col); str += '\\' + esc;
                }
                this.pos++; this.col++;
            } else {
                str += this.input[this.pos];
                this.pos++; this.col++;
            }
        }
        this.pos++; this.col++;
        return { type: TT.STRING, literal: str, line: this.line, col: startCol };
    }

    readMultilineString() {
        let startCol = this.col;
        this.pos += 3; this.col += 3;
        let str = '';
        while (this.pos < this.input.length) {
            if (this.input.startsWith('"""', this.pos)) {
                this.pos += 3; this.col += 3;
                return { type: TT.STRING, literal: str, line: this.line, col: startCol };
            }
            if (this.input[this.pos] === '\\' && this.pos + 3 < this.input.length && this.input.startsWith('"""', this.pos + 1)) {
                this.pos += 4; this.col += 4; str += '"""'; continue;
            }
            if (this.input[this.pos] === '\n') {
                str += '\n'; this.pos++; this.line++; this.col = 1;
            } else {
                str += this.input[this.pos]; this.pos++; this.col++;
            }
        }
        this.reporter.addError("0102", "Unterminated multiline string", this.line, this.col);
        return { type: TT.STRING, literal: str, line: this.line, col: startCol };
    }

    readCharLit() {
        let startCol = this.col;
        this.pos++; this.col++;
        let ch = this.input[this.pos] || '';
        this.pos++; this.col++;
        if (this.input[this.pos] === "'") { this.pos++; this.col++; }
        else { this.reporter.addError("0112", "Expected closing '", this.line, this.col); }
        return { type: TT.CHARLIT, literal: ch, line: this.line, col: startCol };
    }

    readTildes() {
        let startCol = this.col;
        this.pos++; this.col++;
        if (this.input[this.pos] === '~') { this.pos++; this.col++; }
        if (this.input[this.pos] === '~') { this.pos++; this.col++; }
        let code = '';
        while (this.pos < this.input.length) {
            if (this.input.startsWith('~~~', this.pos)) {
                this.pos += 3; this.col += 3;
                return { type: TT.TILDE, literal: code.trim(), line: this.line, col: startCol };
            }
            code += this.input[this.pos]; this.pos++; this.col++;
        }
        this.reporter.addError("0103", "Unterminated tildes", this.line, this.col);
        return { type: TT.TILDE, literal: "", line: this.line, col: startCol };
    }

    readVersion() {
        let startCol = this.col;
        let start = this.pos;
        this.pos++; this.col++;
        while (this.pos < this.input.length && /[0-9.]/.test(this.input[this.pos])) { this.pos++; this.col++; }
        return { type: TT.VERSION, literal: this.input.slice(start, this.pos), line: this.line, col: startCol };
    }

    skipWhitespace() {
        while (this.pos < this.input.length) {
            let ch = this.input[this.pos];
            if (ch === ' ' || ch === '\t' || ch === '\r') { this.pos++; this.col++; }
            else if (ch === '\n') { this.pos++; this.line++; this.col = 1; }
            else break;
        }
    }

    peek() { return this.pos + 1 < this.input.length ? this.input[this.pos + 1] : ''; }
}

// ============================================================================
// 3. PARSER (Порт parser.go)
// ============================================================================

class Parser {
    constructor(lexer, reporter) {
        this.lexer = lexer;
        this.reporter = reporter;
        this.current = { type: TT.EOF, literal: "" };
        this.peekToken = this.lexer.nextToken();
    }

    advance() {
        this.current = this.peekToken;
        this.peekToken = this.lexer.nextToken();
    }

    match(type, lit = null) {
        if (this.peekToken.type === type && (lit === null || this.peekToken.literal === lit)) {
            this.advance();
            return true;
        }
        return false;
    }

    expect(type, lit = null) {
        if (this.match(type, lit)) return this.current;
        let msg = lit ? `Expected '${lit}'` : `Expected ${type}`;
        this.reporter.addError("0541", `${msg}, got '${this.peekToken.literal}'`, this.peekToken.line, this.peekToken.col);
        return this.current;
    }

    isType(token) {
        return ["void", "int", "string", "float", "double", "bool", "char", "arr", "dict", "any", "T"].includes(token.literal);
    }

    parse() {
        let prog = { type: 'Program', imports: [], functions: [], globalVars: [] };
        
        console.log("Start parsing. First token:", JSON.stringify(this.peekToken));
        
        while (this.peekToken.type === TT.KEYWORD && this.peekToken.literal === 'use') {
            prog.imports.push(this.parseImport());
        }
        
        while (this.peekToken.type !== TT.EOF) {
            if (this.peekToken.type === TT.KEYWORD && this.peekToken.literal === 'const') {
                prog.globalVars.push(this.parseConst());
            } 
            else if (this.isType(this.peekToken)) {
                // Нужно заглянуть вперед. Это функция или глобальная переменная?
                // Сохраняем состояние лексера
                const savedPos = this.lexer.pos;
                const savedLine = this.lexer.line;
                const savedCol = this.lexer.col;
                const savedPeek = this.peekToken;
                const savedCurrent = this.current;
    
                // Читаем первый токен (тип)
                let token1 = this.peekToken;
                this.advance(); // Теперь peek - это имя
                
                let isVar = false;
                // Если следующий токен - IDENT (имя), и после него (через один) идет '=' или ';'
                if (this.peekToken.type === TT.IDENT) {
                    // Читаем имя
                    let nameToken = this.peekToken;
                    this.advance(); // Теперь peek - это '=' или '('
                    
                    if (this.peekToken.type === TT.EQUALS || this.peekToken.type === TT.SEMICOLON) {
                        isVar = true;
                    }
                }
                
                // Восстанавливаем состояние
                this.lexer.pos = savedPos;
                this.lexer.line = savedLine;
                this.lexer.col = savedCol;
                this.peekToken = savedPeek;
                this.current = savedCurrent;
                
                if (isVar) {
                    // Если это переменная, парсим как VarDecl
                    let varType = this.parseType();
                    let name = this.expect(TT.IDENT).literal;
                    let expr = null;
                    if (this.match(TT.EQUALS)) {
                        expr = this.parseExpression();
                    }
                    this.match(TT.SEMICOLON);
                    prog.globalVars.push({ type: 'VarDecl', varType, name, expr, isConst: false, pos: { line: token1.line, col: token1.col } });
                } else {
                    // Иначе - это функция
                    prog.functions.push(this.parseFunction());
                }
            }
            else if (this.peekToken.type === TT.KEYWORD && this.peekToken.literal === 'async') {
                prog.functions.push(this.parseFunction());
            } 
            else {
                this.advance(); // Skip unknown at top level
            }
        }
        return prog;
    }
    
    parseFor() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance(); // 'for'
        this.expect(TT.LPAREN);
    
        let varName = this.expect(TT.IDENT).literal;
    
        if (this.peekToken.literal === 'in') {
            this.advance();
        } else {
            this.reporter.addError("0542", "Expected 'in' in for loop", this.peekToken.line, this.peekToken.col);
        }
    
        // Парсим выражение (это может быть 0..foe или arr)
        let iterableExpr = this.parseExpression();
    
        this.expect(TT.RPAREN);
        let body = this.parseBlock();
    
        return { type: 'For', varName, iterableExpr, body, pos };
    }

    parseImport() {
        this.advance(); // use
        
        let isHash = false;
        if (this.match(TT.HASH)) {
            isHash = true;
        }
        
        let path = "";
        while (this.peekToken.type === TT.IDENT || this.peekToken.literal === '/') {
            path += this.peekToken.literal;
            this.advance();
        }
        
        // Если был use std/io &iostream
        let alias = null;
        if (this.match(TT.AMPERSAND)) {
            alias = this.expect(TT.IDENT).literal;
        }
    
        return { type: 'Import', path, isHash, alias };
    }
    
    parseComparison() {
        let left = this.parseTerm();
        
        // Обработка оператора диапазона ..
        if (this.peekToken.type === TT.DOTDOT) {
            this.advance();
            let right = this.parseTerm();
            return { type: 'Range', start: left, end: right };
        }
    
        while (['<', '>', '<=', '>='].includes(this.peekToken.literal)) {
            let op = this.peekToken.literal;
            this.advance();
            let right = this.parseTerm();
            left = { type: 'Binary', op, left, right };
        }
        return left;
    }

    parseConst() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance(); // const
        let varType = this.parseType();
        let isExport = true;
        if (this.match(TT.STAR)) isExport = false;
        let name = this.expect(TT.IDENT).literal;
        this.expect(TT.EQUALS);
        let expr = this.parseExpression();
        this.match(TT.SEMICOLON);
        return { type: 'VarDecl', name, varType, expr, isConst: true, isExport, pos };
    }

    parseFunction() {
        console.log("parseFunction called");
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        let isAsync = false;
        if (this.peekToken.literal === 'async') { isAsync = true; this.advance(); }
        
        let retType = this.parseType();
        
        let isExport = true;
        if (this.match(TT.STAR)) isExport = false;
        
        let name = this.expect(TT.IDENT).literal;
        
        // Ожидаем скобку. Если её нет - это фатальная ошибка синтаксиса
        console.log("Expecting LPAREN. Current peekToken:", JSON.stringify(this.peekToken));
        this.expect(TT.LPAREN);
        
        let params = [];
        if (this.peekToken.type !== TT.RPAREN) {
            do {
                let pType = this.parseType();
                let pName = this.expect(TT.IDENT).literal;
                
                // --- НОВОЕ: Чтение значения по умолчанию ---
                let defaultValue = null;
                if (this.match(TT.EQUALS)) {
                    defaultValue = this.parseExpression();
                }
                
                params.push({ 
                    type: pType, 
                    name: pName, 
                    defaultValue: defaultValue 
                });
                
            } while (this.match(TT.COMMA));
        }
        
        this.expect(TT.RPAREN);
        
        let body = this.parseBlock();
        
        return { 
            type: 'Function', 
            name, 
            retType, 
            params, 
            body, 
            isAsync, 
            isExport,
            pos
        };
    }

    parseType() {
        let base = this.expect(TT.KEYWORD).literal;
        
        // Обработка T<int, string>
        if (base === 'T') {
            if (this.match(TT.LT)) {
                let allowed = [];
                do {
                    // Внутри T<> могут быть базовые типы
                    let typeName = this.expect(TT.KEYWORD).literal;
                    allowed.push(typeName);
                } while (this.match(TT.COMMA));
                this.expect(TT.GT);
                return { kind: 'T', allowed }; // Возвращаем объект!
            }
            return 'T';
        }
    
        if (base === 'arr') {
            if (this.match(TT.LBRACKET)) {
                let elem = this.parseType();
                this.expect(TT.RBRACKET);
                return `arr[${elem}]`;
            }
            return 'arr';
        }
        return base;
    }

    parseBlock() {
        this.expect(TT.LBRACE);
        let stmts = [];
        while (this.peekToken.type !== TT.RBRACE && this.peekToken.type !== TT.EOF) {
            stmts.push(this.parseStatement());
            if (this.peekToken.type === TT.SEMICOLON) this.advance();
        }
        this.expect(TT.RBRACE);
        return { type: 'Block', statements: stmts };
    }

    parseStatement() {
        let token = this.peekToken;
        
        if (token.type === TT.KEYWORD) {
            switch (token.literal) {
                case 'if': return this.parseIf();
                case 'while': return this.parseWhile();
                case 'for': return this.parseFor();
                case 'return': return this.parseReturn();
                case 'break': this.advance(); return { type: 'Break', line: token.line, col: token.col };
                case 'continue': this.advance(); return { type: 'Continue', line: token.line, col: token.col };
                case 'const': return this.parseVarDecl();
            }
            if (this.isType(token)) return this.parseVarDecl();
        }

        if (token.type === TT.IDENT) {
            // Проверка на присваивание или вызов
            let expr = this.parseExpression();
            return { type: 'ExpressionStatement', expression: expr };
        }

        return this.parseExpression();
    }

    parseIf() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance(); // if
        this.expect(TT.LPAREN);
        let cond = this.parseExpression();
        this.expect(TT.RPAREN);
        let then = this.parseBlock();
        
        let elsifs = [];
        let elseBlock = null;
        
        while (this.peekToken.literal === 'elsif') {
            this.advance();
            this.expect(TT.LPAREN);
            let eCond = this.parseExpression();
            this.expect(TT.RPAREN);
            let eBody = this.parseBlock();
            elsifs.push({ cond: eCond, body: eBody });
        }
        if (this.peekToken.literal === 'else') {
            this.advance();
            elseBlock = this.parseBlock();
        }
        
        return { type: 'If', cond, then, elsifs, elseBlock, pos };
    }

    parseWhile() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance();
        this.expect(TT.LPAREN);
        let cond = this.parseExpression();
        this.expect(TT.RPAREN);
        let body = this.parseBlock();
        return { type: 'While', cond, body, pos };
    }

    parseReturn() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance();
        let expr = null;
        if (this.peekToken.type !== TT.SEMICOLON && this.peekToken.type !== TT.RBRACE) {
            expr = this.parseExpression();
        }
        return { type: 'Return', expr, pos };
    }

    parseVarDecl() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        let isConst = false;
        if (this.peekToken.literal === 'const') { isConst = true; this.advance(); }
        
        let varType = this.parseType();
        let name = this.expect(TT.IDENT).literal;
        let expr = null;
        if (this.match(TT.EQUALS)) {
            expr = this.parseExpression();
        }
        return { type: 'VarDecl', varType, name, expr, isConst, pos };
    }

    parseExpression() { return this.parseAssignment(); }

    parseAssignment() {
        let left = this.parseLogicalOr();
        if (this.peekToken.type === TT.EQUALS) {
            this.advance();
            let right = this.parseAssignment();
            return { type: 'Assign', left, right };
        }
        return left;
    }

    parseLogicalOr() {
        let left = this.parseLogicalAnd();
        while (this.peekToken.type === TT.OR) {
            this.advance();
            let right = this.parseLogicalAnd();
            left = { type: 'Binary', op: '||', left, right };
        }
        return left;
    }

    parseLogicalAnd() {
        let left = this.parseEquality();
        while (this.peekToken.type === TT.AND) {
            this.advance();
            let right = this.parseEquality();
            left = { type: 'Binary', op: '&&', left, right };
        }
        return left;
    }

    parseEquality() {
        let left = this.parseComparison();
        while (this.peekToken.type === TT.EQEQ || this.peekToken.type === TT.NEQ) {
            let op = this.peekToken.literal;
            this.advance();
            let right = this.parseComparison();
            left = { type: 'Binary', op, left, right };
        }
        return left;
    }

    parseTerm() {
        let left = this.parseFactor();
        while (this.peekToken.literal === '+' || this.peekToken.literal === '-') {
            let op = this.peekToken.literal;
            this.advance();
            let right = this.parseFactor();
            left = { type: 'Binary', op, left, right };
        }
        return left;
    }

    parseFactor() {
        let left = this.parseUnary();
        while (['*', '/', '%', '**'].includes(this.peekToken.literal)) {
            let op = this.peekToken.literal;
            this.advance();
            let right = this.parseUnary();
            left = { type: 'Binary', op, left, right };
        }
        return left;
    }

    parseUnary() {
        if (['!', '-', '+', '$'].includes(this.peekToken.literal)) {
            let op = this.peekToken.literal;
            this.advance();
            let expr = this.parseUnary();
            return { type: 'Unary', op, expr };
        }
        return this.parseCall();
    }

    parseCall() {
        let expr = this.parsePrimary();
        
        while (true) {
            if (this.match(TT.LPAREN)) {
                let args = [];
                if (this.peekToken.type !== TT.RPAREN) {
                    do { args.push(this.parseExpression()); } while (this.match(TT.COMMA));
                }
                this.expect(TT.RPAREN);
                expr = { type: 'Call', callee: expr, args };
            } else if (this.match(TT.DOT)) {
                let prop = this.expect(TT.IDENT).literal;
                expr = { type: 'FieldAccess', object: expr, property: prop };
            } else if (this.match(TT.LBRACKET)) {
                let index = this.parseExpression();
                this.expect(TT.RBRACKET);
                expr = { type: 'IndexAccess', object: expr, index };
            } else {
                break;
            }
        }
        return expr;
    }

    parsePrimary() {
        let tok = this.peekToken;
        if (tok.type === TT.NUMBER) { this.advance(); return { type: 'Number', value: tok.literal }; }
        if (tok.type === TT.STRING) { this.advance(); return { type: 'String', value: tok.literal }; }
        if (tok.type === TT.IDENT) { this.advance(); return { type: 'Ident', name: tok.literal }; }
        if (tok.type === TT.KEYWORD && tok.literal === 'true') { this.advance(); return { type: 'Bool', value: true }; }
        if (tok.type === TT.KEYWORD && tok.literal === 'false') { this.advance(); return { type: 'Bool', value: false }; }
        if (tok.type === TT.KEYWORD && tok.literal === 'null') { this.advance(); return { type: 'Null' }; }
        
        // ВОТ ЭТА СТРОКА:
        if (tok.type === TT.KEYWORD && tok.literal === 'type') { this.advance(); return { type: 'Ident', name: 'type' }; }
        
        if (this.match(TT.LPAREN)) {
            let expr = this.parseExpression();
            this.expect(TT.RPAREN);
            return expr;
        }
        
        this.reporter.addError("0500", `Unexpected token '${tok.literal}'`, tok.line, tok.col);
        this.advance();
        return { type: 'Null' }; // Заглушка
    }
}

// ============================================================================
// 4. SEMANTIC ANALYZER (Базовый)
// ============================================================================

class SemanticAnalyzer {
    constructor(prog, reporter) {
        this.prog = prog;
        this.reporter = reporter;
        this.globalScope = {};
        this.scopes = [];
        this.currentFunction = null;
        this.imports = {};
    }

    analyze() {
        // 1. Обработка импортов
        for (let imp of this.prog.imports) {
            if (imp.path === 'std/io') {
                if (imp.isHash) {
                    this.imports['global_io'] = true;
                } else {
                    this.imports['io'] = true;
                    if (imp.alias) this.imports[imp.alias] = true;
                }
            }
        }

        // Регистрация функций и глобальных переменных
        for (let fn of this.prog.functions) {
            if (this.globalScope[fn.name]) {
                this.reporter.addError("1500", `Function '${fn.name}' already declared`, fn.pos.line, fn.pos.col);
            }
            this.globalScope[fn.name] = { type: fn.retType, kind: 'function', node: fn };
        }

        for (let v of this.prog.globalVars) {
            if (this.globalScope[v.name]) {
                this.reporter.addError("1500", `Global '${v.name}' already declared`, v.pos.line, v.pos.col);
            }
            this.globalScope[v.name] = { type: v.varType, kind: 'var', isConst: v.isConst };
        }

        // Проверка main
        let mainFn = this.globalScope['main'];
        if (!mainFn) {
            this.reporter.addError("1501", "No main() function found", 0, 0);
        } else if (mainFn.node.retType !== 'void') {
            this.reporter.addError("1502", "main() must return void", mainFn.node.pos.line, mainFn.node.pos.col);
        }

        for (let fn of this.prog.functions) {
            this.analyzeFunction(fn);
        }
    }

    analyzeFunction(fn) {
        this.currentFunction = fn;
        this.scopes = [{}]; // Локальный скоуп

        for (let param of fn.params) {
            this.scopes[0][param.name] = { type: param.type, kind: 'var' };
        }

        this.analyzeBlock(fn.body);
    }

    analyzeBlock(block) {
        for (let stmt of block.statements) {
            this.analyzeNode(stmt);
        }
    }

    resolveVar(name) {
        for (let i = this.scopes.length - 1; i >= 0; i--) {
            if (this.scopes[i][name]) return this.scopes[i][name];
        }
        return this.globalScope[name];
    }

    getExprType(node) {
        if (!node) return "void";
        switch (node.type) {
            case 'Number': return node.value.includes('.') ? 'double' : 'int';
            case 'String': return 'string';
            case 'Bool': return 'bool';
            case 'Null': return 'void';
            case 'Ident': 
                let sym = this.resolveVar(node.name);
                return sym ? sym.type : "unknown";
            case 'Binary':
                if (['==', '!=', '<', '>', '<=', '>=', '&&', '||'].includes(node.op)) return 'bool';
                if (node.op === '+') {
                    if (this.getExprType(node.left) === 'string' || this.getExprType(node.right) === 'string') return 'string';
                }
                return this.getExprType(node.left);
            case 'Unary': return node.op === '!' ? 'bool' : this.getExprType(node.expr);
            case 'Call':
                let isBuiltin = false;
                
                const builtinFuncs = [
                    'type', 'detruncate', 'to_int', 'to_float', 'to_double', 
                    'to_bool', 'to_string', 'to_char', 'to_chars', 'to_arr', 
                    'getConfig', 'getConfigField'
                ];
            
                if (node.callee.type === 'Ident' && builtinFuncs.includes(node.callee.name)) {
                    isBuiltin = true;
                }
                
                if (node.callee.type === 'FieldAccess' && node.callee.object.name === 'io') {
                    isBuiltin = true;
                }
                
                if (!isBuiltin) {
                    let name = node.callee.name || node.callee.property;
                    let sym = this.resolveVar(name);
                    if (!sym || sym.kind !== 'function') {
                        this.reporter.addError("1518", `Undefined function '${name}'`, 0, 0);
                    } else {
                        if (sym.node.params.length !== node.args.length) {
                            this.reporter.addError("1519", `Argument count mismatch for '${name}'`, 0, 0);
                        }
                    }
                }
                node.args.forEach(a => this.analyzeNode(a));
                break;
            default: return 'unknown';
        }
    }

    analyzeNode(node) {
        if (!node) return;

        switch (node.type) {
            case 'VarDecl':
                if (node.expr) {
                    this.analyzeNode(node.expr);
                    let exprType = this.getExprType(node.expr);
                    // Если varType это объект T, пропускаем строгую проверку (упрощенно)
                    if (typeof node.varType === 'string' && node.varType !== 'any' && exprType !== 'unknown' && node.varType !== exprType && !(node.varType === 'double' && exprType === 'int')) {
                        this.reporter.addError("1507", `Type mismatch: cannot assign '${exprType}' to '${node.varType}'`, node.pos.line, node.pos.col);
                    }
                }
                this.scopes[this.scopes.length - 1][node.name] = { type: node.varType, kind: 'var', isConst: node.isConst };
                break;
            case 'Assign':
                this.analyzeNode(node.right);
                if (node.left.type === 'Ident') {
                    let sym = this.resolveVar(node.left.name);
                    if (!sym) this.reporter.addError("1508", `Undefined variable '${node.left.name}'`, node.left.pos ? node.left.pos.line : 0, node.left.pos ? node.left.pos.col : 0);
                    else if (sym.isConst) this.reporter.addError("1509", `Cannot assign to constant '${node.left.name}'`, 0, 0);
                }
                break;
            case 'If':
                this.analyzeNode(node.cond);
                this.scopes.push({});
                this.analyzeBlock(node.then);
                this.scopes.pop();
                for (let e of node.elsifs) {
                    this.analyzeNode(e.cond);
                    this.scopes.push({});
                    this.analyzeBlock(e.body);
                    this.scopes.pop();
                }
                if (node.elseBlock) {
                    this.scopes.push({});
                    this.analyzeBlock(node.elseBlock);
                    this.scopes.pop();
                }
                break;
            case 'While':
                this.analyzeNode(node.cond);
                this.scopes.push({});
                this.analyzeBlock(node.body);
                this.scopes.pop();
                break;
            case 'Call':
                let isBuiltin = false;
                
                const builtinFuncs = [
                    'type', 'detruncate', 'to_int', 'to_float', 'to_double', 
                    'to_bool', 'to_string', 'to_char', 'to_chars', 'to_arr', 
                    'getConfig', 'getConfigField'
                ];
            
                if (node.callee.type === 'Ident' && builtinFuncs.includes(node.callee.name)) {
                    isBuiltin = true;
                }
                
                if (node.callee.type === 'FieldAccess' && node.callee.object.name === 'io') {
                    isBuiltin = true;
                }
                
                if (!isBuiltin) {
                    let name = node.callee.name || node.callee.property;
                    let sym = this.resolveVar(name);
                    if (!sym || sym.kind !== 'function') {
                        this.reporter.addError("1518", `Undefined function '${name}'`, 0, 0);
                    } else {
                        if (sym.node.params.length !== node.args.length) {
                            this.reporter.addError("1519", `Argument count mismatch for '${name}'`, 0, 0);
                        }
                    }
                }
                node.args.forEach(a => this.analyzeNode(a));
                break;
            case 'Binary':
            case 'Unary':
            case 'IndexAccess':
                break;
            case 'Return':
                if (node.expr) this.analyzeNode(node.expr);
                break;
            case 'Block':
                this.analyzeBlock(node);
                break;
            case 'ExpressionStatement':
                this.analyzeNode(node.expression);
                break;
        }
    }
}

// ============================================================================
// 5. INTERPRETER
// ============================================================================

class Interpreter {
    constructor(reporter) {
        this.reporter = reporter;
        this.output = "";
        this.globals = {};
        this.scopes = [];
        this.imports = {};
    }

    run(prog) {
        // Разбор импортов для рантайма
        for (let imp of prog.imports) {
            if (imp.path === 'std/io') {
                if (imp.isHash) {
                    this.imports['global_io'] = true;
                } else {
                    this.imports['io'] = true;
                    if (imp.alias) this.imports[imp.alias] = true;
                }
            }
        }
        
        this.output = `\x1b[90mMiceShell v1.0.0 (Skorpion Edition)\x1b[0m\n> skorpion build\n< Building...\n< Done!\n> run "./bin/playground"\n`;
        try {
            for (let v of prog.globalVars) {
                this.globals[v.name] = this.evaluate(v.expr);
            }
            for (let fn of prog.functions) {
                this.globals[fn.name] = { kind: 'function', node: fn };
            }

            if (this.globals['main']) {
                this.callFunction(this.globals['main'].node, []);
            }
        } catch (e) {
            if (e.type !== 'ReturnException') {
                this.output += `\x1b[31mRuntime Error: ${e.message}\x1b[0m\n`;
            }
        }
        return this.output;
    }
    
    getRuntimeType(val, declaredType = null) {
        if (val === null || val === undefined) return 'void';
        if (typeof val === 'boolean') return 'bool';
        
        if (typeof val === 'number') {
            if (declaredType === 'float' || declaredType === 'double') return declaredType;
            return Number.isInteger(val) ? 'int' : 'double';
        }
        
        if (typeof val === 'string') {
            if (declaredType === 'char') return 'char';
            return 'string';
        }
        
        if (Array.isArray(val)) {
            if (declaredType && typeof declaredType === 'string' && declaredType.startsWith('arr')) return declaredType;
            return 'arr';
        }
        if (typeof val === 'object') return 'dict';
        
        return 'any';
    }

    pushScope() { this.scopes.push({}); }
    popScope() { this.scopes.pop(); }
    
    define(name, val) { this.scopes[this.scopes.length - 1][name] = val; }
    
    lookup(name) {
        for (let i = this.scopes.length - 1; i >= 0; i--) {
            if (this.scopes[i][name] !== undefined) return this.scopes[i][name];
        }
        if (this.globals[name] !== undefined) return this.globals[name];
        throw new Error(`Undefined variable '${name}'`);
    }

    callFunction(fnNode, args) {
        this.pushScope();
        for (let i = 0; i < fnNode.params.length; i++) {
            this.define(fnNode.params[i].name, args[i]);
        }
        let result = null;
        try {
            this.evaluate(fnNode.body);
        } catch (e) {
            if (e.type === 'ReturnException') {
                result = e.value;
            } else {
                throw e;
            }
        }
        this.popScope();
        return result;
    }

    evaluate(node) {
        if (!node) return null;

        switch (node.type) {
            case 'Block':
                for (let stmt of node.statements) {
                    this.evaluate(stmt);
                }
                break;
            case 'VarDecl':
                let exprRaw = node.expr ? this.evaluate(node.expr) : null;
                let val = (exprRaw && exprRaw.__isValueObj) ? exprRaw.value : exprRaw;
                
                let actualType = node.varType;
                // Если это T, берем тип из выражения (объекта)
                if (typeof node.varType === 'object' && node.varType.kind === 'T') {
                    actualType = (exprRaw && exprRaw.__isValueObj) ? exprRaw.actualType : this.getRuntimeType(val);
                } else {
                    actualType = this.getRuntimeType(val, node.varType);
                }
            
                this.define(node.name, { value: val, declaredType: node.varType, actualType: actualType });
                break;
            
            case 'For':
                let iterableRaw = this.evaluate(node.iterableExpr);
                let iterableVal = (iterableRaw && iterableRaw.__isValueObj) ? iterableRaw.value : iterableRaw;
            
                if (Array.isArray(iterableVal)) {
                    for (let item of iterableVal) {
                        this.pushScope();
                        // Определяем переменную цикла (i)
                        this.define(node.varName, { 
                            value: item, 
                            actualType: this.getRuntimeType(item), 
                            declaredType: 'int' 
                        });
                        this.evaluate(node.body);
                        this.popScope();
                    }
                } else {
                    throw new Error("Cannot iterate over non-array in for loop");
                }
                break;
            
            case 'Range':
                let startRaw = this.evaluate(node.start);
                let endRaw = this.evaluate(node.end);
                let startVal = (startRaw && startRaw.__isValueObj) ? startRaw.value : startRaw;
                let endVal = (endRaw && endRaw.__isValueObj) ? endRaw.value : endRaw;
                
                let arr = [];
                for (let i = startVal; i <= endVal; i++) {
                    arr.push(i);
                }
                return { __isValueObj: true, value: arr, actualType: 'arr' };
                
            case 'Assign':
                let rightRaw = this.evaluate(node.right);
                let rightVal = (rightRaw && rightRaw.__isValueObj) ? rightRaw.value : rightRaw;
                if (node.left.type === 'Ident') {
                    let sym = this.lookup(node.left.name);
                    if (sym && typeof sym === 'object' && 'value' in sym) {
                        sym.value = rightVal;
                        sym.actualType = (rightRaw && rightRaw.__isValueObj) ? rightRaw.actualType : this.getRuntimeType(rightVal, sym.declaredType);
                    } else {
                        this.define(node.left.name, { value: rightVal, actualType: this.getRuntimeType(rightVal) });
                    }
                }
                break;
            case 'If':
                if (this.evaluate(node.cond)) {
                    this.pushScope();
                    this.evaluate(node.then);
                    this.popScope();
                } else {
                    let matched = false;
                    for (let e of node.elsifs) {
                        if (this.evaluate(e.cond)) {
                            this.pushScope();
                            this.evaluate(e.body);
                            this.popScope();
                            matched = true;
                            break;
                        }
                    }
                    if (!matched && node.elseBlock) {
                        this.pushScope();
                        this.evaluate(node.elseBlock);
                        this.popScope();
                    }
                }
                break;
            case 'While':
                while (this.evaluate(node.cond)) {
                    this.pushScope();
                    this.evaluate(node.body);
                    this.popScope();
                }
                break;
            case 'Return':
                throw { type: 'ReturnException', value: node.expr ? this.evaluate(node.expr) : null };
            case 'ExpressionStatement':
                this.evaluate(node.expression);
                break;
            case 'Number':
                let numStr = node.value;
                let isFloat = false;
                if (numStr.endsWith('f') || numStr.endsWith('F')) {
                    isFloat = true;
                    numStr = numStr.slice(0, -1); // Отрезаем 'f'
                }
                let numVal = Number(numStr);
                
                // Определяем тип по исходной строке, а не по JS-числу
                let numType = 'int';
                if (isFloat) {
                    numType = 'float';
                } else if (numStr.includes('.')) {
                    numType = 'double';
                }
                
                return { 
                    __isValueObj: true, 
                    value: numVal, 
                    actualType: numType 
                };
            case 'String':
                return node.value;
            case 'Bool':
                return node.value;
            case 'Null':
                return null;
            case 'Ident':
                let symIdent = this.lookup(node.name);
                if (symIdent && typeof symIdent === 'object' && 'value' in symIdent) {
                    // Если это переменная, возвращаем объект со значением и её типом
                    return { __isValueObj: true, value: symIdent.value, actualType: symIdent.actualType };
                }
                return symIdent;
            case 'Binary':
                let leftBinRaw = this.evaluate(node.left);
                let rightBinRaw = this.evaluate(node.right);
                
                let leftBin = (leftBinRaw && leftBinRaw.__isValueObj) ? leftBinRaw.value : leftBinRaw;
                let rightBin = (rightBinRaw && rightBinRaw.__isValueObj) ? rightBinRaw.value : rightBinRaw;
            
                switch (node.op) {
                    case '+': return leftBin + rightBin;
                    case '-': return leftBin - rightBin;
                    case '*': return leftBin * rightBin;
                    case '/': return leftBin / rightBin;
                    case '%': return leftBin % rightBin;
                    case '**': return leftBin ** rightBin;
                    case '==': return leftBin == rightBin;
                    case '!=': return leftBin != rightBin;
                    case '<': return leftBin < rightBin;
                    case '>': return leftBin > rightBin;
                    case '<=': return leftBin <= rightBin;
                    case '>=': return leftBin >= rightBin;
                    case '&&': return leftBin && rightBin;
                    case '||': return leftBin || rightBin;
                }
                break;
            case 'Unary':
                let exprValRaw = this.evaluate(node.expr);
                let exprVal = (exprValRaw && exprValRaw.__isValueObj) ? exprValRaw.value : exprValRaw;
                switch (node.op) {
                    case '!': return !exprVal;
                    case '-': return -exprVal;
                    case '$': return String(exprVal);
                }
            case 'Call':
                // 1. Обработка вызовов через точку (io.sendln или iostream.sendln)
                if (node.callee.type === 'FieldAccess') {
                    let objName = node.callee.object.name;
                    let method = node.callee.property;
                    
                    if (objName === 'io' || this.imports[objName]) {
                        let isIoCall = (objName === 'io' && this.imports['io']) || 
                                       (objName !== 'io' && this.imports[objName]);
                        
                        if (!isIoCall) {
                            throw new Error(`Module '${objName}' is not imported. Did you forget 'use std/io'?`);
                        }
                        
                        let args = node.args.map(a => this.evaluate(a));
                        if (method === 'sendln') {
                            let printVal = (args[0] && args[0].__isValueObj) ? args[0].value : args[0];
                            
                            // Если это массив или объект (dict), выводим красиво
                            if (typeof printVal === 'object' && printVal !== null) {
                                printVal = JSON.stringify(printVal);
                            }
                            
                            this.output += "< " + (printVal !== undefined ? printVal : "") + "\n";
                            return null;
                        }
                        if (method === 'sendf') {
                            let printVal = (args[0] && args[0].__isValueObj) ? args[0].value : args[0];
                            
                            if (typeof printVal === 'object' && printVal !== null) {
                                printVal = JSON.stringify(printVal);
                            }
                            
                            this.output += "< " + (printVal !== undefined ? printVal : "");
                            return null;
                        }
                    }
                }
            
                // 2. Встроенные функции
                if (node.callee.type === 'Ident') {
                    let name = node.callee.name;
                    let argNode = node.args[0];
                    
                    // Вспомогательная функция для извлечения значения
                    let getVal = (node) => {
                        let raw = this.evaluate(node);
                        return (raw && raw.__isValueObj) ? raw.value : raw;
                    };
                
                    if (name === 'type') {
                        let raw = this.evaluate(argNode);
                        if (raw && raw.__isValueObj) return raw.actualType;
                        return this.getRuntimeType(raw);
                    }
                
                    if (name === 'detruncate') {
                        if (argNode && argNode.type === 'Ident') {
                            let sym = this.lookup(argNode.name);
                            if (sym && typeof sym === 'object' && 'declaredType' in sym) {
                                let declType = sym.declaredType;
                                if (typeof declType === 'object' && declType.kind === 'T') {
                                    return `T<${declType.allowed.join(',')}>`;
                                }
                                return declType;
                            }
                        }
                        return 'unknown';
                    }
                
                    // --- НОВЫЕ ВСТРОЕННЫЕ ФУНКЦИИ ---
                    
                    if (name === 'to_int') {
                        let v = getVal(argNode);
                        let n = parseInt(v, 10);
                        return { __isValueObj: true, value: isNaN(n) ? 0 : n, actualType: 'int' };
                    }
                    
                    if (name === 'to_float' || name === 'to_double') {
                        let v = getVal(argNode);
                        let n = parseFloat(v);
                        return { __isValueObj: true, value: isNaN(n) ? 0.0 : n, actualType: name === 'to_float' ? 'float' : 'double' };
                    }
                    
                    if (name === 'to_bool') {
                        let v = getVal(argNode);
                        return { __isValueObj: true, value: Boolean(v), actualType: 'bool' };
                    }
                    
                    if (name === 'to_string') {
                        let v = getVal(argNode);
                        return { __isValueObj: true, value: String(v), actualType: 'string' };
                    }
                    
                    if (name === 'to_char') {
                        let v = getVal(argNode);
                        let s = String(v);
                        let ch = s.length > 0 ? s.charCodeAt(0) : 0; // Возвращает код первого байта, если так задумано
                        // Если нужен сам символ, то: let ch = s.length > 0 ? s[0] : '\0';
                        return { __isValueObj: true, value: ch, actualType: 'char' };
                    }
                    
                    if (name === 'to_chars') {
                        let v = getVal(argNode);
                        let s = String(v);
                        let chars = s.split('').map(c => c.charCodeAt(0)); // Массив байтов/кодов
                        return { __isValueObj: true, value: chars, actualType: 'arr' };
                    }
                    
                    if (name === 'to_arr') {
                        let v = getVal(argNode);
                        // Если это уже массив, возвращаем его, иначе заворачиваем в массив
                        let arr = Array.isArray(v) ? v : [v];
                        return { __isValueObj: true, value: arr, actualType: 'arr' };
                    }
                
                    if (name === 'getConfig') {
                        // Возвращаем заготовленный объект (dict)
                        let mockConfig = {
                            app_name: "Skorpion Playground",
                            version: "v2026.11-b01",
                            theme: "dark",
                            debug_mode: true
                        };
                        return { __isValueObj: true, value: mockConfig, actualType: 'dict' };
                    }
                    
                    if (name === 'getConfigField') {
                        let fieldName = getVal(argNode); // Получаем имя поля (например, "version")
                        
                        let mockConfig = {
                            app_name: "Skorpion Playground",
                            version: "v2026.11-b01",
                            theme: "dark",
                            debug_mode: true
                        };
                    
                        let val = mockConfig[fieldName];
                        
                        // Если поле не найдено, возвращаем пустую строку
                        if (val === undefined) {
                            return { __isValueObj: true, value: "", actualType: 'string' };
                        }
                        
                        // Возвращаем как строку, так как в доке указано -> string
                        return { __isValueObj: true, value: String(val), actualType: 'string' };
                    }
                }

                // 3. Обработка прямых вызовов (sendln, если use #std/io)
                if (node.callee.type === 'Ident' && this.imports['global_io']) {
                    let method = node.callee.name;
                    if (method === 'sendln' || method === 'sendf') {
                        let args = node.args.map(a => this.evaluate(a));
                        if (method === 'sendln') {
                            this.output += "< " + (args[0] !== undefined ? args[0] : "") + "\n";
                        } else {
                            this.output += "< " + (args[0] !== undefined ? args[0] : "");
                        }
                        return null;
                    }
                }
            
                // 4. Пользовательские функции
                let calleeName = node.callee.type === 'Ident' ? node.callee.name : node.callee.property;
                
                if (node.callee.type === 'FieldAccess' && node.callee.object.name === 'io') {
                     throw new Error(`Module 'io' is not imported.`);
                }
            
                let fnSym = this.lookup(calleeName);
                if (fnSym && fnSym.kind === 'function') {
                    let args = node.args.map(a => this.evaluate(a));
                    return this.callFunction(fnSym.node, args);
                }
                throw new Error(`Not a function: ${calleeName}`);
                
            case 'IndexAccess':
                let obj = this.evaluate(node.object);
                let idx = this.evaluate(node.index);
                return obj[idx];
        }
        return null;
    }
}

// ============================================================================
// 6. RUNNER (Точка входа)
// ============================================================================

window.runSkorpion = function(sourceCode) {
    const reporter = new ErrorReporter(sourceCode, "playground.sk");
    
    try {
        // 1. Лексер
        const lexer = new Lexer(sourceCode, reporter);
        
        // 2. Парсер
        const parser = new Parser(lexer, reporter);
        const ast = parser.parse();

        if (reporter.hasErrors()) {
            return reporter.getReport();
        }

        // 3. Семантика
        const sema = new SemanticAnalyzer(ast, reporter);
        sema.analyze();

        if (reporter.hasErrors()) {
            return reporter.getReport();
        }

        // 4. Выполнение
        const interpreter = new Interpreter(reporter);
        const result = interpreter.run(ast);

        return result;

    } catch (e) {
        // Если что-то пошло не так на уровне движка
        return `\x1b[31mInternal Compiler Error: ${e.message}\n${e.stack}\x1b[0m\n`;
    }
};