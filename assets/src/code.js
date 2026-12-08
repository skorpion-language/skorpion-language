document.addEventListener('DOMContentLoaded', function() {
    /* const tokenDescriptions = {
        kw: {
            'use': 'Imports a module or namespace', 'const': 'Declares an immutable variable', 'if': 'Conditional statement', 'elsif': 'Alternative conditional branch', 'else': 'Fallback conditional branch', 'case': 'Pattern matching statement', 'for': 'Loop statement', 'in': 'Iterator keyword for for-loops', 'break': 'Exits the current loop', 'continue': 'Skips to the next iteration of the loop', 'do': 'Starts a do-while loop block', 'while': 'Loop statement with a condition', 'type': 'Type inspection operator', 'return': 'Completes function execution and returns a value', 'null': 'Null literal', 'void': 'Absence of return value', 'int': 'Integer type keyword', 'char': 'Character type keyword', 'string': 'String type keyword', 'async': 'Declares an asynchronous function', 'await': 'Suspends execution until an async value is ready', 'notready': 'Represents an unresolved async value', 'arr': 'Array type keyword', 'dict': 'Dictionary type keyword', 'float': 'Float type keyword', 'double': 'Double precision type keyword', 'bool': 'Boolean type keyword', 'any': 'Any type keyword', 'true': 'Boolean true literal', 'false': 'Boolean false literal', 'T': 'Generic type parameter', 'new': 'Declares a new error type', 'inherit': 'Specifies parent error type', 'Error': 'Base error type', 'throw': 'Throws an error', 'try': 'Starts a try block', 'catch': 'Catches an error', 'as': 'Binds caught error to a variable', 'includeC': 'Includes raw C code', 'IknowIdo': 'Explicitly allows unsafe code'
        },
        types: {
            'int': 'Integer: whole number type', 'float': 'Float: single-precision floating point', 'double': 'Double: 64-bit floating point', 'bool': 'Boolean: true or false', 'string': 'String: text sequence', 'char': 'Character: single byte character', 'void': 'Void: no value', 'arr': 'Array: ordered collection', 'dict': 'Dictionary: key-value collection', 'any': 'Any: dynamic type', 'T': 'Generic: union type parameter', 'Error': 'Error: base error type'
        },
        op: {
            '...': 'Spread operator', '..': 'Range operator', '==': 'Equality comparison', '!=': 'Inequality comparison', '<=': 'Less than or equal', '>=': 'Greater than or equal', '<': 'Less than', '>': 'Greater than', '+': 'Addition', '-': 'Subtraction', '*': 'Multiplication', '/': 'Division', '%': 'Modulo', '**': 'Exponentiation', '=': 'Assignment', '+=': 'Addition assignment', '-=': 'Subtraction assignment', '*=': 'Multiplication assignment', '/=': 'Division assignment', '%=': 'Modulo assignment', '**=': 'Exponentiation assignment', '++': 'Increment', '--': 'Decrement', '&&': 'Logical AND', '||': 'Logical OR', '!': 'Logical NOT', '&': 'Reference or import alias', '^': 'Format suffix', '~': 'Raw string delimiter', '?': 'Ternary condition', ':': 'Ternary separator', '@': 'Version specifier', '#': 'Wildcard import', '$': 'String conversion'
        },
        str: { '"': 'String literal', '"""': 'Multiline string literal', '~~~': 'Raw code block' },
        comment: { '//': 'Single line comment', '/*': 'Multiline comment' },
        num: {}, func: {}
    }; */

    const tokenDescriptions = {};

    const rules = {
        sk: {
            keywords: "use const if elsif else case for in break continue do while type return null void int char string async await notready arr dict float double bool any true false T new inherit Error throw try catch as includeC IknowIdo defer AND OR XOR NOT NAND",
            types: "int float double bool string char void arr dict any T Error",
            operators: "... .. == != <= >= < > + - * / % ** = += -= *= /= %= **= ++ -- && || ! & | ^ ~ ? : @ # $ <>",
            singleLineComment: "//",
            multilineComments: [["/*", "*/"]],
            strings: ["'", '"'],
            multilineStrings: ['"""', "'''", '~~~'],
            numberSuffix: "[fF]?"
        }
    };

    function languageName(short) {
        const langs = { "sk": "Skorpion", "spc": "Skorpion configuration", "skd": "Skorpion dependencies", "txt": "Plain text", "cmd": "Console" };
        return langs[short] || 'Plain Text';
    }

    function escapeRegex(str) { return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
    function escapeText(str) { return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function escapeAttr(str) { return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

    function parseTokens(str) {
        if (!str) return [];
        return str.trim().split(/\s+/).map(escapeRegex).sort((a, b) => b.length - a.length);
    }

    function buildRegex(lang) {
        const rule = rules[lang] || rules.sk;
        const parts = [];

        const strAlts = [];
        (rule.multilineStrings || []).forEach(pair => {
            const open = Array.isArray(pair) ? pair[0] : pair;
            const close = Array.isArray(pair) ? pair[1] : pair;
            strAlts.push(`${escapeRegex(open)}[\\s\\S]*?${escapeRegex(close)}`);
        });
        (rule.strings || []).forEach(q => {
            const e = escapeRegex(q);
            strAlts.push(`${e}(?:\\\\.|[^${e}\\\\])*${e}`);
        });
        if (strAlts.length) parts.push(`(?<str>${strAlts.join('|')})`);

        const comAlts = [];
        (rule.multilineComments || []).forEach(([open, close]) => {
            comAlts.push(`${escapeRegex(open)}[\\s\\S]*?${escapeRegex(close)}`);
        });
        if (rule.singleLineComment) comAlts.push(`${escapeRegex(rule.singleLineComment)}.*`);
        if (comAlts.length) parts.push(`(?<comment>${comAlts.join('|')})`);

        const opTokens = parseTokens(rule.operators);
        if (opTokens.length) parts.push(`(?<op>${opTokens.join('|')})`);

        const kwTokens = parseTokens(rule.keywords);
        if (kwTokens.length) parts.push(`(?<kw>\\b(?:${kwTokens.join('|')})\\b)`);

        const typeTokens = parseTokens(rule.types);
        if (typeTokens.length) parts.push(`(?<type>\\b(?:${typeTokens.join('|')})\\b)`);

        parts.push(`(?<num>\\b(?:0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|\\d+(?:\\.\\d+)?)(?:${rule.numberSuffix || ''})\\b)`);
        parts.push(`(?<func>\\b[a-zA-Z_]\\w*(?=\\s*\\())`);

        return new RegExp(parts.join('|'), 'g');
    }

    const TOKEN_ORDER = ['str', 'comment', 'op', 'kw', 'type', 'num', 'func'];

    // --- ПАРСЕР ANSI ---
    function parseAnsi(text) {
        text = text.replace(/\\x1b|\\033/g, '\x1b'); 
    
        const ansiRegex = /\x1b\[([0-9;]*)m/g;
        
        // Карта базовых цветов (стандартные ANSI)
        const colors = {
            30: '#000000', 31: '#ff5555', 32: '#50fa7b', 33: '#f1fa8c',
            34: '#6272a4', 35: '#bd93f9', 36: '#8be9fd', 37: '#f8f8f2',
            90: '#6272a4', 91: '#ff5555', 92: '#50fa7b', 93: '#f1fa8c',
            94: '#6272a4', 95: '#bd93f9', 96: '#8be9fd', 97: '#ffffff'
        };
        
        const bgs = {
            40: '#000000', 41: '#ff5555', 42: '#50fa7b', 43: '#f1fa8c',
            44: '#6272a4', 45: '#bd93f9', 46: '#8be9fd', 47: '#f8f8f2',
            100: '#000000', 101: '#ff5555', 102: '#50fa7b', 103: '#f1fa8c',
            104: '#6272a4', 105: '#bd93f9', 106: '#8be9fd', 107: '#ffffff'
        };
    
        let result = '';
        let lastIndex = 0;
        let match;
        let currentStyles = {};
        let isSpanOpen = false; // <--- Флаг для отслеживания открытого тега
    
        function openSpan() {
            const styleParts = [];
            if (currentStyles.color) styleParts.push(`color: ${currentStyles.color}`);
            if (currentStyles.bg) styleParts.push(`background-color: ${currentStyles.bg}`);
            if (currentStyles.bold) styleParts.push('font-weight: bold');
            if (currentStyles.dim) styleParts.push('opacity: 0.5');
            if (currentStyles.italic) styleParts.push('font-style: italic');
            if (currentStyles.underline) styleParts.push('text-decoration: underline');
            
            if (styleParts.length > 0) {
                isSpanOpen = true;
                return `<span style="${styleParts.join('; ')}">`;
            }
            isSpanOpen = false;
            return '';
        }
    
        while ((match = ansiRegex.exec(text)) !== null) {
            result += escapeText(text.slice(lastIndex, match.index));
            const codes = match[1].split(';').filter(Boolean).map(Number);
            
            // Закрываем предыдущий тег перед изменением стилей
            if (isSpanOpen) {
                result += '</span>';
                isSpanOpen = false;
            }
    
            if (codes.length === 0 || codes.includes(0)) {
                // Сброс всех стилей (полный сброс)
                currentStyles = {};
            } else {
                for (let i = 0; i < codes.length; i++) {
                    const code = codes[i];
                    
                    if (code === 1) currentStyles.bold = true;
                    else if (code === 2) currentStyles.dim = true;
                    else if (code === 3) currentStyles.italic = true;
                    else if (code === 4) currentStyles.underline = true;
                    else if (code === 22) { currentStyles.bold = false; currentStyles.dim = false; }
                    else if (code === 23) currentStyles.italic = false;
                    else if (code === 24) currentStyles.underline = false;
                    else if (colors[code]) currentStyles.color = colors[code];
                    else if (bgs[code]) currentStyles.bg = bgs[code];
                    // Поддержка 256 цветов (38;5;n и 48;5;n)
                    else if (code === 38 && codes[i+1] === 5) {
                        currentStyles.color = get256Color(codes[i+2]);
                        i += 2;
                    }
                    else if (code === 48 && codes[i+1] === 5) {
                        currentStyles.bg = get256Color(codes[i+2]);
                        i += 2;
                    }
                    // TrueColor (38;2;r;g;b и 48;2;r;g;b)
                    else if (code === 38 && codes[i+1] === 2) {
                        currentStyles.color = `rgb(${codes[i+2]},${codes[i+3]},${codes[i+4]})`;
                        i += 4;
                    }
                    else if (code === 48 && codes[i+1] === 2) {
                        currentStyles.bg = `rgb(${codes[i+2]},${codes[i+3]},${codes[i+4]})`;
                        i += 4;
                    }
                }
            }
            
            // Открываем новый тег (если есть стили)
            result += openSpan();
            lastIndex = ansiRegex.lastIndex;
        }
        
        // Добавляем оставшийся текст
        result += escapeText(text.slice(lastIndex));
        
        // Закрываем последний тег, если он остался открытым в конце строки
        if (isSpanOpen) {
            result += '</span>';
        }
        
        return result;
    }
    
    // Вспомогательная функция для 256-цветной палитры
    function get256Color(n) {
        if (n < 16) {
            // Стандартные цвета
            const basic = ['#000000','#800000','#008000','#808000','#000080','#800080','#008080','#c0c0c0',
                           '#808080','#ff0000','#00ff00','#ffff00','#0000ff','#ff00ff','#00ffff','#ffffff'];
            return basic[n] || '#ffffff';
        }
        if (n >= 232) {
            // Градации серого
            const v = (n - 232) * 10 + 8;
            return `rgb(${v},${v},${v})`;
        }
        // Цветовой куб 6x6x6
        n -= 16;
        const r = Math.floor(n / 36);
        const g = Math.floor((n % 36) / 6);
        const b = n % 6;
        const toHex = (c) => (c === 0 ? 0 : c * 40 + 55).toString(16).padStart(2, '0');
        return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }
    
    function highlightCmd(code) {
        const lines = code.split('\n');
        return lines.map(line => {
            let result = '';
            let trimmed = line.trimStart();
            
            // Ввод команды
            if (trimmed.startsWith('>')) {
                let rest = trimmed.substring(1).trimStart();
                result += `<span class="code-comment">&gt;&gt;&gt;</span> `;
                
                // Ищем первое слово (команду)
                let match = rest.match(/^([^\s]+)(.*)$/);
                if (match) {
                    // Команда
                    result += `<span class="code-str">${escapeText(match[1])}</span>`;
                    let args = match[2];
                    
                    // Парсим аргументы посимвольно
                    let i = 0;
                    while (i < args.length) {
                        let char = args[i];
                        
                        // Строки в кавычках (ЗЕЛЕНЫЙ ЦВЕТ - code-num)
                        if (char === '"' || char === "'") {
                            let quote = char;
                            let str = char;
                            i++;
                            while (i < args.length && args[i] !== quote) {
                                if (args[i] === '\\' && i + 1 < args.length) {
                                    str += args[i] + args[i+1];
                                    i += 2;
                                } else {
                                    str += args[i];
                                    i++;
                                }
                            }
                            if (i < args.length) {
                                str += args[i]; // Закрывающая кавычка
                                i++;
                            }
                            // ИСПОЛЬЗУЕМ code-num ВМЕСТО code-str
                            result += `<span class="code-num">${escapeText(str)}</span>`;
                        }
                        // Операторы (>, <, |, &)
                        else if (['>', '<', '|', '&', '='].includes(char)) {
                            result += `<span class="code-op">${escapeText(char)}</span>`;
                            i++;
                        }
                        // Обычный текст
                        else {
                            let text = '';
                            while (i < args.length && !['"', "'", '>', '<', '|', '&', '='].includes(args[i])) {
                                text += args[i];
                                i++;
                            }
                            result += escapeText(text);
                        }
                    }
                } else {
                    result += escapeText(rest);
                }
            } 
            // Вывод
            else if (trimmed.startsWith('<')) {
                let rest = trimmed.substring(1);
                result += `<span class="code-comment">&lt;</span>`;
                result += parseAnsi(rest);
            } 
            // Обычный текст
            else {
                result += parseAnsi(line);
            }
            
            return result;
        }).join('\n');
    }

    function highlightCode(code, lang) {
        if (lang === 'cmd') {
            return highlightCmd(code);
        }

        const regex = buildRegex(lang);
        const escaped = escapeText(code);

        const html = escaped.replace(regex, function(match, ...args) {
            const groups = args[args.length - 1];
            let className = null, tokenValue = null, dictKey = null;

            for (const key of TOKEN_ORDER) {
                if (groups[key] !== undefined) {
                    className = 'code-' + key;
                    tokenValue = groups[key];
                    dictKey = key;
                    break;
                }
            }
            if (!className) return match;

            let descriptionAttr = '';
            const dict = tokenDescriptions[dictKey];
            if (dict && dict[tokenValue]) descriptionAttr = ` data-description="${escapeAttr(dict[tokenValue])}"`;

            if (tokenValue.indexOf('\n') !== -1) {
                return tokenValue.split('\n').map(l => `<span class="${className}"${descriptionAttr}>${l}</span>`).join('\n');
            }
            return `<span class="${className}"${descriptionAttr}>${tokenValue}</span>`;
        });

        return html.split('\n').map(line => `<span class="code-line">${line}</span>`).join('');
    }

    function highlightNoTooltips(code, lang, ghost = null) {
        const regex = buildRegex(lang);
        const lines = code.split('\n');
        const resultLines = [];
        
        let ghostLine = -1;
        let ghostCol = -1;
        
        if (ghost) {
            const textBefore = code.substring(0, ghost.start);
            ghostLine = (textBefore.match(/\n/g) || []).length;
            const lastNewline = textBefore.lastIndexOf('\n');
            ghostCol = ghost.start - lastNewline - 1;
        }
    
        for (let i = 0; i < lines.length; i++) {
            let line = lines[i];
            let result = '';
            let lastIndex = 0;
            let match;
            regex.lastIndex = 0;
    
            while ((match = regex.exec(line)) !== null) {
                const plainText = line.slice(lastIndex, match.index);
                
                // Если призрак должен быть вставлен перед этим текстом
                if (ghost && i === ghostLine && ghostCol >= lastIndex && ghostCol <= match.index) {
                    const beforeText = plainText.slice(0, ghostCol - lastIndex);
                    const afterText = plainText.slice(ghostCol - lastIndex);
                    result += escapeText(beforeText);
                    result += `<span class="ghost-text">${escapeText(ghost.fullWord.substring(ghost.typed.length))}</span>`;
                    result += escapeText(afterText);
                    ghostCol = -1; // Сбрасываем, чтобы не вставить дважды
                } else {
                    result += escapeText(plainText);
                }
    
                let className = null;
                for (const key of TOKEN_ORDER) {
                    if (match.groups && match.groups[key] !== undefined) {
                        className = 'code-' + key;
                        break;
                    }
                }
                
                const tokenValue = match[0];
                
                // Если призрак должен быть вставлен внутри токена
                if (ghost && i === ghostLine && ghostCol >= match.index && ghostCol <= regex.lastIndex) {
                    const splitIdx = ghostCol - match.index;
                    const beforeToken = tokenValue.slice(0, splitIdx);
                    const afterToken = tokenValue.slice(splitIdx);
                    
                    if (className) {
                        result += `<span class="${className}">${escapeText(beforeToken)}`;
                        result += `<span class="ghost-text">${escapeText(ghost.fullWord.substring(ghost.typed.length))}</span>`;
                        result += `${escapeText(afterToken)}</span>`;
                    } else {
                        result += escapeText(beforeToken);
                        result += `<span class="ghost-text">${escapeText(ghost.fullWord.substring(ghost.typed.length))}</span>`;
                        result += escapeText(afterToken);
                    }
                    ghostCol = -1;
                } else {
                    if (className) {
                        result += `<span class="${className}">${escapeText(tokenValue)}</span>`;
                    } else {
                        result += escapeText(tokenValue);
                    }
                }
                lastIndex = regex.lastIndex;
            }
            
            // Обработка остатка строки
            const remainingText = line.slice(lastIndex);
            if (ghost && i === ghostLine && ghostCol >= lastIndex) {
                const splitIdx = ghostCol - lastIndex;
                const beforeText = remainingText.slice(0, splitIdx);
                const afterText = remainingText.slice(splitIdx);
                result += escapeText(beforeText);
                result += `<span class="ghost-text">${escapeText(ghost.fullWord.substring(ghost.typed.length))}</span>`;
                result += escapeText(afterText);
            } else {
                result += escapeText(remainingText);
            }
    
            resultLines.push(`<span class="code-line">${result}</span>`);
        }
    
        return resultLines.join(''); 
    }

    function createHeader(fileName, lang, isEditor) {
        const header = document.createElement('div');
        header.className = 'code-header';
        let keyhelp = "";
        
        let buttonsHTML = `
            <button class="copy button" type="button">&#xebcc; Copy</button>
            <button class="rawbtn button" type="button">&#xeaee; Raw</button>
            <button class="downbtn button" type="button">&#xec74; Download</button>
        `;

        if (isEditor) {
            keyhelp = `
            <span class="keys" style="font-weight: 400; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;" data-description='<h6>Keyboard shortcuts</h6>
            <ul>
            <li><span class="badge"><b>Ctrl + Z</b></span> - Undo</li>
            <li><span class="badge"><b>Ctrl + Y</b></span> - Redo</li>
            <li><span class="badge"><b>Ctrl + C</b></span> - Copy</li>
            <li><span class="badge"><b>Ctrl + V</b></span> - Paste</li>
            <li><span class="badge"><b>Ctrl + /</b></span> - Comment/Uncomment</li>
            <li><span class="badge"><b>Ctrl + Shift + D</b></span> - Duplicate</li>
            </ul>'>&#xea65;</span>`;
            buttonsHTML = `
                <button class="runbtn button" type="button">&#xeb2c; Run</button>
                <button class="copy button" type="button">&#xebcc; Copy</button>
                <button class="rawbtn button" type="button">&#xeaee; Raw</button>
                <button class="downbtn button" type="button">&#xec74; Download</button>
                <div class="clear-group">
                    <button class="clearbtn button" type="button">&#xea81; Clear</button>
                    <div class="clear-confirm">
                        <button class="cancelbtn button" type="button">Cancel</button>
                        <button class="confirmbtn button danger" type="button">Confirm</button>
                    </div>
                </div>
            `;
        }

        header.innerHTML = `
            <button class="co is-open" type="button" aria-expanded="true"></button>
            <span class="file badge">${escapeAttr(fileName)}</span>
            <span class="lang">${escapeAttr(languageName(lang))}</span>${keyhelp}
            ${buttonsHTML}
        `;
        return header;
    }

    // === Textarea Highlight ===
    document.querySelectorAll('textarea[data-highlight]').forEach(textarea => {
        const wrapper = textarea.closest('.editor');
        const content = wrapper.querySelector('.editor-content');
        const inner = wrapper.querySelector('.editor-content-inner');
        const placeholderEl = document.createElement('div');
        placeholderEl.className = 'editor-placeholder';
        placeholderEl.textContent = wrapper.dataset.placeholder || '';
        inner.appendChild(placeholderEl);
        const codeEl = wrapper.querySelector('.editor-highlight code');
        const preEl = wrapper.querySelector('.editor-highlight');
        const linesEl = wrapper.querySelector('.editor-lines');
        const lang = wrapper.dataset.lang || 'sk';
        const fileName = wrapper.dataset.file || 'code.sk';
        
        const storageKey = `skorpion_editor_${fileName}`;
    
        const header = createHeader(fileName, lang, true);
        wrapper.insertBefore(header, content);
        const coBtn = header.querySelector('.co');
    
        const savedText = sessionStorage.getItem(storageKey);
        if (savedText !== null) textarea.value = savedText;
    
        let saveTimeout;
        
        // Словарь для автодополнения (Ghost Text)
        const allWords = new Set();
        rules.sk.keywords.split(' ').forEach(w => allWords.add(w));
        rules.sk.types.split(' ').forEach(w => allWords.add(w));
        ['type', 'detruncate', 'to_int', 'to_float', 'to_double', 'to_bool', 'to_string', 'to_char', 'to_chars', 'to_arr', 'getConfig', 'getConfigField', 'sendln', 'sendf', 'io'].forEach(w => allWords.add(w));
        
        let ghostSuggestion = null; // { fullWord: 'string', typed: 'str', start: 10, end: 12 }
    
        function updateHeight() {
            textarea.style.height = 'auto';
            textarea.style.height = textarea.scrollHeight + 'px';
        }
    
        function update() {
            // 1. Вычисляем подсказку
            calculateGhost();

            const hasText = textarea.value.trim().length > 0;
            if (hasText) {
                inner.classList.remove('show-placeholder');
            } else {
                inner.classList.add('show-placeholder');
            }
            
            // 2. Передаем подсказку в генератор...
            let val = textarea.value;
            if (!val.endsWith('\n')) val += '\n'; 
            codeEl.innerHTML = highlightNoTooltips(val, lang, ghostSuggestion);
                    
            // 3. Номера строк
            const newlines = (textarea.value.match(/\n/g) || []).length;
            const lineCount = newlines + 1;
            
            let linesHTML = '';
            for (let i = 1; i <= lineCount; i++) {
                linesHTML += i + '\n';
            }
            linesEl.textContent = linesHTML;
            
            updateHeight();
            syncScroll();
        }
    
        function calculateGhost() {
            ghostSuggestion = null;
            const val = textarea.value;
            const pos = textarea.selectionStart;
    
            if (textarea.selectionStart !== textarea.selectionEnd) return;
    
            const textBefore = val.substring(0, pos);
            const match = textBefore.match(/([a-zA-Z_]\w*)$/);
            
            if (match) {
                const typedWord = match[1];
                
                for (const word of allWords) {
                    if (word.startsWith(typedWord) && word !== typedWord) {
                        ghostSuggestion = {
                            fullWord: word,
                            typed: typedWord,
                            start: pos,
                            end: pos
                        };
                        break;
                    }
                }
            }
        }
    
        function syncScroll() {
            preEl.scrollTop = textarea.scrollTop;
            preEl.scrollLeft = textarea.scrollLeft;
            linesEl.scrollTop = textarea.scrollTop;
        }
    
        textarea.addEventListener('input', () => {
            update();
            clearTimeout(saveTimeout);
            saveTimeout = setTimeout(() => {
                sessionStorage.setItem(storageKey, textarea.value);
            }, 300);
        });
    
        textarea.addEventListener('scroll', syncScroll);
        
        // === 1. ОБРАБОТКА СПЕЦИАЛЬНЫХ КЛАВИШ (Tab, Enter, Backspace) ===
        textarea.addEventListener('keydown', e => {
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const val = textarea.value;

            if ((e.ctrlKey || e.metaKey) && (e.key === '/' || e.key === '|' || e.key === '\\' || e.code === 'Slash')) {
                e.preventDefault();

                const start = textarea.selectionStart;
                const end = textarea.selectionEnd;
                const val = textarea.value;

                // 1. Находим границы строк
                let lineStart = val.lastIndexOf('\n', start - 1) + 1;
                let lineEnd = val.indexOf('\n', end);
                if (lineEnd === -1) lineEnd = val.length;

                const textBlock = val.substring(lineStart, lineEnd);
                const lines = textBlock.split('\n');

                // 2. Проверяем, все ли строки закомментированы
                const allCommented = lines.every(line => /^\s*\/\//.test(line) || line.trim() === '');

                let newTextBlock;

                // Индекс строки, на которой стоит курсор (или начало выделения)
                const textBeforeCursor = val.substring(lineStart, start);
                const currentLineIndex = textBeforeCursor.split('\n').length - 1;
                
                // Индекс строки, на которой заканчивается выделение
                const textBeforeEnd = val.substring(lineStart, end);
                const endLineIndex = textBeforeEnd.split('\n').length - 1;

                let deltaStart = 0;
                let deltaEnd = 0;

                if (allCommented) {
                    // РАСКОММЕНТИРУЕМ
                    newTextBlock = lines.map((line, i) => {
                        const match = line.match(/^(\s*)\/\/\s?/);
                        if (match) {
                            const removed = match[0].length - match[1].length;
                            
                            // Считаем сдвиг для начала
                            if (i === currentLineIndex) {
                                const cursorInLine = start - lineStart - lines.slice(0, i).reduce((acc, l) => acc + l.length + 1, 0);
                                const removedBeforeCursor = Math.min(removed, Math.max(0, cursorInLine - match[1].length));
                                deltaStart = -removedBeforeCursor;
                            }
                            // Считаем сдвиг для конца (если выделение в одну строку или на разных строках)
                            if (i === endLineIndex) {
                                const endInLine = end - lineStart - lines.slice(0, i).reduce((acc, l) => acc + l.length + 1, 0);
                                const removedBeforeEnd = Math.min(removed, Math.max(0, endInLine - match[1].length));
                                deltaEnd = -removedBeforeEnd;
                            }
                            
                            return line.replace(/^(\s*)\/\/\s?/, '$1');
                        }
                        return line;
                    }).join('\n');
                } else {
                    // КОММЕНТИРУЕМ
                    newTextBlock = lines.map((line, i) => {
                        if (line.trim() === '') return line;
                        const match = line.match(/^(\s*)/);
                        const indent = match[1];

                        if (i === currentLineIndex) deltaStart = 3; // добавили "// "
                        if (i === endLineIndex) deltaEnd = 3;       // добавили "// "

                        return indent + '// ' + line.substring(indent.length);
                    }).join('\n');
                }

                // Применяем изменения
                textarea.value = val.substring(0, lineStart) + newTextBlock + val.substring(lineEnd);

                // Применяем сдвиги к выделению или курсору
                if (start !== end) {
                    textarea.selectionStart = start + deltaStart;
                    textarea.selectionEnd = end + deltaEnd;
                } else {
                    textarea.selectionStart = textarea.selectionEnd = start + deltaStart;
                }

                update();
                sessionStorage.setItem(storageKey, textarea.value);
                return;
            }
        
            // === 1. УМНЫЙ TAB ===
            if (e.key === 'Tab') {
                e.preventDefault();
                
                // Если есть подсказка — дописываем слово
                if (ghostSuggestion) {
                    const completion = ghostSuggestion.fullWord.substring(ghostSuggestion.typed.length);
                    textarea.value = val.slice(0, start) + completion + val.slice(end);
                    textarea.selectionStart = textarea.selectionEnd = start + completion.length;
                    
                    update();
                    sessionStorage.setItem(storageKey, textarea.value);
                    return;
                }
    
                // Если нет — вставляем 2 пробела
                textarea.value = val.slice(0, start) + '  ' + val.slice(end);
                textarea.selectionStart = textarea.selectionEnd = start + 2;
                update();
                sessionStorage.setItem(storageKey, textarea.value);
                return;
            }
        
            // УМНЫЙ BACKSPACE (Удаление пар и отступов)
            if (e.key === 'Backspace' && start === end) {
                const charBefore = val[start - 1];
                const charAfter = val[start];
                const pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
                
                if (pairs[charBefore] === charAfter) {
                    e.preventDefault();
                    textarea.value = val.slice(0, start - 1) + val.slice(start + 1);
                    textarea.selectionStart = textarea.selectionEnd = start - 1;
                    update();
                    sessionStorage.setItem(storageKey, textarea.value);
                    return;
                }
            
                const textBefore = val.substring(0, start);
                const currentLine = textBefore.split('\n').pop();
                
                if (currentLine.trim() === '') {
                    e.preventDefault();
                    
                    let spacesToRemove = 0;
                    if (currentLine.length > 0) {
                        spacesToRemove = (currentLine.length % 2 === 0) ? 2 : 1;
                        if (currentLine.length < spacesToRemove) spacesToRemove = currentLine.length;
                    } else {
                        spacesToRemove = 1;
                    }
                    
                    textarea.value = val.slice(0, start - spacesToRemove) + val.slice(end);
                    textarea.selectionStart = textarea.selectionEnd = start - spacesToRemove;
                    
                    update();
                    sessionStorage.setItem(storageKey, textarea.value);
                    return;
                }
            }

            // === Ctrl + Shift + D — дублирование строки или выделенного текста ===
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
                e.preventDefault();
                e.stopPropagation();
                
                const start = textarea.selectionStart;
                const end = textarea.selectionEnd;
                const val = textarea.value;
                
                // Если есть выделение — дублируем выделенный текст сразу после него
                if (start !== end) {
                    const selected = val.slice(start, end);
                    textarea.value = val.slice(0, end) + selected + val.slice(end);
                    
                    // Курсор — в конец дубликата
                    textarea.selectionStart = textarea.selectionEnd = end + selected.length;
                } 
                // Иначе дублируем текущую строку с переносом
                else {
                    const lineStart = val.lastIndexOf('\n', start - 1) + 1;
                    let lineEnd = val.indexOf('\n', start);
                    if (lineEnd === -1) lineEnd = val.length;
                    
                    const currentLine = val.slice(lineStart, lineEnd);
                    const insertion = '\n' + currentLine;
                    
                    textarea.value = val.slice(0, lineEnd) + insertion + val.slice(lineEnd);
                    
                    // Курсор на той же колонке, но уже в дубликате
                    textarea.selectionStart = textarea.selectionEnd = start + insertion.length;
                }
                
                update();
                sessionStorage.setItem(storageKey, textarea.value);
                return;
            }
        
            // УМНЫЙ ENTER
            if (e.key === 'Enter') {
                e.preventDefault(); 
                const textBefore = val.substring(0, start);
                const currentLine = textBefore.split('\n').pop();
                const indentMatch = currentLine.match(/^(\s*)/);
                let indent = indentMatch ? indentMatch[0] : '';
                
                const charBefore = textBefore.slice(-1);
                if (charBefore === '{') indent += '  ';
        
                const charAfter = val.substring(end, end + 1);
                let insertStr = '\n' + indent;
                
                if (charAfter === '}') {
                    const parentIndent = indent.length >= 2 ? indent.slice(0, -2) : '';
                    insertStr = '\n' + indent + '\n' + parentIndent;
                    textarea.value = val.substring(0, start) + insertStr + val.substring(end);
                    textarea.selectionStart = textarea.selectionEnd = start + 1 + indent.length;
                } else {
                    textarea.value = val.substring(0, start) + insertStr + val.substring(end);
                    textarea.selectionStart = textarea.selectionEnd = start + insertStr.length;
                }
        
                update();
                sessionStorage.setItem(storageKey, textarea.value);
                return;
            }
        });
        
        // === 2. ОБРАБОТКА ВВОДА СИМВОЛОВ (Скобки, кавычки) ===
        textarea.addEventListener('beforeinput', e => {
            if (e.inputType !== 'insertText') return;
        
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const val = textarea.value;
            
            if (start !== end) return;
        
            const pairs = { 
                '"': '"', "'": "'", '(': ')', '[': ']', '{': '}'
            };
            
            const typedChar = e.data;
        
            if (pairs[typedChar]) {
                e.preventDefault();
                const closeChar = pairs[typedChar];
                textarea.value = val.slice(0, start) + typedChar + closeChar + val.slice(end);
                textarea.selectionStart = textarea.selectionEnd = start + 1;
                update();
                sessionStorage.setItem(storageKey, textarea.value);
                return;
            }
        
            if (Object.values(pairs).includes(typedChar)) {
                const charAfter = val[start];
                if (charAfter === typedChar) {
                    e.preventDefault();
                    textarea.selectionStart = textarea.selectionEnd = start + 1;
                    return;
                }
            }
        });
    
        coBtn.addEventListener('click', () => {
            const isOpen = content.classList.toggle('is-open');
            coBtn.classList.toggle('is-open');
            coBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            if (isOpen) update();
        });
    
        // --- Кнопки ---
        header.querySelector('.runbtn').addEventListener('click', () => {
            const sourceCode = textarea.value;
            const outputBlock = document.getElementById('pg-output');
            
            if (!outputBlock) return;
        
            const outputStr = window.runSkorpion(sourceCode);
            
            const escapedOutput = outputStr.replace(/\x1b/g, '\\x1b');
            sessionStorage.setItem('skorpion_last_output', escapedOutput);
            
            outputBlock.innerHTML = '';
            const codeBlock = outputBlock.closest('.code-block');
            if (codeBlock) codeBlock.dataset.raw = escapedOutput;
                        
            const inner = document.createElement('div');
            inner.className = 'code-content-inner';
            inner.innerHTML = highlightCode(outputStr, 'cmd');
            outputBlock.appendChild(inner);
            
            if (codeBlock) {
                const content = codeBlock.querySelector('.code-content');
                const coBtn = codeBlock.querySelector('.co');
                content.classList.add('is-open');
                if (coBtn) {
                    coBtn.classList.add('is-open');
                    coBtn.setAttribute('aria-expanded', 'true');
                }
            }
        });
        
        header.querySelector('.copy').addEventListener('click', function() {
            navigator.clipboard.writeText(textarea.value);
            const originalHTML = this.innerHTML;
            this.innerHTML = '&#xeab2; Copied';
            setTimeout(() => { this.innerHTML = originalHTML; }, 1500);
        });
    
        header.querySelector('.rawbtn').addEventListener('click', () => {
            const blob = new Blob([textarea.value], { type: 'text/plain' });
            window.open(URL.createObjectURL(blob), '_blank');
        });
    
        header.querySelector('.downbtn').addEventListener('click', () => {
            const blob = new Blob([textarea.value], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });
    
        const clearGroup = header.querySelector('.clear-group');
        const clearBtn = clearGroup.querySelector('.clearbtn');
        const confirmBtn = clearGroup.querySelector('.confirmbtn');
        const cancelBtn = clearGroup.querySelector('.cancelbtn');
    
        clearBtn.addEventListener('click', () => clearGroup.classList.add('is-confirming'));
        cancelBtn.addEventListener('click', () => clearGroup.classList.remove('is-confirming'));
        confirmBtn.addEventListener('click', () => {
            textarea.value = '';
            sessionStorage.removeItem(storageKey);
            update();
            clearGroup.classList.remove('is-confirming');
            textarea.focus();
        });
    
        // Инициализация
        content.classList.add('is-open');
        update(); 
    });

    // === Code Blocks ===
    document.querySelectorAll('.code-block').forEach(block => {
        const content = block.querySelector('.code-content');
        if (!content) return;
        const fileName = block.dataset.file || 'code.txt';
        const lang = block.dataset.lang || 'txt';
        
        // ВОССТАНАВЛИВАЕМ ВЫВОД, ЕСЛИ ЭТО БЛОК OUTPUT
        if (content.id === 'pg-output') {
            const savedOutput = sessionStorage.getItem('skorpion_last_output');
            if (savedOutput !== null) {
                content.innerText = savedOutput; // Меняем исходный текст на сохраненный
                block.dataset.raw = savedOutput; // Сразу пишем в dataset для Copy/Raw
            }
        }
    
        const rawText = content.innerText;
        const lineCount = rawText.split('\n').length;
        const isInitiallyOpen = lineCount <= 15;
        
        const header = createHeader(fileName, lang, false);
        block.insertBefore(header, content);
        
        const inner = document.createElement('div');
        inner.className = 'code-content-inner';
        inner.innerHTML = highlightCode(rawText, lang);
        content.innerHTML = '';
        content.appendChild(inner);
        
        if (isInitiallyOpen) {
            content.classList.add('is-open');
        } else {
            content.classList.remove('is-open');
            header.querySelector('.co').classList.remove('is-open');
            header.querySelector('.co').setAttribute('aria-expanded', 'false');
        }
        
        const coBtn = header.querySelector('.co');
        coBtn.addEventListener('click', () => {
            const isOpen = content.classList.toggle('is-open');
            coBtn.classList.toggle('is-open');
            coBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });
        
        header.querySelector('.copy').addEventListener('click', function() {
            // Если есть сохраненный сырой вывод, берем его. Иначе убираем отступы из rawText.
            let textToCopy = block.dataset.raw !== undefined ? block.dataset.raw : rawText;
            navigator.clipboard.writeText(textToCopy);
            
            /*// Убираем лишние пробелы в начале каждой строки (те самые отступы)
            if (block.dataset.raw === undefined) {
                textToCopy = textToCopy.split('\n').map(line => line.trimStart()).join('\n');
            }*/
            
            navigator.clipboard.writeText(textToCopy);
            const originalHTML = this.innerHTML;
            this.innerHTML = '&#xeab2; Copied';
            setTimeout(() => { this.innerHTML = originalHTML; }, 1500);
        });
        header.querySelector('.rawbtn').addEventListener('click', () => {
            // Если есть выполненный код, открываем его. Если нет — исходный текст блока.
            const rawToOpen = block.dataset.raw !== undefined ? block.dataset.raw : rawText;
            
            const blob = new Blob([rawToOpen], { type: 'text/plain' });
            window.open(URL.createObjectURL(blob), '_blank');
        });
        header.querySelector('.downbtn').addEventListener('click', () => {
            const blob = new Blob([rawText], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });
    });
});