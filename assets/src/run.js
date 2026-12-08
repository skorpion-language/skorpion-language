/**
 * Skorpion Runtime (JavaScript Port — v4)
 * Полный порт: лексер, парсер, семантика, рантайм,
 * + таблица кодов ошибок из codes.go
 */

// ============================================================================
// 0. ERROR CODE REGISTRY (порт codes.go)
// ============================================================================

const ERROR_CODES = {
    "0000": { Message: "Unknown error", Description: "An unknown error occurred." },

    // Lexer
    "0100": { Message: "Unknown character", Description: "The lexer encountered a character it doesn't recognize.", Tip: "Check for typos or invalid symbols in your code." },
    "0101": { Message: "Unknown character '|'", Description: "A single '|' is not valid in Skorpion. Did you mean '||'?", Tip: "Use '||' for logical OR.", Example: "if (a || b) { ... }" },
    "0102": { Message: "Unterminated string", Description: "A string literal was not closed with a closing quote.", Tip: "Add a closing '\"'." },
    "0103": { Message: "Unterminated tildes", Description: "A ~~~ block was not closed.", Tip: "Add closing ~~~." },
    "0104": { Message: "Unterminated multi-line comment", Description: "A /* comment was not closed with */.", Tip: "Add '*/'." },
    "0105": { Message: "Unknown escape sequence", Description: "An unrecognized escape sequence was used in a string.", Tip: "Known escapes: \\n, \\t, \\r, \\0, \\\\, \\\", \\'." },
    "0120": { Message: "Expected '[' after Unicode", Description: "`Unicode` must be followed by `[` and a hex string.", Tip: "Use: 'Unicode[\"1F600\"]'." },
    "0121": { Message: "Expected '\"' in Unicode[...]", Description: "After `Unicode[`, a quoted hex string is expected.", Tip: "Use: 'Unicode[\"1F600\"]'." },
    "0122": { Message: "Unterminated Unicode string", Description: "The Unicode codepoint hex string was not closed.", Tip: "Close the string." },
    "0123": { Message: "Expected ']' after Unicode", Description: "The Unicode literal was not closed with `]`.", Tip: "Add ']'." },
    "0124": { Message: "Invalid Unicode codepoint", Description: "The Unicode codepoint is not a valid hex number.", Tip: "Use hex digits." },
    "0125": { Message: "Unicode codepoint out of range", Description: "Codepoint exceeds U+10FFFF.", Tip: "Use codepoint <= 0x10FFFF." },
    "0126": { Message: "Unicode codepoint in surrogate range", Description: "U+D800..U+DFFF are reserved for UTF-16 surrogates.", Tip: "Choose outside D800-DFFF." },
    "0127": { Message: "Expected version number after '@'", Description: "'@' must be followed by a version like '1.0.0'.", Tip: "Use: 'use lib:author/name@1.0.0'." },

    // Parser
    "0500": { Message: "Unexpected token", Description: "The parser found a token that does not fit in the current context.", Tip: "Check syntax." },
    "0501": { Message: "Expected function name", Description: "After a return type, a function name is expected.", Tip: "Add a function name." },
    "0502": { Message: "Expected type", Description: "A type was expected.", Tip: "Use one of: int, string, float, double, bool, char, arr, dict, any." },
    "0504": { Message: "Expected variable name", Description: "After a type, a variable or field name is expected.", Tip: "Use: 'int x = 10'." },
    "0510": { Message: "Expected ~~~ after includeC", Description: "includeC must be followed by a ~~~ block.", Tip: "Use: includeC ~~~ ... ~~~." },
    "0513": { Message: "Expected type in arr[]", Description: "arr[] requires an element type inside the brackets.", Tip: "Use: 'arr[int]'." },
    "0515": { Message: "Expected ']'", Description: "A closing bracket was expected here.", Tip: "Add ']'." },
    "0517": { Message: "Expected '}'", Description: "A closing brace was expected here.", Tip: "Add '}'." },
    "0519": { Message: "try without catch", Description: "A 'try' block must have at least one 'catch'.", Tip: "Add 'catch (...)'." },
    "0520": { Message: "Expected method name after '.'", Description: "After '.', a method or field name is expected.", Tip: "Use: 'obj.method()'." },
    "0521": { Message: "Expected ':' in ternary", Description: "A ternary requires ':' between branches.", Tip: "Use: 'cond ? a : b'." },
    "0523": { Message: "Unexpected end of file", Description: "The parser reached EOF unexpectedly.", Tip: "Check for missing closing braces." },
    "0524": { Message: "Expected '..' in range", Description: "A range requires '..' between start and end.", Tip: "Use: '1..5'." },

    "0540": { Message: "Expected '('", Description: "An opening parenthesis was expected.", Tip: "Add '('." },
    "0541": { Message: "Expected ')'", Description: "A closing parenthesis was expected.", Tip: "Add ')'." },
    "0542": { Message: "Expected '{'", Description: "An opening brace was expected.", Tip: "Add '{'." },
    "0543": { Message: "Expected '}'", Description: "A closing brace was expected.", Tip: "Add '}'." },
    "0544": { Message: "Expected '['", Description: "An opening bracket was expected.", Tip: "Add '['." },
    "0545": { Message: "Expected ']'", Description: "A closing bracket was expected.", Tip: "Add ']'." },
    "0546": { Message: "Expected ':'", Description: "A colon was expected here.", Tip: "Add ':'." },
    "0547": { Message: "Expected ';'", Description: "A semicolon was expected here.", Tip: "Add ';'." },
    "0548": { Message: "Expected ','", Description: "A comma was expected here.", Tip: "Add ','." },
    "0549": { Message: "Expected '='", Description: "An equals sign was expected here.", Tip: "Add '='." },
    "0550": { Message: "Expected '..'", Description: "A range operator '..' was expected.", Tip: "Add '..'." },
    "0551": { Message: "Expected identifier", Description: "An identifier was expected here.", Tip: "Add a valid identifier." },
    "0552": { Message: "Expected expression", Description: "An expression was expected here.", Tip: "Add an expression." },
    "0553": { Message: "Expected module path after 'use'", Description: "'use' must be followed by a module path.", Tip: "Use: 'use std/io'." },
    "0554": { Message: "Malformed library path", Description: "The library path after 'lib:' is invalid.", Tip: "Use: 'use lib:author/name@1.0.0'." },
    "0557": { Message: "Expected '=' or ';' after variable name", Description: "After a variable name, '=' or ';' is expected.", Tip: "Add '=' or ';'." },
    "0558": { Message: "Expected expression after '='", Description: "An initializer expression was expected after '='.", Tip: "Add an expression." },
    "0559": { Message: "Expected ';' after variable declaration", Description: "A variable declaration must end with ';'.", Tip: "Add ';'." },
    "0560": { Message: "Array element type cannot be 'void'", Description: "An array of 'void' makes no sense.", Tip: "Use a concrete element type." },
    "0561": { Message: "Unknown element type in arr[]", Description: "The type inside arr[] is not recognized.", Tip: "Use a valid element type." },
    "0562": { Message: "Private constants only at module level", Description: "'const Type *name' is only valid at top level.", Tip: "Move it to top level or remove '*'." },
    "0563": { Message: "Expected condition after 'if'", Description: "'if' must be followed by a condition.", Tip: "Add a condition." },
    "0564": { Message: "Expected condition after 'while'", Description: "'while' must be followed by a condition.", Tip: "Add a condition." },
    "0565": { Message: "Expected condition after 'elsif'", Description: "'elsif' must be followed by a condition.", Tip: "Add a condition." },
    "0566": { Message: "Expected '(' after 'for'", Description: "'for' must be followed by '('.", Tip: "Use: 'for (int i in arr)'." },
    "0567": { Message: "Expected ')' after for clauses", Description: "The for-loop header was not closed.", Tip: "Add ')'." },
    "0568": { Message: "Expected two ';' in for", Description: "A for-loop requires two semicolons.", Tip: "Use: 'for (init; cond; post)'." },
    "0569": { Message: "Expected '(' after 'case'", Description: "'case' must be followed by '('.", Tip: "Use: 'case (value)'." },
    "0570": { Message: "Expected ')' after case value", Description: "The case value expression was not closed.", Tip: "Add ')'." },
    "0571": { Message: "Expected '{' after case", Description: "The case body was not opened.", Tip: "Add '{'." },
    "0573": { Message: "Default branch must be last", Description: "The '_' branch must be last.", Tip: "Move '_' to the end." },
    "0574": { Message: "Expected '{' after 'try'", Description: "The try block body was not opened.", Tip: "Add '{'." },
    "0575": { Message: "Expected '{' after 'catch'", Description: "The catch block body was not opened.", Tip: "Add '{'." },
    "0576": { Message: "Expected error type in catch", Description: "After 'catch', an error type name is expected.", Tip: "Use: 'catch (MyError as e)'." },
    "0577": { Message: "Expected variable name after 'as'", Description: "After 'as' in a catch clause, a variable name is expected.", Tip: "Use: 'catch (MyError as e)'." },
    "0578": { Message: "Expected ')' after catch clause", Description: "The catch clause was not closed.", Tip: "Add ')'." },
    "0579": { Message: "throw requires an expression", Description: "'throw' must be followed by an error instance.", Tip: "Use: 'throw MyError{msg: \"...\"}'." },
    "0580": { Message: "Expected error type name after 'new'", Description: "After 'new', an error type name is expected.", Tip: "Use: 'new MyError{...} inherit Error'." },
    "0581": { Message: "Error type name must start with uppercase", Description: "Error type names must be capitalized.", Tip: "Rename to start with uppercase." },
    "0582": { Message: "Expected '{' after error type name", Description: "After the error type name, '{' with fields is expected.", Tip: "Add '{'." },
    "0583": { Message: "Expected field name", Description: "Inside the error type field list, a field name is expected.", Tip: "Use: '{ msg: string }'." },
    "0584": { Message: "Expected ':' after field name", Description: "After a field name, ':' and a type are expected.", Tip: "Use: '{ msg: string }'." },
    "0585": { Message: "Expected field type", Description: "After ':', a valid type is expected.", Tip: "Use a valid type." },
    "0587": { Message: "Expected '}' after error fields", Description: "The error type field list was not closed.", Tip: "Add '}'." },
    "0588": { Message: "Expected 'inherit' after error fields", Description: "After the field list, 'inherit' is expected.", Tip: "Use: 'inherit Error'." },
    "0589": { Message: "Expected parent error type after 'inherit'", Description: "After 'inherit', a parent type name is expected.", Tip: "Use: 'inherit Error'." },
    "0590": { Message: "Expected '{' after 'Error'", Description: "'Error' must be followed by '{...}'.", Tip: "Use: 'Error{msg: \"...\"}'." },
    "0591": { Message: "Expected field name in error instance", Description: "Inside an error instance, a field name is expected.", Tip: "Use: 'MyError{msg: \"...\"}'." },
    "0592": { Message: "Expected ':' after field name in instance", Description: "After a field name, ':' and a value are expected.", Tip: "Use: 'MyError{msg: \"...\"}'." },
    "0593": { Message: "Expected '}' after error instance fields", Description: "The error instance field list was not closed.", Tip: "Add '}'." },
    "0594": { Message: "Duplicate field in error instance", Description: "The same field name appears more than once.", Tip: "Remove the duplicate." },
    "0595": { Message: "Error type declaration only at module level", Description: "Error types can only be declared at top level.", Tip: "Move outside any function." },
    "0596": { Message: "'new' only at module level", Description: "'new' is used for error type declarations at module level only.", Tip: "Use 'Name{...}' for instances." },
    "0597": { Message: "Unexpected keyword in statement position", Description: "A keyword appeared where a statement was expected.", Tip: "Check statement syntax." },
    "0598": { Message: "Expected statement", Description: "A statement was expected but none was found.", Tip: "Add a statement." },
    "0599": { Message: "Expected ')' after expression", Description: "A parenthesized expression was not closed.", Tip: "Add ')'." },
    "0600": { Message: "Expected ']' after array literal", Description: "An array literal was not closed.", Tip: "Add ']'." },
    "0601": { Message: "Expected ',' or ']' in array literal", Description: "Array literal elements must be separated by ','.", Tip: "Add ','." },
    "0602": { Message: "Expected ')' after arguments", Description: "The call argument list was not closed.", Tip: "Add ')'." },
    "0603": { Message: "Expected argument expression", Description: "A call argument was expected but none was found.", Tip: "Add an expression." },
    "0608": { Message: "Expected '<' after 'T'", Description: "The union type T must be followed by '<'.", Tip: "Use: 'T<int, float>'." },
    "0609": { Message: "Expected '>' after T<...>", Description: "The union type list was not closed.", Tip: "Add '>'." },
    "0610": { Message: "Empty T<...>", Description: "T<...> requires at least one type.", Tip: "Use: 'T<int>'." },
    "0611": { Message: "Nested T<...>", Description: "T<...> cannot contain another T<...>.", Tip: "Use single-level T<A, B>." },
    "0615": { Message: "Cannot use 'any' in union", Description: "'any' is not allowed inside T<...>.", Tip: "Use concrete types." },
    "0620": { Message: "Expected 'f' after precision", Description: "The '^' operator requires 'f' after precision.", Tip: "Use: '3.14^2f'." },
    "0621": { Message: "Invalid precision", Description: "Precision must be non-negative.", Tip: "Use '^0f'..'^20f'." },
    "0622": { Message: "Precision too large", Description: "Precision must be <= 20.", Tip: "Use a smaller precision." },
    "0625": { Message: "Invalid format specifier", Description: "After '^', either 'Nf' or 'X...' is expected.", Tip: "Use: '^2f' or '^X9'." },
    "0627": { Message: "do-while syntax error", Description: "'do' must be followed by '{ ... }' and 'while (cond)'.", Tip: "Use: do { ... } while (cond)." },
    "0630": { Message: "Expected 'in' in for-in", Description: "A for-in loop must use 'for (T x in iterable)'.", Tip: "Use: 'for (int x in arr)'." },
    "0640": { Message: "Expected '{' after 'IknowIdo'", Description: "IknowIdo must be followed by a block.", Tip: "Use: 'IknowIdo { ... }'." },
    "0650": { Message: "Expected key in dict literal", Description: "Inside a dict literal, keys must be identifiers.", Tip: "Use: '{name: \"Bob\"}'." },
    "0651": { Message: "Expected ':' after key", Description: "After a dict key, ':' and a value are expected.", Tip: "Use: '{name: \"Bob\"}'." },
    "0652": { Message: "Expected '}' in dict literal", Description: "The dict literal was not closed.", Tip: "Add '}'." },

    // Async / notready
    "0654": { Message: "Cannot assign 'notready' to a variable", Description: "'notready' is an internal state, not a value.", Tip: "Assign the result of an async call: 'int x = asyncFunc()'." },
    "0655": { Message: "Cannot return 'notready' from a function", Description: "'notready' is an internal state.", Tip: "Return a real value." },
    "0656": { Message: "Cannot pass 'notready' as an argument", Description: "'notready' is not a value.", Tip: "Use 'await' first." },
    "0657": { Message: "Cannot use 'notready' in arithmetic", Description: "'notready' can only be compared with == and !=.", Tip: "Wait until ready." },
    "0658": { Message: "Cannot use 'notready' in conversion", Description: "Conversions are forbidden on notready.", Tip: "Wait until ready." },
    "0659": { Message: "Cannot use 'notready' in '^' format", Description: "Format operators are forbidden on notready.", Tip: "Wait until ready." },
    "0660": { Message: "'notready' cannot be used in array literal", Description: "Array elements cannot be notready.", Tip: "Use 'await' first." },
    "0661": { Message: "'notready' cannot be used in dict literal", Description: "Dict values cannot be notready.", Tip: "Use 'await' first." },
    "0662": { Message: "'notready' is not a type", Description: "'notready' is a literal, not a type.", Tip: "Use a concrete type." },
    "0663": { Message: "Cannot await on this expression", Description: "'await' works on variables and async calls.", Tip: "Assign the call first." },
    "0665": { Message: "'async char' is not allowed", Description: "'char' has no null/notready state.", Tip: "Use 'int' or 'string'." },
    "0666": { Message: "async function has no 'return'", Description: "An async function should contain at least one 'return'.", Tip: "Add a 'return'." },
    "0700": { Message: "Expected function name after 'defer'", Description: "After 'defer', a function name is expected.", Tip: "Use: 'defer myFunc(args)'." },
    "0701": { Message: "Expected '(' after 'defer'", Description: "After the function name in 'defer', '(' is expected.", Tip: "Use: 'defer myFunc()'." },

    // Semantic
    "1500": { Message: "Name already declared", Description: "A function or error type with this name already exists.", Tip: "Rename it." },
    "1501": { Message: "No main() function found", Description: "Every Skorpion program needs a main().", Tip: "Add 'void main(arr args) { ... }'." },
    "1502": { Message: "main() must return void", Description: "main() must return 'void'.", Tip: "Change to 'void main(arr args)'." },
    "1503": { Message: "main() must take exactly one parameter", Description: "main() must take one parameter of type 'arr'.", Tip: "Use: 'void main(arr args)'." },
    "1504": { Message: "main() parameter must be of type 'arr'", Description: "The parameter of main() must be 'arr'.", Tip: "Use: 'void main(arr args)'." },
    "1505": { Message: "Variable already declared", Description: "A variable with this name already exists in this scope.", Tip: "Rename it." },
    "1506": { Message: "Unknown type", Description: "The specified type is not recognized.", Tip: "Valid types: int, string, float, double, bool, char, arr, dict, any, void." },
    "1507": { Message: "Type mismatch in variable declaration", Description: "The type of the value doesn't match the declared type.", Tip: "Check the declared type and the initializer." },
    "1508": { Message: "Undefined variable", Description: "The variable has not been declared.", Tip: "Declare it before using." },
    "1509": { Message: "Cannot modify constant", Description: "Constants cannot be reassigned, and their fields cannot be modified.", Tip: "Remove the assignment or declare a non-const variable." },
    "1510": { Message: "Type mismatch in assignment", Description: "The type doesn't match.", Tip: "Check the types." },
    "1511": { Message: "Arithmetic requires numeric types", Description: "Arithmetic can only be done on numbers.", Tip: "Convert with to_int(), to_float(), to_double()." },
    "1512": { Message: "Comparison requires numeric types", Description: "Comparison can only be done on numbers.", Tip: "Convert with to_int() first." },
    "1513": { Message: "Invalid number", Description: "The number literal is not valid.", Tip: "Check format." },
    "1514": { Message: "Undefined identifier", Description: "The identifier has not been declared.", Tip: "Declare it." },
    "1515": { Message: "Cannot return value from void function", Description: "A void function cannot return a value.", Tip: "Remove the return value." },
    "1516": { Message: "Return type mismatch", Description: "The returned value type doesn't match the return type.", Tip: "Check the return type." },
    "1517": { Message: "Expected return value", Description: "A non-void function must return a value.", Tip: "Add a return value." },
    "1518": { Message: "Undefined function", Description: "The called function has not been declared.", Tip: "Check the name and imports." },
    "1519": { Message: "Argument count mismatch", Description: "The function was called with the wrong number of arguments.", Tip: "Check the signature." },
    "1520": { Message: "Argument type mismatch", Description: "An argument's type doesn't match the parameter type.", Tip: "Check the types." },
    "1521": { Message: "If condition must be boolean", Description: "The condition in an 'if' must be bool.", Tip: "Use a comparison." },
    "1522": { Message: "While condition must be boolean", Description: "The condition in a 'while' must be bool.", Tip: "Use a comparison." },
    "1523": { Message: "For condition must be boolean", Description: "The condition in a 'for' must be bool.", Tip: "Use a comparison." },
    "1524": { Message: "Elsif condition must be boolean", Description: "The condition in an 'elsif' must be bool.", Tip: "Use a comparison." },
    "1525": { Message: "Pattern type mismatch", Description: "A case pattern's type doesn't match the case value.", Tip: "Use matching types." },
    "1526": { Message: "Operator '!' requires bool", Description: "Logical NOT requires bool.", Tip: "Use 'x == false'." },
    "1527": { Message: "Unary '-' requires numeric", Description: "Unary minus requires a number.", Tip: "Convert first." },
    "1528": { Message: "Operator '&&'/'||' requires bool (left)", Description: "Logical operators require bool.", Tip: "Use comparisons." },
    "1529": { Message: "Operator '&&'/'||' requires bool (right)", Description: "Logical operators require bool.", Tip: "Use comparisons." },
    "1530": { Message: "Ternary condition must be bool", Description: "The condition in a ternary must be bool.", Tip: "Use 'cond ? a : b'." },
    "1531": { Message: "Ternary branches type mismatch", Description: "The two branches must have the same type.", Tip: "Make both branches return the same type." },
    "1532": { Message: "Type mismatch in error field", Description: "The value type doesn't match the error field's type.", Tip: "Check the field signature." },
    "1534": { Message: "Array element type mismatch", Description: "An element's type doesn't match the array's element type.", Tip: "Check the declaration." },
    "1535": { Message: "Function must return a value", Description: "A non-void function must end with a return.", Tip: "Add 'return value;'." },
    "1536": { Message: "Duplicate parameter", Description: "The same parameter name appears more than once.", Tip: "Rename one." },
    "1537": { Message: "Default parameter before required parameter", Description: "A parameter with a default cannot come before one without.", Tip: "Move defaults to the end." },
    "1538": { Message: "Argument '_' used for parameter without default", Description: "'_' asks the compiler to use the default; the parameter must have one.", Tip: "Remove '_' or add a default." },
    "1539": { Message: "Not a function", Description: "The identifier is not a function.", Tip: "Check the name." },
    "1540": { Message: "Duplicate case pattern", Description: "The same pattern appears more than once.", Tip: "Remove the duplicate." },
    "1541": { Message: "Division by zero", Description: "A literal zero was used as the divisor.", Tip: "Check the divisor." },
    "1542": { Message: "Null in heterogeneous array", Description: "Cannot use null in a heterogeneous array.", Tip: "Use a typed array." },
    "1543": { Message: "Array of void", Description: "Cannot declare an array with element type 'void'.", Tip: "Use a concrete element type." },
    "1544": { Message: "Cannot infer array element type", Description: "The element type could not be inferred.", Tip: "Specify the element type." },
    "1545": { Message: "Array element type mismatch (nested)", Description: "A nested array element's type doesn't match.", Tip: "Check the nested array's declared type." },
    "1546": { Message: "Cannot access/assign field of non-error type", Description: "Field access requires the object to be an error type or a dict.", Tip: "Check the object's type." },
    "1547": { Message: "Field not found in error type", Description: "The error type has no field with this name.", Tip: "Check the field name." },
    "1548": { Message: "Cannot throw non-error type", Description: "Only error instances can be thrown.", Tip: "Use 'throw MyError{...}'." },
    "1549": { Message: "Unknown parent error type", Description: "The parent type does not exist.", Tip: "Check the parent name." },
    "1550": { Message: "Field type mismatch with parent", Description: "A field's type doesn't match the parent's.", Tip: "Use the same type or rename." },
    "1551": { Message: "Missing required field in error instance", Description: "An error instance is missing a field with no default.", Tip: "Add the missing field." },
    "1552": { Message: "Cannot pass null to 'any' parameter", Description: "null cannot be passed to 'any'.", Tip: "Use a concrete type." },
    "1553": { Message: "Cannot use null in arithmetic", Description: "null cannot be used in arithmetic.", Tip: "Check operands." },
    "1554": { Message: "Cannot use null in comparison", Description: "null cannot be used in comparison.", Tip: "Check operands." },
    "1555": { Message: "Cannot apply '!' to null", Description: "Logical NOT cannot be applied to null.", Tip: "Check the operand." },
    "1556": { Message: "Function already used as error type name", Description: "A function and an error type cannot share a name.", Tip: "Rename one." },
    "1557": { Message: "Cannot assign null to 'any'", Description: "null cannot be assigned to 'any'.", Tip: "Use a concrete type." },
    "1558": { Message: "Cannot declare variable of type 'void'", Description: "A variable cannot have type 'void'.", Tip: "Use a concrete type." },
    "1559": { Message: "Cannot assign null to 'void'", Description: "null cannot be assigned to 'void'.", Tip: "Use a concrete type." },
    "1560": { Message: "Unknown error type", Description: "The error type is not declared.", Tip: "Declare the error type." },
    "1561": { Message: "break outside of a loop", Description: "'break' can only be used inside a loop.", Tip: "Move it inside." },
    "1562": { Message: "continue outside of a loop", Description: "'continue' can only be used inside a loop.", Tip: "Move it inside." },
    "1563": { Message: "do-while condition must be boolean", Description: "The condition in do-while must be bool.", Tip: "Use a comparison." },
    "1564": { Message: "'++'/'--' requires an int", Description: "The operators apply only to int variables.", Tip: "Use int or to_int()." },
    "1565": { Message: "Operator not supported for this type", Description: "The compound assignment is not supported for this type.", Tip: "Check types." },
    "1570": { Message: "Array index must be int", Description: "Array indexes must be int.", Tip: "Use an int expression." },
    "1571": { Message: "Operation not supported for 'char'", Description: "'char' only supports concatenation (+).", Tip: "Convert to int first." },
    "1572": { Message: "Cannot index non-array variable", Description: "Indexing requires an array or dict.", Tip: "Check the variable's type." },
    "1573": { Message: "Global constant requires initializer", Description: "A top-level 'const' must have an initializer.", Tip: "Add '= <literal>'." },
    "1574": { Message: "Global constant initializer must be a literal", Description: "Global 'const' initializers must be literals.", Tip: "Use a literal." },
    "1575": { Message: "Array element type not supported in global constant", Description: "The element type of a global array constant is not supported.", Tip: "Use int, string, etc." },
    "1576": { Message: "Variadic parameter must be last", Description: "A '...name' parameter must be last.", Tip: "Move it to the end." },
    "1577": { Message: "Only one variadic parameter allowed", Description: "At most one '...name'.", Tip: "Remove one." },

    // Warnings
    "2000": { Message: "Unused variable", Description: "The variable is declared but never used.", Tip: "Remove or use it." },
    "2001": { Message: "Unused parameter", Description: "The parameter is declared but never used.", Tip: "Remove or use it." },
    "2002": { Message: "Untyped array", Description: "The array has no element type.", Tip: "Use 'arr[int]'." },
    "2003": { Message: "Empty function body", Description: "The function has an empty body.", Tip: "Add a comment or remove." },
    "2005": { Message: "'async' is useless", Description: "The async function has no dynamic operations.", Tip: "Remove 'async'." },
    "2006": { Message: "Function is deprecated", Description: "The called function is marked deprecated.", Tip: "Check for a replacement." },

    "2500": { Message: "Internal: cannot determine expression type", Description: "Compiler bug.", Tip: "Report with output." },
    "3000": { Message: "Compilation failed", Description: "The C compiler returned an error.", Tip: "Check the C compiler output." },

    // Sandbox warnings
    "9000": { Message: "includeC is forbidden", Description: "An 'includeC' is considered an inaccessible construct within a sandbox.", Tip: "Download full version." },
    "9001": { Message: "library imports are forbidden", Description: "Importing is available only for a limited set of standard libraries within the sandbox.", Tip: "Download full version." },
};

// ============================================================================
// 1. ERROR REPORTER (с диагностикой по code)
// ============================================================================

class ErrorReporter {
    constructor(sourceCode, fileName = "main.sk") {
        this.sourceLines = sourceCode.split('\n');
        this.fileName = fileName;
        this.errors = [];
        this.warnings = [];
    }
    _lookup(code) { return ERROR_CODES[code] || ERROR_CODES["0000"]; }

    addError(code, messageOverride, line, col) {
        const meta = this._lookup(code);
        this.errors.push({
            code,
            message: messageOverride || meta.Message,
            description: meta.Description,
            tip: meta.Tip,
            example: meta.Example,
            line, col
        });
    }
    addWarning(code, messageOverride, line, col) {
        const meta = this._lookup(code);
        this.warnings.push({
            code,
            message: messageOverride || meta.Message,
            description: meta.Description,
            tip: meta.Tip,
            example: meta.Example,
            line, col
        });
    }
    hasErrors() { return this.errors.length > 0; }

    _printDiag(diag, isWarn) {
        let label = isWarn ? `Warn+${diag.code}` : `Err+${diag.code}`;
        if (diag.code.startsWith('9')) {
            label = `SandboxError`;
        }
        const color = isWarn ? '\x1b[33m' : '\x1b[31m';
        const reset = '\x1b[0m', dim = '\x1b[2m', bold = '\x1b[1m', cyan = '\x1b[36m';

        let out = `${dim}[${new Date().toISOString().replace('T', ' > ').substring(0, 21)}]${reset} `;
        out += `${color}${label}${reset}:${color} ${bold}${diag.message}${reset}\n`;

        const ctxStart = Math.max(0, diag.line - 3);
        const ctxEnd = Math.min(this.sourceLines.length, diag.line + 2);
        const width = String(ctxEnd).length;

        // ВЫРАВНИВАНИЕ ПО ШИРИНЕ (width)
        const indent = ' '.repeat(width + 2);
        const tab = ' '.repeat(width + 1);

        out += `${dim}${tab}>>> ${reset}${cyan}${this.fileName}${reset} ${dim}| L: ${diag.line}, C: ${diag.col}${reset}\n`;
        out += `${indent}${dim}|${reset}\n`;

        for (let i = ctxStart; i < ctxEnd; i++) {
            const lineNum = i + 1;
            const line = this.sourceLines[i] || "";
            const numStr = String(lineNum).padStart(width, ' ');

            if (lineNum === diag.line) {
                out += ` ${bold}${numStr}${reset} ${dim}|${reset} ${line}\n`;
                const pointerIndent = width + 4 + Math.max(0, diag.col - 1);
                out += `${' '.repeat(pointerIndent)}${color}~~~${reset}\n`;
            } else {
                out += ` ${dim}${numStr}${reset} ${dim}|${reset} ${dim}${line}${reset}\n`;
            }
        }
        out += `${indent}${dim}|${reset}\n`;

        if (diag.tip) {
            // ТУТ ТОЖЕ ДИНАМИЧЕСКИЙ ОТСТУП
            out += `${dim}${tab}>>> TIP${reset}\n`;
            for (let tl of String(diag.tip).split('\n')) {
                out += `${dim}${indent}|${reset} ${tl}\n`;
            }
        }

        return out;
    }
    getReport() {
        const reset = '\x1b[0m', cyan = '\x1b[36m';
        let out = "";
        for (let w of this.warnings) out += this._printDiag(w, true) + "\n";
        if (this.errors.length > 0) {
            for (let e of this.errors) out += this._printDiag(e, false) + "\n";
            out += `\x1b[31mFailed\x1b[0m in ${cyan}${this.fileName}${reset} with \x1b[31merrors\x1b[0m (count ${this.errors.length}).\n`;
        } else if (this.warnings.length > 0) {
            out += `\x1b[33mSucceeded\x1b[0m in ${cyan}${this.fileName}${reset} with \x1b[33mwarnings\x1b[0m (count ${this.warnings.length}).\n`;
        }
        return out;
    }
}

// ============================================================================
// 2. LEXER
// ============================================================================
// (остаётся как в v3, но коды ошибок теперь ссылаются на таблицу — 
//  ниже приведены только места с кодом, всё остальное идентично.)

const TT = {
    EOF: 'EOF', IDENT: 'IDENT', NUMBER: 'NUMBER', STRING: 'STRING',
    CHARLIT: 'CHARLIT', KEYWORD: 'KEYWORD',
    PLUS: '+', MINUS: '-', STAR: '*', SLASH: '/', POW: '**', CARET: '^',
    EQUALS: '=', LT: '<', GT: '>',
    NOT: '!', AND: '&&', OR: '||', AMPERSAND: '&', HASH: '#',
    DOLLAR: '$', DOT: '.', DOTDOT: '..',
    QUESTION: '?', COLON: ':', PERCENT: '%', TILDE: '~~~',
    LPAREN: '(', RPAREN: ')', LBRACE: '{', RBRACE: '}',
    LBRACKET: '[', RBRACKET: ']',
    SEMICOLON: ';', COMMA: ',',
    NEQ: '!=', EQEQ: '==', PLUSEQ: '+=', MINUSEQ: '-=',
    STAREQ: '*=', SLASHEQ: '/=', PERCENTEQ: '%=', POWEQ: '**=',
    LTE: '<=', GTE: '>=', PLUSPLUS: '++', MINUSMINUS: '--',
    ELLIPSIS: '...', SHL: '<<', SHR: '>>', VERSION: 'VERSION',
    UNICODE_LIT: 'UNICODE', INCLUDE_C: 'includeC',
    BIT_AND: 'AND', BIT_OR: 'OR', BIT_XOR: 'XOR',
    BIT_NOT: 'NOT', BIT_NAND: 'NAND'
};

const KEYWORDS = [
    "use", "const", "func", "if", "elsif", "else", "case", "for", "in",
    "break", "continue", "do", "while", "type", "return", "null", "void",
    "int", "char", "string", "async", "await", "notready", "arr", "dict",
    "float", "double", "bool", "any", "true", "false", "defer", "T",
    "new", "inherit", "Error", "throw", "try", "catch", "as", "IknowIdo"
];
const BIT_KEYWORDS = {
    "AND": TT.BIT_AND, "OR": TT.BIT_OR, "XOR": TT.BIT_XOR,
    "NOT": TT.BIT_NOT, "NAND": TT.BIT_NAND
};

class Lexer {
    constructor(input, reporter) {
        this.input = input; this.pos = 0; this.line = 1; this.col = 1;
        this.reporter = reporter; this.lastComment = "";
    }

    nextToken() {
        this.skipWhitespace();
        if (this.pos >= this.input.length)
            return { type: TT.EOF, literal: "", line: this.line, col: this.col };

        let ch = this.input[this.pos];

        if (ch === '/' && this.peek() === '/') {
            let start = this.pos;
            while (this.pos < this.input.length && this.input[this.pos] !== '\n') this.pos++;
            this.lastComment = this.input.slice(start, this.pos).trim();
            return this.nextToken();
        }
        if (ch === '/' && this.peek() === '*') {
            this.pos += 2; this.col += 2;
            while (this.pos < this.input.length - 1 &&
                   !(this.input[this.pos] === '*' && this.peek() === '/')) {
                if (this.input[this.pos] === '\n') { this.line++; this.col = 1; }
                else { this.col++; }
                this.pos++;
            }
            if (this.pos >= this.input.length - 1) {
                this.reporter.addError("0104", null, this.line, this.col);
                return { type: TT.EOF, literal: "", line: this.line, col: this.col };
            }
            this.pos += 2; this.col += 2;
            return this.nextToken();
        }
        if (ch === '~') return this.readTildes();

        if (/[0-9]/.test(ch) || (ch === '-' && /[0-9]/.test(this.peek()))) return this.readNumber();

        if (ch === '"') {
            if (this.input.startsWith('"""', this.pos)) return this.readMultilineString();
            return this.readString();
        }
        if (ch === "'") return this.readCharLit();

        if (ch === 'U' && this.input.startsWith("Unicode[", this.pos)) return this.readUnicodeLit();

        if (/[a-zA-Z_]/.test(ch)) return this.readIdent();

        switch (ch) {
            case '(': return this.makeToken(TT.LPAREN, "(");
            case ')': return this.makeToken(TT.RPAREN, ")");
            case '{': return this.makeToken(TT.LBRACE, "{");
            case '}': return this.makeToken(TT.RBRACE, "}");
            case '[': return this.makeToken(TT.LBRACKET, "[");
            case ']': return this.makeToken(TT.RBRACKET, "]");
            case ';': return this.makeToken(TT.SEMICOLON, ";");
            case ',': return this.makeToken(TT.COMMA, ",");
            case '^': return this.makeToken(TT.CARET, "^");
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
                this.reporter.addError("0101", null, this.line, this.col);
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
                this.reporter.addError("0100", null, this.line, this.col);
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
        let start = this.pos, startCol = this.col;
        while (this.pos < this.input.length && /[a-zA-Z0-9_]/.test(this.input[this.pos])) {
            this.pos++; this.col++;
        }
        let lit = this.input.slice(start, this.pos);
        if (lit === 'includeC') {
            return { type: TT.INCLUDE_C, literal: lit, line: this.line, col: startCol };
        }
        if (BIT_KEYWORDS[lit]) {
            return { type: BIT_KEYWORDS[lit], literal: lit, line: this.line, col: startCol };
        }
        if (KEYWORDS.includes(lit)) {
            return { type: TT.KEYWORD, literal: lit, line: this.line, col: startCol };
        }
        return { type: TT.IDENT, literal: lit, line: this.line, col: startCol };
    }

    readNumber() {
        let start = this.pos, startCol = this.col;
        if (this.input[this.pos] === '-') { this.pos++; this.col++; }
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
                    case '0': str += '\0'; break;
                    case '\\': str += '\\'; break;
                    case '"': str += '"'; break;
                    case "'": str += "'"; break;
                    case 'a': str += '\x07'; break;
                    case 'b': str += '\x08'; break;
                    case 'f': str += '\x0C'; break;
                    case 'v': str += '\x0B'; break;
                    default:
                        this.reporter.addWarning("0105", `Unknown escape '\\${esc}'`, this.line, this.col);
                        str += '\\' + esc;
                }
                this.pos++; this.col++;
            } else {
                if (this.input[this.pos] === '\n') { this.line++; this.col = 1; str += '\n'; this.pos++; }
                else { str += this.input[this.pos]; this.pos++; this.col++; }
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
            if (this.input[this.pos] === '\\' && this.input.startsWith('"""', this.pos + 1)) {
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
        let ch = '';
        if (this.pos < this.input.length && this.input[this.pos] === '\\' && this.pos + 1 < this.input.length) {
            this.pos++; this.col++;
            let esc = this.input[this.pos];
            switch (esc) {
                case 'n': ch = '\n'; break;
                case 't': ch = '\t'; break;
                case 'r': ch = '\r'; break;
                case '0': ch = '\0'; break;
                case '\\': ch = '\\'; break;
                case "'": ch = "'"; break;
                case '"': ch = '"'; break;
                case 'a': ch = '\x07'; break;
                case 'b': ch = '\x08'; break;
                case 'f': ch = '\x0C'; break;
                case 'v': ch = '\x0B'; break;
                default:
                    this.reporter.addWarning("0111", `Unknown escape '\\${esc}'`, this.line, this.col);
                    ch = esc;
            }
            this.pos++; this.col++;
        } else if (this.pos < this.input.length) {
            ch = this.input[this.pos];
            this.pos++; this.col++;
        }
        if (this.pos < this.input.length && this.input[this.pos] === "'") { this.pos++; this.col++; }
        else { this.reporter.addError("0112", "Expected closing '", this.line, this.col); }
        return { type: TT.CHARLIT, literal: ch, line: this.line, col: startCol };
    }

    readUnicodeLit() {
        let startCol = this.col;
        this.pos += 8; this.col += 8;
        if (this.pos >= this.input.length) {
            this.reporter.addError("0121", null, this.line, this.col);
            return { type: TT.UNICODE_LIT, literal: "", line: this.line, col: startCol };
        }
        let quote = this.input[this.pos];
        if (quote !== '"' && quote !== "'") {
            this.reporter.addError("0121", null, this.line, this.col);
            return { type: TT.UNICODE_LIT, literal: "", line: this.line, col: startCol };
        }
        this.pos++; this.col++;
        let hexStart = this.pos;
        while (this.pos < this.input.length && this.input[this.pos] !== quote) { this.pos++; this.col++; }
        let hex = this.input.slice(hexStart, this.pos);
        if (this.pos < this.input.length) { this.pos++; this.col++; }
        if (this.pos < this.input.length && this.input[this.pos] === ']') { this.pos++; this.col++; }
        else this.reporter.addError("0123", null, this.line, this.col);
        return { type: TT.UNICODE_LIT, literal: hex, line: this.line, col: startCol };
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
        this.reporter.addError("0103", null, this.line, this.col);
        return { type: TT.TILDE, literal: "", line: this.line, col: startCol };
    }

    readVersion() {
        let startCol = this.col, start = this.pos;
        this.pos++; this.col++;
        while (this.pos < this.input.length && /[0-9.]/.test(this.input[this.pos])) { this.pos++; this.col++; }
        return { type: TT.VERSION, literal: this.input.slice(start, this.pos), line: this.line, col: startCol };
    }

    skipWhitespace() {
        let newlines = 0;
        while (this.pos < this.input.length) {
            let ch = this.input[this.pos];
            if (ch === ' ' || ch === '\t' || ch === '\r') { this.pos++; this.col++; }
            else if (ch === '\n') { this.pos++; this.line++; this.col = 1; newlines++; }
            else break;
        }
        if (newlines >= 2) this.lastComment = "";
    }
    peek() { return this.pos + 1 < this.input.length ? this.input[this.pos + 1] : ''; }
}

// ============================================================================
// 3. PARSER (коды приведены к таблице)
// ============================================================================

class Parser {
    constructor(lexer, reporter) {
        this.lexer = lexer;
        this.reporter = reporter;
        this.current = { type: TT.EOF, literal: "" };
        this.peekToken = this.lexer.nextToken();
        this.pendingDeprecated = null;
    }

    advance() { this.current = this.peekToken; this.peekToken = this.lexer.nextToken(); }

    match(type, lit = null) {
        if (this.peekToken.type === type && (lit === null || this.peekToken.literal === lit)) {
            this.advance(); return true;
        }
        return false;
    }
    matchLit(lit) {
        if (this.peekToken.literal === lit) { this.advance(); return true; }
        return false;
    }
    expect(type, lit = null, code = null, customMsg = null) {
        if (this.match(type, lit)) return this.current;
        let msg = customMsg || (lit ? `Expected '${lit}'` : `Expected ${type}`);
        this.reporter.addError(code || "0500", msg, this.peekToken.line, this.peekToken.col);
        return this.current;
    }
    isType(token) {
        return ["void","int","string","float","double","bool","char","arr","dict","any","T"]
            .includes(token.literal);
    }

    // --- Top level ---

    parse() {
        let prog = { type: 'Program', imports: [], functions: [], globalVars: [],
                     errorDecls: [], includesC: [] };

        while (this.peekToken.type === TT.KEYWORD && this.peekToken.literal === 'use') {
            prog.imports.push(this.parseImport());
        }
        while (this.peekToken.type === TT.INCLUDE_C) {
            prog.includesC.push(this.parseIncludeC());
        }
        while (this.peekToken.type !== TT.EOF) {
            let tk = this.peekToken;
            if (tk.type === TT.KEYWORD && tk.literal === 'const') {
                prog.globalVars.push(this.parseConst());
            }
            else if (tk.type === TT.INCLUDE_C) {
                prog.includesC.push(this.parseIncludeC());
            }
            else if (tk.type === TT.KEYWORD && tk.literal === 'new') {
                this.advance();
                prog.errorDecls.push(this.parseErrorDecl());
            }
            else if (tk.type === TT.KEYWORD && tk.literal === 'IknowIdo') {
                this.advance();
                prog.functions.push({
                    type: 'Function', name: 'IknowIdo', retType: 'void',
                    params: [], body: this.parseBlock(), isAsync: false,
                    isExport: true, pos: { line: tk.line, col: tk.col }
                });
            }
            else if (this.isType(tk) || (tk.type === TT.KEYWORD && tk.literal === 'async')) {
                const savedPos = this.lexer.pos;
                const savedLine = this.lexer.line;
                const savedCol = this.lexer.col;
                const savedPeek = this.peekToken;
                const savedCurrent = this.current;

                let isFunc = false;
                if (tk.type === TT.KEYWORD && tk.literal === 'async') {
                    isFunc = true;
                } else {
                    this.advance();
                    if (this.peekToken.type === TT.STAR) this.advance();
                    if (this.peekToken.type === TT.IDENT) {
                        this.advance();
                        if (this.peekToken.type === TT.LPAREN) isFunc = true;
                    }
                    this.lexer.pos = savedPos; this.lexer.line = savedLine; this.lexer.col = savedCol;
                    this.peekToken = savedPeek; this.current = savedCurrent;
                }

                if (isFunc) {
                    prog.functions.push(this.parseFunction());
                } else {
                    let vd = this.parseGlobalVarDecl();
                    if (vd) prog.globalVars.push(vd);
                    else this.advance();
                }
            }
            else { this.advance(); }
        }
        return prog;
    }

    parseIncludeC() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance();
        let code = "";
        if (this.peekToken.type === TT.STRING) {
            code = this.peekToken.literal;
            this.advance();
        }
        this.match(TT.SEMICOLON);
        return { type: 'IncludeC', code, pos };
    }

    parseErrorDecl() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        if (this.peekToken.type !== TT.IDENT) {
            this.reporter.addError("0580", null, this.peekToken.line, this.peekToken.col);
            return { type: 'ErrorDecl', name: '_err', fields: [], parent: null, pos };
        }
        let name = this.peekToken.literal;
        if (!/^[A-Z]/.test(name))
            this.reporter.addError("0581", null, this.peekToken.line, this.peekToken.col);
        this.advance();

        let fields = [];
        if (!this.match(TT.LBRACE)) {
            this.reporter.addError("0582", null, this.peekToken.line, this.peekToken.col);
            return { type: 'ErrorDecl', name, fields: [], parent: null, pos };
        }
        while (this.peekToken.type !== TT.RBRACE && this.peekToken.type !== TT.EOF) {
            let fPos = { line: this.peekToken.line, col: this.peekToken.col };
            if (this.peekToken.type !== TT.IDENT && this.peekToken.type !== TT.KEYWORD) {
                this.reporter.addError("0583", null, this.peekToken.line, this.peekToken.col);
                break;
            }
            let fName = this.peekToken.literal; this.advance();
            if (!this.match(TT.COLON)) {
                this.reporter.addError("0584", null, this.peekToken.line, this.peekToken.col);
                break;
            }
            if (!this.isType(this.peekToken)) {
                this.reporter.addError("0585", null, this.peekToken.line, this.peekToken.col);
                break;
            }
            let fType = this.parseType();
            let def = null;
            if (this.match(TT.EQUALS)) def = this.parseExpression();
            fields.push({ name: fName, type: fType, defaultValue: def, pos: fPos });
            this.match(TT.COMMA);
        }
        if (!this.match(TT.RBRACE)) {
            this.reporter.addError("0587", null, this.peekToken.line, this.peekToken.col);
        }
        let parent = null;
        if (!this.match(TT.KEYWORD, 'inherit')) {
            this.reporter.addError("0588", null, this.peekToken.line, this.peekToken.col);
        } else {
            if (this.peekToken.type !== TT.IDENT && this.peekToken.type !== TT.KEYWORD) {
                this.reporter.addError("0589", null, this.peekToken.line, this.peekToken.col);
            } else {
                parent = this.peekToken.literal; this.advance();
            }
        }
        this.match(TT.SEMICOLON);
        return { type: 'ErrorDecl', name, fields, parent, pos };
    }

    parseImport() {
        this.advance();
        let isHash = false;
        if (this.match(TT.HASH)) isHash = true;
        let path = "";
        while (this.peekToken.type === TT.IDENT || this.peekToken.literal === '/' ||
               this.peekToken.type === TT.SLASH || this.peekToken.type === TT.VERSION) {
            path += this.peekToken.literal;
            this.advance();
        }
        let alias = null;
        if (this.match(TT.AMPERSAND)) alias = this.expect(TT.IDENT, null, "0551").literal;
        this.match(TT.SEMICOLON);
        return { type: 'Import', path, isHash, alias };
    }

    parseConst() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance();
        let varType = this.parseType();
        let isExport = true;
        if (this.match(TT.STAR)) isExport = false;
        let name = this.expect(TT.IDENT, null, "0551").literal;
        this.expect(TT.EQUALS, null, "0549");
        let expr = this.parseExpression();
        this.match(TT.SEMICOLON);
        return { type: 'VarDecl', name, varType, expr, isConst: true, isExport, pos };
    }

    parseGlobalVarDecl() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        if (!this.isType(this.peekToken)) return null;
        let varType = this.parseType();
        let isExport = true;
        if (this.match(TT.STAR)) isExport = false;
        if (this.peekToken.type !== TT.IDENT) {
            this.reporter.addError("0504", null, this.peekToken.line, this.peekToken.col);
            return null;
        }
        let name = this.peekToken.literal; this.advance();
        let expr = null;
        if (this.match(TT.EQUALS)) expr = this.parseExpression();
        else if (this.peekToken.type !== TT.SEMICOLON && this.peekToken.type !== TT.EOF) {
            this.reporter.addError("0557", null, this.peekToken.line, this.peekToken.col);
        }
        this.match(TT.SEMICOLON);
        return { type: 'VarDecl', varType, name, expr, isConst: false, isExport, pos };
    }

    parseFunction() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };

        // Читаем комментарий
        let deprecated = false, deprecatedTip = "";
        let lc = (this.lexer.lastComment || "").trim();
        
        // Убираем '//' в начале, если есть
        if (lc.startsWith("//")) lc = lc.substring(2).trim();

        if (lc.startsWith("Deprecated")) {
            deprecated = true;
            let i = lc.indexOf("tip:");
            if (i !== -1) {
                let rest = lc.substring(i + 4).trim();
                if (rest.startsWith("\"")) {
                    let end = rest.indexOf('"', 1);
                    if (end !== -1) deprecatedTip = rest.substring(1, end);
                }
            }
        }
        this.lexer.lastComment = "";

        let isAsync = false;
        if (this.peekToken.literal === 'async') { isAsync = true; this.advance(); }
        let retType = this.parseType();
        let isExport = true;
        if (this.match(TT.STAR)) isExport = false;
        if (this.peekToken.type !== TT.IDENT) {
            this.reporter.addError("0501", null, this.peekToken.line, this.peekToken.col);
        }
        let name = this.peekToken.literal; this.advance();
        this.expect(TT.LPAREN, null, "0540");
        let params = [];
        let sawDefault = false;
        if (this.peekToken.type !== TT.RPAREN) {
            do {
                let pType = this.parseType();
                if (this.peekToken.type !== TT.IDENT) {
                    this.reporter.addError("0551", null, this.peekToken.line, this.peekToken.col);
                    break;
                }
                let pName = this.peekToken.literal; this.advance();
                let defaultValue = null;
                if (this.match(TT.EQUALS)) {
                    defaultValue = this.parseExpression();
                    sawDefault = true;
                } else if (sawDefault) {
                    this.reporter.addError("1537", null, this.peekToken.line, this.peekToken.col);
                }
                params.push({ type: pType, name: pName, defaultValue });
            } while (this.match(TT.COMMA));
        }
        this.expect(TT.RPAREN, null, "0541");
        let body = this.parseBlock();
        return { type: 'Function', name, retType, params, body, isAsync, isExport,
             deprecated, deprecatedTip, pos };
    }

    parseType() {
        if (!this.isType(this.peekToken)) {
            this.reporter.addError("0502", null, this.peekToken.line, this.peekToken.col);
            this.advance();
            return 'any';
        }
        let base = this.peekToken.literal; this.advance();
        if (base === 'T') {
            if (!this.match(TT.LT)) {
                this.reporter.addError("0608", null, this.peekToken.line, this.peekToken.col);
                return 'T';
            }
            let allowed = [];
            do {
                if (!this.isType(this.peekToken)) {
                    this.reporter.addError("0502", null, this.peekToken.line, this.peekToken.col);
                    break;
                }
                let inner = this.peekToken.literal;
                if (inner === 'T') this.reporter.addError("0611", null, this.peekToken.line, this.peekToken.col);
                if (inner === 'any') this.reporter.addError("0615", null, this.peekToken.line, this.peekToken.col);
                allowed.push(inner); this.advance();
            } while (this.match(TT.COMMA));
            if (allowed.length === 0) this.reporter.addError("0610", null, this.peekToken.line, this.peekToken.col);
            if (!this.match(TT.GT)) this.reporter.addError("0609", null, this.peekToken.line, this.peekToken.col);
            return { kind: 'T', allowed };
        }
        if (base === 'arr') {
            if (this.match(TT.LBRACKET)) {
                if (!this.isType(this.peekToken)) {
                    this.reporter.addError("0513", null, this.peekToken.line, this.peekToken.col);
                    this.expect(TT.RBRACKET, null, "0515");
                    return 'arr';
                }
                let elem = this.parseType();
                if (elem === 'void') this.reporter.addError("0560", null, this.peekToken.line, this.peekToken.col);
                this.expect(TT.RBRACKET, null, "0515");
                return `arr[${typeof elem === 'string' ? elem : 'T'}]`;
            }
            return 'arr';
        }
        return base;
    }

    parseBlock() {
        this.expect(TT.LBRACE, null, "0542");
        let stmts = [];
        while (this.peekToken.type !== TT.RBRACE && this.peekToken.type !== TT.EOF) {
            stmts.push(this.parseStatement());
            if (this.peekToken.type === TT.SEMICOLON) this.advance();
        }
        this.expect(TT.RBRACE, null, "0543");
        return { type: 'Block', statements: stmts };
    }

    parseStatement() {
        let token = this.peekToken;
        // Обработка includeC
        if (token.type === TT.INCLUDE_C) {
            this.advance(); // съедаем 'includeC'
            let code = "";
            if (this.peekToken.type === TT.TILDE) {
                code = this.peekToken.literal;
                this.advance(); // съедаем блок ~~~
            } else {
                this.reporter.addError("0510", null, this.peekToken.line, this.peekToken.col);
            }
            return { type: 'IncludeC', code, pos: { line: token.line, col: token.col } };
        }
        if (token.type === TT.KEYWORD) {
            switch (token.literal) {
                case 'if': return this.parseIf();
                case 'while': return this.parseWhile();
                case 'for': return this.parseFor();
                case 'do': return this.parseDoWhile();
                case 'case': return this.parseCase();
                case 'try': return this.parseTry();
                case 'throw': return this.parseThrow();
                case 'return': return this.parseReturn();
                case 'break': this.advance(); return { type: 'Break', line: token.line, col: token.col };
                case 'continue': this.advance(); return { type: 'Continue', line: token.line, col: token.col };
                case 'defer': return this.parseDefer();
                case 'const': return this.parseVarDecl();
            }
            if (this.isType(token)) return this.parseVarDecl();
        }
        if (token.type === TT.IDENT || token.type === TT.LBRACE) {
            // Парсим выражение
            let expr = this.parseExpression();
            
            // Если после выражения остался лишний токен (не ; и не }), это ошибка
            if (this.peekToken.type !== TT.SEMICOLON && 
                this.peekToken.type !== TT.RBRACE && 
                this.peekToken.type !== TT.EOF &&
                this.peekToken.type !== TT.INCLUDE_C) {
                
                // Если это не конец выражения/блока — ругаемся
                this.reporter.addError("0597", 
                    `Unexpected token after identifier '${expr.name || expr.type}': '${this.peekToken.literal}'`,
                    this.peekToken.line, 
                    this.peekToken.col);
                
                // Пропускаем токен, чтобы не зациклиться
                this.advance();
            }
            
            return { type: 'ExpressionStatement', expression: expr };
        }
        return this.parseExpression();
    }

    parseDoWhile() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance();
        let body = this.parseBlock();
        if (!this.match(TT.KEYWORD, 'while'))
            this.reporter.addError("0627", null, this.peekToken.line, this.peekToken.col);
        this.expect(TT.LPAREN, null, "0540");
        let cond = this.parseExpression();
        this.expect(TT.RPAREN, null, "0541");
        this.match(TT.SEMICOLON);
        return { type: 'DoWhile', body, cond, pos };
    }

    parseCase() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance();
        let val;
        if (this.match(TT.LPAREN)) { val = this.parseExpression(); this.expect(TT.RPAREN, null, "0570"); }
        else val = this.parseExpression();
        this.expect(TT.LBRACE, null, "0571");
        let branches = [];
        let defaultBody = null;
        while (this.peekToken.type !== TT.RBRACE && this.peekToken.type !== TT.EOF) {
            if (this.peekToken.literal === 'default' || this.peekToken.literal === '_') {
                this.advance();
                defaultBody = this.parseBlock();
                this.match(TT.SEMICOLON);
                continue;
            }
            let bPos = { line: this.peekToken.line, col: this.peekToken.col };
            let patterns = [];
            do { patterns.push(this.parseExpression()); } while (this.match(TT.COMMA));
            let body = this.parseBlock();
            branches.push({ patterns, body, pos: bPos });
            this.match(TT.SEMICOLON);
        }
        this.expect(TT.RBRACE, null, "0543");
        return { type: 'Case', value: val, branches, defaultBody, pos };
    }

    parseTry() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance();
        if (this.peekToken.type !== TT.LBRACE)
            this.reporter.addError("0574", null, this.peekToken.line, this.peekToken.col);
        let body = this.parseBlock();
        let catches = [];
        while (this.peekToken.literal === 'catch') {
            let cPos = { line: this.peekToken.line, col: this.peekToken.col };
            this.advance();
            let typeName = null, varName = null;
            if (this.match(TT.LPAREN)) {
                if (this.peekToken.type === TT.IDENT || this.peekToken.type === TT.KEYWORD) {
                    typeName = this.peekToken.literal; this.advance();
                } else this.reporter.addError("0576", null, this.peekToken.line, this.peekToken.col);
                if (this.peekToken.literal === 'as') {
                    this.advance();
                    if (this.peekToken.type === TT.IDENT) {
                        varName = this.peekToken.literal; this.advance();
                    } else this.reporter.addError("0577", null, this.peekToken.line, this.peekToken.col);
                } else if (this.peekToken.type === TT.IDENT) {
                    varName = this.peekToken.literal; this.advance();
                }
                this.expect(TT.RPAREN, null, "0578");
            } else {
                // catch без (T as e): используем "catch (T as e)"-совместимую форму
                if (this.peekToken.type === TT.IDENT) {
                    typeName = this.peekToken.literal; this.advance();
                }
            }
            if (this.peekToken.type !== TT.LBRACE)
                this.reporter.addError("0575", null, this.peekToken.line, this.peekToken.col);
            let cBody = this.parseBlock();
            catches.push({ typeName, varName, body: cBody, pos: cPos });
        }
        if (catches.length === 0)
            this.reporter.addError("0519", null, this.peekToken.line, this.peekToken.col);
        return { type: 'Try', body, catches, pos };
    }

    parseThrow() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance();
        if (this.peekToken.type === TT.SEMICOLON || this.peekToken.type === TT.RBRACE) {
            this.reporter.addError("0579", null, this.peekToken.line, this.peekToken.col);
            return { type: 'Throw', expr: { type: 'Null' }, pos };
        }
        let expr = this.parseExpression();
        this.match(TT.SEMICOLON);
        return { type: 'Throw', expr, pos };
    }

    parseDefer() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance();
        if (this.peekToken.type !== TT.IDENT && this.peekToken.type !== TT.KEYWORD) {
            this.reporter.addError("0700", null, this.peekToken.line, this.peekToken.col);
        }
        let expr = this.parseExpression();
        this.match(TT.SEMICOLON);
        let callExpr = expr.type === 'Call' ? expr : { type: 'Call', callee: expr, args: [] };
        return { type: 'Defer', callExpr, pos };
    }

    parseIf() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance();
        this.expect(TT.LPAREN, null, "0540");
        let cond = this.parseExpression();
        this.expect(TT.RPAREN, null, "0541");
        let then = this.parseBlock();
        let elsifs = [];
        let elseBlock = null;
        while (this.peekToken.literal === 'elsif') {
            this.advance();
            this.expect(TT.LPAREN, null, "0540");
            let eCond = this.parseExpression();
            this.expect(TT.RPAREN, null, "0541");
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
        this.expect(TT.LPAREN, null, "0540");
        let cond = this.parseExpression();
        this.expect(TT.RPAREN, null, "0541");
        let body = this.parseBlock();
        return { type: 'While', cond, body, pos };
    }

    parseFor() {
        let pos = { line: this.peekToken.line, col: this.peekToken.col };
        this.advance();
        if (this.peekToken.type !== TT.LPAREN)
            this.reporter.addError("0566", null, this.peekToken.line, this.peekToken.col);
        this.expect(TT.LPAREN, null, "0540");
        let varType = null;
        if (this.isType(this.peekToken) && this.peekToken.literal !== 'in') {
            varType = this.parseType();
        }
        let varName = this.expect(TT.IDENT, null, "0551").literal;
        if (this.peekToken.literal === 'in') this.advance();
        else this.reporter.addError("0630", null, this.peekToken.line, this.peekToken.col);
        let iterableExpr = this.parseExpression();
        this.expect(TT.RPAREN, null, "0567");
        let body = this.parseBlock();
        return { type: 'For', varType, varName, iterableExpr, body, pos };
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
        let name = this.expect(TT.IDENT, null, "0504").literal;
        let expr = null;
        if (this.match(TT.EQUALS)) expr = this.parseExpression();
        else if (this.peekToken.type !== TT.SEMICOLON && this.peekToken.type !== TT.RBRACE) {
            this.reporter.addError("0557", null, this.peekToken.line, this.peekToken.col);
        }
        this.match(TT.SEMICOLON);
        return { type: 'VarDecl', varType, name, expr, isConst, pos };
    }

    // --- Expressions ---

    parseExpression() { return this.parseAssignment(); }

    parseAssignment() {
        let left = this.parseTernary();
        if (this.peekToken.type === TT.EQUALS) {
            this.advance();
            let right = this.parseAssignment();
            return { type: 'Assign', left, right, op: '=' };
        }
        const compoundOps = [TT.PLUSEQ, TT.MINUSEQ, TT.STAREQ, TT.SLASHEQ, TT.PERCENTEQ, TT.POWEQ];
        if (compoundOps.includes(this.peekToken.type)) {
            let opLit = this.peekToken.literal;
            this.advance();
            let right = this.parseAssignment();
            return { type: 'Assign', left, right, op: opLit };
        }
        return left;
    }

    parseTernary() {
        let cond = this.parseLogicalOr();
        if (this.peekToken.type === TT.QUESTION) {
            this.advance();
            let thenExpr = this.parseExpression();
            if (!this.match(TT.COLON))
                this.reporter.addError("0521", null, this.peekToken.line, this.peekToken.col);
            let elseExpr = this.parseExpression();
            return { type: 'Ternary', cond, then: thenExpr, else: elseExpr };
        }
        return cond;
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
        let left = this.parseBitwise();
        while (this.peekToken.type === TT.EQEQ || this.peekToken.type === TT.NEQ) {
            let op = this.peekToken.literal;
            this.advance();
            let right = this.parseBitwise();
            left = { type: 'Binary', op, left, right };
        }
        return left;
    }
    parseBitwise() {
        let left = this.parseComparison();
        const map = {
            [TT.BIT_AND]: 'AND', [TT.BIT_OR]: 'OR', [TT.BIT_XOR]: 'XOR',
            [TT.BIT_NAND]: 'NAND'
        };
        while (map[this.peekToken.type]) {
            let op = map[this.peekToken.type];
            this.advance();
            let right = this.parseComparison();
            left = { type: 'Binary', op, left, right };
        }
        return left;
    }
    parseComparison() {
        let left = this.parseRange();
        while (['<', '>', '<=', '>='].includes(this.peekToken.literal)) {
            let op = this.peekToken.literal;
            this.advance();
            let right = this.parseRange();
            left = { type: 'Binary', op, left, right };
        }
        return left;
    }
    parseRange() {
        let left = this.parseTerm();
        if (this.peekToken.type === TT.DOTDOT) {
            this.advance();
            let right = this.parseTerm();
            return { type: 'Range', start: left, end: right };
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
        if (this.peekToken.type === TT.BIT_NOT) {
            this.advance();
            let expr = this.parseUnary();
            return { type: 'Unary', op: 'NOT', expr };
        }
        if (this.peekToken.literal === 'await') {
            let pos = { line: this.peekToken.line, col: this.peekToken.col };
            this.advance();
            let expr = this.parseUnary();
            return { type: 'AwaitExpr', expr, pos };
        }
        return this.parseCall();
    }

    parseCall() {
        let expr = this.parsePrimary();
        while (true) {
            if (this.match(TT.LPAREN)) {
                let args = [];
                if (this.peekToken.type !== TT.RPAREN) {
                    do {
                        if (this.peekToken.type === TT.RPAREN) break;
                        args.push(this.parseExpression());
                    } while (this.match(TT.COMMA));
                }
                if (!this.match(TT.RPAREN))
                    this.reporter.addError("0602", null, this.peekToken.line, this.peekToken.col);
                expr = { type: 'Call', callee: expr, args };
            } else if (this.match(TT.DOT)) {
                if (this.peekToken.type !== TT.IDENT && this.peekToken.type !== TT.KEYWORD) {
                    this.reporter.addError("0520", null, this.peekToken.line, this.peekToken.col);
                    break;
                }
                let prop = this.peekToken.literal; this.advance();
                expr = { type: 'FieldAccess', object: expr, property: prop };
            } else if (this.match(TT.LBRACKET)) {
                let index = this.parseExpression();
                if (!this.match(TT.RBRACKET))
                    this.reporter.addError("0515", null, this.peekToken.line, this.peekToken.col);
                expr = { type: 'IndexAccess', object: expr, index };
            } else if (this.match(TT.PLUSPLUS)) {
                expr = { type: 'Postfix', target: expr, op: '++' };
            } else if (this.match(TT.MINUSMINUS)) {
                expr = { type: 'Postfix', target: expr, op: '--' };
            } else if (this.peekToken.type === TT.CARET) {
                this.advance();
                if (this.peekToken.type !== TT.NUMBER) {
                    this.reporter.addError("0625", null, this.peekToken.line, this.peekToken.col);
                    break;
                }
                let numLit = this.peekToken.literal; this.advance();
                let mode = 'Nf', N = 0, trim = '';
                if (/^\d+f$/i.test(numLit)) {
                    mode = 'Nf'; N = parseInt(numLit.slice(0, -1), 10);
                    if (N > 20) this.reporter.addError("0622", null, this.peekToken.line, this.peekToken.col);
                } else if (/^X/i.test(numLit)) {
                    mode = 'X'; trim = numLit.slice(1);
                } else {
                    N = parseInt(numLit, 10) || 0;
                    mode = 'Nf';
                }
                expr = { type: 'FormatExpr', expr, mode, N, trimSet: trim };
            } else if (this.peekToken.type === TT.LBRACE && expr.type === 'Ident') {
                this.advance();
                let fields = {};
                while (this.peekToken.type !== TT.RBRACE && this.peekToken.type !== TT.EOF) {
                    if (this.peekToken.type !== TT.IDENT && this.peekToken.type !== TT.KEYWORD) {
                        this.reporter.addError("0591", null, this.peekToken.line, this.peekToken.col);
                        break;
                    }
                    let key = this.peekToken.literal; this.advance();
                    if (!this.match(TT.COLON)) {
                        this.reporter.addError("0592", null, this.peekToken.line, this.peekToken.col);
                        break;
                    }
                    let val = this.parseExpression();
                    if (Object.prototype.hasOwnProperty.call(fields, key))
                        this.reporter.addError("0594", null, this.peekToken.line, this.peekToken.col);
                    fields[key] = val;
                    this.match(TT.COMMA);
                }
                if (!this.match(TT.RBRACE))
                    this.reporter.addError("0593", null, this.peekToken.line, this.peekToken.col);
                expr = { type: 'ErrorInstance', typeName: expr.name, fields };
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
        if (tok.type === TT.CHARLIT) { this.advance(); return { type: 'CharLiteral', value: tok.literal }; }
        if (tok.type === TT.UNICODE_LIT) {
            this.advance();
            let cp = parseInt(tok.literal, 16);
            if (isNaN(cp)) { this.reporter.addError("0124", null, tok.line, tok.col); cp = 0; }
            else if (cp > 0x10FFFF) this.reporter.addError("0125", null, tok.line, tok.col);
            else if (cp >= 0xD800 && cp <= 0xDFFF) this.reporter.addError("0126", null, tok.line, tok.col);
            return { type: 'CharLiteral', value: String.fromCodePoint(cp) };
        }
        if (tok.type === TT.IDENT) {
            this.advance();
            return { type: 'Ident', name: tok.literal, pos: { line: tok.line, col: tok.col } };
        }
        if (tok.type === TT.KEYWORD) {
            if (tok.literal === 'true') { this.advance(); return { type: 'Bool', value: true }; }
            if (tok.literal === 'false') { this.advance(); return { type: 'Bool', value: false }; }
            if (tok.literal === 'null') { this.advance(); return { type: 'Null' }; }
            if (tok.literal === 'notready') { this.advance(); return { type: 'NotReady' }; }
            if (tok.literal === 'type') {
                this.advance();
                this.expect(TT.LPAREN, null, "0540");
                let inner = this.parseExpression();
                this.expect(TT.RPAREN, null, "0541");
                return { type: 'TypeOf', expr: inner };
            }
            if (tok.literal === 'await') {
                this.advance();
                let expr = this.parseUnary();
                return { type: 'AwaitExpr', expr };
            }
        }
        if (this.match(TT.LPAREN)) {
            let expr = this.parseExpression();
            if (!this.match(TT.RPAREN))
                this.reporter.addError("0599", null, this.peekToken.line, this.peekToken.col);
            return expr;
        }
        if (this.match(TT.LBRACKET)) {
            let elems = [];
            if (this.peekToken.type !== TT.RBRACKET) {
                do {
                    if (this.peekToken.type === TT.RBRACKET) break;
                    elems.push(this.parseExpression());
                } while (this.match(TT.COMMA));
            }
            if (!this.match(TT.RBRACKET))
                this.reporter.addError("0600", null, this.peekToken.line, this.peekToken.col);
            return { type: 'ArrayLiteral', elements: elems };
        }
        if (this.match(TT.LBRACE)) {
            let elements = [];
            while (this.peekToken.type !== TT.RBRACE && this.peekToken.type !== TT.EOF) {
                let key, isStringKey;
                if (this.peekToken.type === TT.STRING) {
                    key = this.peekToken.literal; isStringKey = true; this.advance();
                } else if (this.peekToken.type === TT.IDENT || this.peekToken.type === TT.KEYWORD) {
                    key = this.peekToken.literal; isStringKey = false; this.advance();
                } else {
                    this.reporter.addError("0650", null, this.peekToken.line, this.peekToken.col);
                    break;
                }
                if (!this.match(TT.COLON)) {
                    this.reporter.addError("0651", null, this.peekToken.line, this.peekToken.col);
                    break;
                }
                let val = this.parseExpression();
                elements.push({ key, isStringKey, value: val });
                this.match(TT.COMMA);
            }
            if (!this.match(TT.RBRACE))
                this.reporter.addError("0652", null, this.peekToken.line, this.peekToken.col);
            return { type: 'DictLiteral', elements };
        }
        this.reporter.addError("0500", null, tok.line, tok.col);
        this.advance();
        return { type: 'Null' };
    }
}

// ============================================================================
// 4. SEMANTIC ANALYZER
// ============================================================================

class SemanticAnalyzer {
    constructor(prog, reporter) {
        this.prog = prog;
        this.reporter = reporter;
        this.globalScope = {};
        this.scopes = [];
        this.currentFunction = null;
        this.currentLoopDepth = 0;
        this.imports = {};
        this.errorTypes = {};
    }

    analyze() {
        for (let inc of this.prog.includesC) {
            this.reporter.addError("9000", null, inc.pos.line, inc.pos.col);
        }
        for (let imp of this.prog.imports) {
            if (imp.path === 'std/io') {
                if (imp.isHash) this.imports['global_io'] = true;
                else { this.imports['io'] = true; if (imp.alias) this.imports[imp.alias] = true; }
            } else if (imp.path.startsWith('lib:') || imp.path.includes('/') && !imp.path.startsWith('std/')) {
                // В песочнице запрещены сторонние библиотеки и пути, кроме std/*
                this.reporter.addError("9001", null, imp.pos.line, imp.pos.col);
            }
        }
        for (let ed of this.prog.errorDecls || []) {
            if (this.globalScope[ed.name]) {
                this.reporter.addError("1500", `Error type '${ed.name}' already declared`, ed.pos.line, ed.pos.col);
            }
            if (ed.parent && ed.parent !== 'Error' && !this.errorTypes[ed.parent]) {
                this.reporter.addError("1549", null, ed.pos.line, ed.pos.col);
            }
            this.errorTypes[ed.name] = ed;
            this.globalScope[ed.name] = { type: ed.name, kind: 'errorType', node: ed };
        }
        for (let fn of this.prog.functions) {
            if (this.globalScope[fn.name] && this.globalScope[fn.name].kind === 'function') {
                this.reporter.addError("1500", `Function '${fn.name}' already declared`, fn.pos.line, fn.pos.col);
            }
            if (this.globalScope[fn.name] && this.globalScope[fn.name].kind === 'errorType') {
                this.reporter.addError("1556", null, fn.pos.line, fn.pos.col);
            }
            if (fn.isAsync && fn.retType === 'char') {
                this.reporter.addError("0665", null, fn.pos.line, fn.pos.col);
            }
            if (fn.isAsync && !this.functionHasReturn(fn.body)) {
                this.reporter.addError("0666", null, fn.pos.line, fn.pos.col);
            }
            this.globalScope[fn.name] = { type: fn.retType, kind: 'function', node: fn };
        }
        for (let v of this.prog.globalVars) {
            if (this.globalScope[v.name]) {
                this.reporter.addError("1500", `Global '${v.name}' already declared`, v.pos.line, v.pos.col);
            }
            if (v.isConst && !v.expr) {
                this.reporter.addError("1573", null, v.pos.line, v.pos.col);
            }
            this.globalScope[v.name] = { type: v.varType, kind: 'var', isConst: v.isConst };
        }
        let mainFn = this.globalScope['main'];
        if (!mainFn) this.reporter.addError("1501", null, 0, 0);
        else if (mainFn.kind === 'function') {
            if (mainFn.node.retType !== 'void')
                this.reporter.addError("1502", null, mainFn.node.pos.line, mainFn.node.pos.col);
            let ps = mainFn.node.params;
            if (ps.length > 1) this.reporter.addError("1503", null, mainFn.node.pos.line, mainFn.node.pos.col);
            if (ps.length === 1 && !(typeof ps[0].type === 'string' && ps[0].type.startsWith('arr')))
                this.reporter.addError("1504", null, mainFn.node.pos.line, mainFn.node.pos.col);
        }

        for (let fn of this.prog.functions) this.analyzeFunction(fn);
    }

    functionHasReturn(block) {
        for (let s of block.statements) {
            if (s.type === 'Return') return true;
            if (s.type === 'Block' && this.functionHasReturn(s)) return true;
            if (s.type === 'If') {
                if (this.functionHasReturn(s.then)) return true;
                for (let e of s.elsifs) if (this.functionHasReturn(e.body)) return true;
                if (s.elseBlock && this.functionHasReturn(s.elseBlock)) return true;
            }
        }
        return false;
    }

    analyzeFunction(fn) {
        this.currentFunction = fn;
        this.scopes = [{}];
        this.currentLoopDepth = 0;
        for (let param of fn.params) {
            if (this.scopes[0][param.name])
                this.reporter.addError("1536", null, fn.pos.line, fn.pos.col);
            this.scopes[0][param.name] = { type: param.type, kind: 'var' };
        }
        this.analyzeBlock(fn.body);                    // <-- единственный вызов
        if (!fn.isAsync && fn.retType !== 'void' && !this.functionHasReturn(fn.body)) {
            this.reporter.addError("1535", null, fn.pos.line, fn.pos.col);
        }

        // unused vars
        let declared = new Map();
        let used = new Set();
        const walk = (n) => {
            if (!n) return;
            if (n.type === 'VarDecl') declared.set(n.name, n);
            if (n.type === 'Ident') used.add(n.name);
            for (let k in n) {
                if (k === 'pos' || k === 'declaredType') continue;
                let v = n[k];
                if (Array.isArray(v)) v.forEach(walk);
                else if (v && typeof v === 'object') walk(v);
            }
        };
        walk(fn.body);
        for (let [name, decl] of declared) {
            if (!used.has(name)) {
                this.reporter.addWarning("2000", `Unused variable '${name}'`,
                    decl.pos.line, decl.pos.col);
            }
        }
    }
    analyzeBlock(block) { for (let stmt of block.statements) this.analyzeNode(stmt); }
    resolveVar(name) {
        for (let i = this.scopes.length - 1; i >= 0; i--)
            if (this.scopes[i][name]) return this.scopes[i][name];
        return this.globalScope[name];
    }
    analyzeNode(node) {
        if (!node) return;
        switch (node.type) {
            case 'VarDecl': {
                if (node.expr) this.analyzeNode(node.expr);
                if (node.varType === 'void') this.reporter.addError("1558", null, node.pos.line, node.pos.col);
                if (this.scopes[this.scopes.length - 1][node.name])
                    this.reporter.addError("1505", null, node.pos.line, node.pos.col);
                this.scopes[this.scopes.length - 1][node.name] =
                    { type: node.varType, kind: 'var', isConst: node.isConst };
                break;
            }
            case 'Assign': {
                this.analyzeNode(node.right);
                let sym = null;
                
                let line = node.left.pos ? node.left.pos.line : 0;
                let col = node.left.pos ? node.left.pos.col : 0;
                
                if (node.left.type === 'Ident') {
                    sym = this.resolveVar(node.left.name);
                    if (!sym) this.reporter.addError("1508", `Undefined variable '${node.left.name}'`, line, col);
                } else if (node.left.type === 'FieldAccess' && node.left.object.type === 'Ident') {
                    sym = this.resolveVar(node.left.object.name);
                    if (node.left.object.pos) {
                        line = node.left.object.pos.line;
                        col = node.left.object.pos.col;
                    }
                } else if (node.left.type === 'IndexAccess' && node.left.object.type === 'Ident') {
                    sym = this.resolveVar(node.left.object.name);
                    if (node.left.object.pos) {
                        line = node.left.object.pos.line;
                        col = node.left.object.pos.col;
                    }
                }
                
                if (sym && sym.isConst) {
                    this.reporter.addError("1509", null, line, col);
                }
                if (node.right.type === 'NotReady')
                    this.reporter.addError("0654", null, 0, 0);
                break;
            }
            case 'If':
                this.analyzeNode(node.cond);
                this.scopes.push({}); this.analyzeBlock(node.then); this.scopes.pop();
                for (let e of node.elsifs) {
                    this.analyzeNode(e.cond);
                    this.scopes.push({}); this.analyzeBlock(e.body); this.scopes.pop();
                }
                if (node.elseBlock) { this.scopes.push({}); this.analyzeBlock(node.elseBlock); this.scopes.pop(); }
                break;
            case 'While':
                this.analyzeNode(node.cond);
                this.currentLoopDepth++;
                this.scopes.push({}); this.analyzeBlock(node.body); this.scopes.pop();
                this.currentLoopDepth--;
                break;
            case 'DoWhile':
                this.currentLoopDepth++;
                this.scopes.push({}); this.analyzeBlock(node.body); this.scopes.pop();
                this.currentLoopDepth--;
                this.analyzeNode(node.cond);
                break;
            case 'For':
                this.analyzeNode(node.iterableExpr);
                this.currentLoopDepth++;
                this.scopes.push({});
                this.scopes[this.scopes.length - 1][node.varName] = { type: node.varType || 'any', kind: 'var' };
                this.analyzeBlock(node.body);
                this.scopes.pop();
                this.currentLoopDepth--;
                break;
            case 'Case':
                this.analyzeNode(node.value);
                for (let b of node.branches) {
                    for (let p of b.patterns) this.analyzeNode(p);
                    this.scopes.push({}); this.analyzeBlock(b.body); this.scopes.pop();
                }
                if (node.defaultBody) { this.scopes.push({}); this.analyzeBlock(node.defaultBody); this.scopes.pop(); }
                break;
            case 'Try':
                this.analyzeBlock(node.body);
                for (let c of node.catches) {
                    this.scopes.push({});
                    if (c.varName) this.scopes[this.scopes.length - 1][c.varName] =
                        { type: c.typeName || 'Error', kind: 'var' };
                    this.analyzeBlock(c.body);
                    this.scopes.pop();
                }
                break;
            case 'Throw': this.analyzeNode(node.expr); break;
            case 'Defer':
                this.analyzeNode(node.callExpr);
                break;
            case 'Return':
                if (node.expr) this.analyzeNode(node.expr);
                if (node.expr && node.expr.type === 'NotReady')
                    this.reporter.addError("0655", null, node.pos.line, node.pos.col);
                break;
            case 'Break':
                if (this.currentLoopDepth === 0)
                    this.reporter.addError("1561", null, node.line, node.col);
                break;
            case 'Continue':
                if (this.currentLoopDepth === 0)
                    this.reporter.addError("1562", null, node.line, node.col);
                break;
            case 'Block': this.analyzeBlock(node); break;
            case 'ExpressionStatement': this.analyzeNode(node.expression); break;
            case 'Call': {
                node.args.forEach(a => {
                    this.analyzeNode(a);
                    if (a.type === 'NotReady') this.reporter.addError("0656", null, 0, 0);
                });
                if (node.callee.type === 'Ident') {
                    let sym = this.resolveVar(node.callee.name);
                    if (sym && sym.kind === 'function' && sym.node.deprecated) {
                        this.reporter.addWarning(
                            "2006",
                            `Function '${node.callee.name}' is deprecated`,
                            node.callee.pos.line,
                            node.callee.pos.col
                        );
                        // и отдельно переопределить tip у только что добавленного warning:
                        let w = this.reporter.warnings[this.reporter.warnings.length - 1];
                        if (sym.node.deprecatedTip) w.tip = sym.node.deprecatedTip;
                    }
                }
                break;
            }
            case 'Binary': this.analyzeNode(node.left); this.analyzeNode(node.right); break;
            case 'Unary': this.analyzeNode(node.expr); break;
            case 'Ternary':
                this.analyzeNode(node.cond);
                this.analyzeNode(node.then);
                this.analyzeNode(node.else);
                break;
            case 'IndexAccess':
                this.analyzeNode(node.object);
                this.analyzeNode(node.index);
                break;
            case 'ArrayLiteral':
                node.elements.forEach(e => {
                    this.analyzeNode(e);
                    if (e.type === 'NotReady') this.reporter.addError("0660", null, 0, 0);
                });
                break;
            case 'DictLiteral':
                node.elements.forEach(e => {
                    this.analyzeNode(e.value);
                    if (e.value.type === 'NotReady') this.reporter.addError("0661", null, 0, 0);
                });
                break;
            case 'ErrorInstance': Object.values(node.fields).forEach(v => this.analyzeNode(v)); break;
            case 'AwaitExpr': this.analyzeNode(node.expr); break;
            case 'FormatExpr': this.analyzeNode(node.expr); break;
            case 'Postfix': this.analyzeNode(node.target); break;
            case 'TypeOf': this.analyzeNode(node.expr); break;
            case 'IncludeC':
                this.reporter.addError("9000", null, node.pos.line, node.pos.col);
                break;
            case 'NotReady':
                if (this.currentFunction && this.currentFunction.isAsync) return;
                break;
        }
    }
}

// ============================================================================
// 5. INTERPRETER
// ============================================================================

class BreakException extends Error { constructor() { super(); this.type = 'BreakException'; } }
class ContinueException extends Error { constructor() { super(); this.type = 'ContinueException'; } }
class ReturnException extends Error {
    constructor(value) { super(); this.type = 'ReturnException'; this.value = value; }
}
class ThrowException extends Error {
    constructor(value) { super(); this.type = 'ThrowException'; this.value = value; }
}

const NOTREADY = Symbol('notready');
class TypeError_Sk extends Error { constructor(code, msg) { super(msg || ERROR_CODES[code]?.Message || code); this.type = 'TypeError'; this.code = code; } }
function materialize(v) { return v === NOTREADY ? null : v; }

class Interpreter {
    constructor(reporter) {
        this.reporter = reporter;
        this.output = "";
        this.globals = {};
        this.scopes = [];
        this.imports = {};
        this.errorTypes = {};
        this.deferStack = [];
    }

    run(prog) {
        for (let imp of prog.imports) {
            if (imp.path === 'std/io') {
                if (imp.isHash) this.imports['global_io'] = true;
                else { this.imports['io'] = true; if (imp.alias) this.imports[imp.alias] = true; }
            }
        }
        for (let ed of prog.errorDecls || []) this.errorTypes[ed.name] = ed;

        this.output = ``;
        try {
            for (let v of prog.globalVars) {
                let raw = v.expr ? this.evaluate(v.expr) : null;
                let val = materialize(raw && raw.__isValueObj ? raw.value : raw);
                if (val === null && !this.nullAllowed(v.varType))
                    throw new TypeError_Sk("1559", `Cannot assign 'null' to '${this.typeName(v.varType)}'-type global '${v.name}'`);
                this.globals[v.name] = {
                    value: val,
                    actualType: val === null ? 'void' : this.getRuntimeType(val, v.varType),
                    declaredType: v.varType,
                    isConst: v.isConst
                };
            }
            for (let fn of prog.functions) this.globals[fn.name] = { kind: 'function', node: fn };
            if (this.globals['main']) this.callFunction(this.globals['main'].node, []);
        } catch (e) {
            if (e.type === 'ReturnException') { /* OK */ }
            else if (e.type === 'ThrowException') {
                let v = e.value;
                let typeName = v && v.__typeName ? v.__typeName : 'Error';
                this.output += `\x1b[31mUncaught ${typeName}: ${JSON.stringify(v)}\x1b[0m\n`;
            } else {
                let code = e.code || "0000";
                let meta = ERROR_CODES[code] || ERROR_CODES["0000"];
                this.output += `\x1b[31mRuntime Error ${code}: ${e.message || meta.Message}\x1b[0m\n`;
                if (e.code !== "0000") {
                    if (meta.Tip) this.output += `\x1b[2m  tip: ${meta.Tip}\x1b[0m\n`;
                }
            }
        }
        return this.output;
    }

    typeName(dt) {
        if (typeof dt === 'string') return dt;
        if (dt && dt.kind === 'T') return `T<${dt.allowed.join(',')}>`;
        return String(dt);
    }
    nullAllowed(dt) {
        let s = this.typeName(dt);
        return s === 'any' || s === 'dict' || s.startsWith('arr[');
    }

    getRuntimeType(val, declaredType = null) {
        if (val === NOTREADY) return 'notready';
        if (val === null || val === undefined) return 'void';
        if (typeof val === 'boolean') return 'bool';
        if (typeof val === 'number') {
            if (Number.isNaN(val)) throw new TypeError_Sk("1513");
            if (declaredType === 'float' || declaredType === 'double') return declaredType;
            return Number.isInteger(val) ? 'int' : 'double';
        }
        if (typeof val === 'string') {
            if (declaredType === 'char') return 'char';
            return 'string';
        }
        if (Array.isArray(val)) return 'arr';
        if (typeof val === 'object') return 'dict';
        return 'any';
    }

    pushScope() { this.scopes.push({}); }
    popScope() { this.scopes.pop(); }
    define(name, val) { this.scopes[this.scopes.length - 1][name] = val; }
    lookup(name) {
        for (let i = this.scopes.length - 1; i >= 0; i--)
            if (this.scopes[i][name] !== undefined) return this.scopes[i][name];
        if (this.globals[name] !== undefined) return this.globals[name];
        throw new Error(`Undefined variable '${name}'`);
    }

    assignVar(name, val) {
        val = materialize(val);
        let sym = null, scopeIdx = -1;
        for (let i = this.scopes.length - 1; i >= 0; i--) {
            if (this.scopes[i][name] !== undefined) { sym = this.scopes[i][name]; scopeIdx = i; break; }
        }
        if (!sym) sym = this.globals[name];

        if (sym && typeof sym === 'object' && 'value' in sym) {
            if (sym.isConst) throw new TypeError_Sk("1509");
            if (val === null && !this.nullAllowed(sym.declaredType))
                throw new TypeError_Sk("1559", `Cannot assign 'null' to '${this.typeName(sym.declaredType)}'-type variable '${name}'`);
            sym.value = val;
            sym.actualType = val === null ? 'void' : this.getRuntimeType(val, sym.declaredType);
            return;
        }
        if (sym !== undefined) {
            if (scopeIdx >= 0) this.scopes[scopeIdx][name] = val;
            else this.globals[name] = val;
            return;
        }
        throw new Error(`Undefined variable '${name}'`);
    }

    callFunction(fnNode, args, receiverObj = null) {
        this.pushScope();
        for (let i = 0; i < fnNode.params.length; i++) {
            let p = fnNode.params[i];
            let val = args[i];
            if (val === undefined && p.defaultValue) val = this.evaluate(p.defaultValue);
            let unwrapped = materialize(val && val.__isValueObj ? val.value : val);
            this.define(p.name, {
                value: unwrapped,
                actualType: unwrapped === null ? 'void' : this.getRuntimeType(unwrapped, p.type),
                declaredType: p.type
            });
        }
        let prevDefer = this.deferStack;
        this.deferStack = [];
        let result = null;
        try { this.evaluate(fnNode.body); }
        catch (e) {
            if (e.type === 'ReturnException') result = e.value;
            else { this.deferStack = prevDefer; this.popScope(); throw e; }
        }
        while (this.deferStack.length > 0) {
            let d = this.deferStack.pop();
            try { this.evaluate(d); } catch (e) { /* swallow */ }
        }
        this.deferStack = prevDefer;
        this.popScope();
        return result;
    }

    unwrap(v) {
        if (v && v.__isValueObj) return materialize(v.value);
        return materialize(v);
    }
    wrap(v, type) { return { __isValueObj: true, value: v, actualType: type || this.getRuntimeType(v) }; }

    evaluate(node) {
        if (!node) return null;
        switch (node.type) {
            case 'Block': {
                for (let stmt of node.statements) this.evaluate(stmt);
                return null;
            }
            case 'VarDecl': {
                let exprRaw = node.expr ? this.evaluate(node.expr) : null;
                let rawVal = exprRaw && exprRaw.__isValueObj ? exprRaw.value : exprRaw;
                if (rawVal === NOTREADY)
                    throw new TypeError_Sk("0654", `Cannot assign 'notready' to variable '${node.name}'`);
                let val = materialize(rawVal);
                if (val === null && !this.nullAllowed(node.varType))
                    throw new TypeError_Sk("1559", `Cannot assign 'null' to '${this.typeName(node.varType)}'-type variable '${node.name}'`);
                let actualType;
                if (typeof node.varType === 'object' && node.varType.kind === 'T') {
                    actualType = (exprRaw && exprRaw.__isValueObj) ? exprRaw.actualType : this.getRuntimeType(val);
                } else if (val === null) actualType = 'void';
                else actualType = this.getRuntimeType(val, node.varType);
                this.define(node.name, { value: val, declaredType: node.varType, actualType, isConst: node.isConst });
                return null;
            }
            case 'For': {
                let iterableVal = this.unwrap(this.evaluate(node.iterableExpr));
                if (!Array.isArray(iterableVal))
                    throw new TypeError_Sk("1572", "Cannot iterate over non-array");
                for (let item of iterableVal) {
                    this.pushScope();
                    this.define(node.varName, {
                        value: item,
                        actualType: this.getRuntimeType(item),
                        declaredType: node.varType || 'any'
                    });
                    try { this.evaluate(node.body); }
                    catch (e) {
                        if (e.type === 'BreakException') { this.popScope(); break; }
                        if (e.type === 'ContinueException') { this.popScope(); continue; }
                        this.popScope(); throw e;
                    }
                    this.popScope();
                }
                return null;
            }
            case 'Range': {
                let s = this.unwrap(this.evaluate(node.start));
                let e = this.unwrap(this.evaluate(node.end));
                if (typeof s !== 'number' || typeof e !== 'number')
                    throw new TypeError_Sk("1511", "Range bounds must be numeric");
                let arr = [];
                for (let i = s; i <= e; i++) arr.push(i);
                return this.wrap(arr, 'arr');
            }
            case 'Assign': {
                let rightVal = this.unwrap(this.evaluate(node.right));
                if (node.left.type === 'Ident') {
                    if (node.op === '=') this.assignVar(node.left.name, rightVal);
                    else {
                        let cur = this.unwrap(this.lookup(node.left.name));
                        let newVal = this.applyBinaryOp(node.op.slice(0, -1), cur, rightVal);
                        this.assignVar(node.left.name, newVal);
                    }
                } else if (node.left.type === 'FieldAccess') {
                    // const-объект нельзя менять через .field
                    if (node.left.object.type === 'Ident') {
                        let owner = this.lookup(node.left.object.name);
                        if (owner && typeof owner === 'object' && owner.isConst)
                            throw new TypeError_Sk("1509", `Cannot modify constant '${node.left.object.name}'`);
                    }
                    let obj = this.unwrap(this.evaluate(node.left.object));
                    if (obj && typeof obj === 'object') {
                        let newVal = node.op === '='
                            ? rightVal
                            : this.applyBinaryOp(node.op.slice(0, -1), obj[node.left.property], rightVal);
                        obj[node.left.property] = newVal;
                    } else throw new TypeError_Sk("1546", "Cannot assign field of non-object");
                } else if (node.left.type === 'IndexAccess') {
                    if (node.left.object.type === 'Ident') {
                        let owner = this.lookup(node.left.object.name);
                        if (owner && typeof owner === 'object' && owner.isConst)
                            throw new TypeError_Sk("1509", `Cannot modify constant '${node.left.object.name}'`);
                    }
                    let obj = this.unwrap(this.evaluate(node.left.object));
                    let idx = this.unwrap(this.evaluate(node.left.index));
                    if (obj === null) throw new TypeError_Sk("1572", "Cannot index null");
                    if (node.op === '=') obj[idx] = rightVal;
                    else obj[idx] = this.applyBinaryOp(node.op.slice(0, -1), obj[idx], rightVal);
                }
                return null;
            }
            case 'If': {
                if (this.evaluate(node.cond)) {
                    this.pushScope(); this.evaluate(node.then); this.popScope();
                } else {
                    let matched = false;
                    for (let e of node.elsifs) {
                        if (this.evaluate(e.cond)) {
                            this.pushScope(); this.evaluate(e.body); this.popScope();
                            matched = true; break;
                        }
                    }
                    if (!matched && node.elseBlock) {
                        this.pushScope(); this.evaluate(node.elseBlock); this.popScope();
                    }
                }
                return null;
            }
            case 'While': {
                while (this.evaluate(node.cond)) {
                    this.pushScope();
                    try { this.evaluate(node.body); }
                    catch (e) {
                        if (e.type === 'BreakException') { this.popScope(); break; }
                        if (e.type === 'ContinueException') { this.popScope(); continue; }
                        this.popScope(); throw e;
                    }
                    this.popScope();
                }
                return null;
            }
            case 'DoWhile': {
                do {
                    this.pushScope();
                    try { this.evaluate(node.body); }
                    catch (e) {
                        if (e.type === 'BreakException') { this.popScope(); break; }
                        if (e.type === 'ContinueException') { this.popScope(); continue; }
                        this.popScope(); throw e;
                    }
                    this.popScope();
                } while (this.evaluate(node.cond));
                return null;
            }
            case 'Case': {
                let val = this.unwrap(this.evaluate(node.value));
                for (let b of node.branches) {
                    for (let p of b.patterns) {
                        let pv = this.unwrap(this.evaluate(p));
                        if (pv === val) {
                            this.pushScope();
                            try { this.evaluate(b.body); }
                            catch (e) {
                                if (e.type === 'BreakException') { this.popScope(); return null; }
                                this.popScope(); throw e;
                            }
                            this.popScope();
                            return null;
                        }
                    }
                }
                if (node.defaultBody) {
                    this.pushScope();
                    try { this.evaluate(node.defaultBody); }
                    catch (e) {
                        if (e.type === 'BreakException') { this.popScope(); return null; }
                        this.popScope(); throw e;
                    }
                    this.popScope();
                }
                return null;
            }
            case 'Try': {
                let handled = false;
                try {
                    this.pushScope(); this.evaluate(node.body); this.popScope();
                } catch (e) {
                    if (e.type === 'ThrowException') {
                        let errVal = e.value;
                        for (let c of node.catches) {
                            let matches = !c.typeName ||
                                (errVal && errVal.__typeName === c.typeName);
                            if (matches) {
                                this.pushScope();
                                if (c.varName) this.define(c.varName, {
                                    value: errVal,
                                    actualType: c.typeName || 'Error',
                                    declaredType: c.typeName || 'Error'
                                });
                                try { this.evaluate(c.body); this.popScope(); handled = true; }
                                catch (e2) {
                                    this.popScope();
                                    if (e2.type === 'ThrowException') { errVal = e2.value; continue; }
                                    throw e2;
                                }
                                break;
                            }
                        }
                        if (!handled) throw e;
                    } else throw e;
                }
                return null;
            }
            case 'Throw': {
                let v = this.evaluate(node.expr);
                let val = v && v.__isValueObj ? v.value : v;
                if (val === null || typeof val !== 'object')
                    throw new TypeError_Sk("1548", "Only error instances can be thrown");
                throw new ThrowException(val);
            }
            case 'Defer': this.deferStack.push(node.callExpr); return null;
            case 'Return': throw new ReturnException(node.expr ? this.evaluate(node.expr) : null);
            case 'Break': throw new BreakException();
            case 'Continue': throw new ContinueException();
            case 'ExpressionStatement': this.evaluate(node.expression); return null;

            case 'Number': {
                let numStr = node.value, isFloat = false;
                if (numStr.endsWith('f') || numStr.endsWith('F')) { isFloat = true; numStr = numStr.slice(0, -1); }
                let numVal;
                if (/^0x/i.test(numStr)) numVal = parseInt(numStr, 16);
                else if (/^0b/i.test(numStr)) numVal = parseInt(numStr.slice(2), 2);
                else if (/^0o/i.test(numStr)) numVal = parseInt(numStr.slice(2), 8);
                else numVal = Number(numStr);
                if (Number.isNaN(numVal)) throw new TypeError_Sk("1513");
                let numType = isFloat ? 'float' : (numStr.includes('.') ? 'double' : 'int');
                return this.wrap(numVal, numType);
            }
            case 'String': return this.wrap(node.value, 'string');
            case 'CharLiteral': return this.wrap(node.value, 'char');
            case 'Bool': return this.wrap(node.value, 'bool');
            case 'Null': return this.wrap(null, 'void');
            case 'NotReady': return this.wrap(NOTREADY, 'notready');
            case 'Ident': {
                let sym = this.lookup(node.name);
                if (sym && typeof sym === 'object' && 'value' in sym)
                    return this.wrap(sym.value, sym.actualType);
                return sym;
            }
            case 'Binary': {
                let leftRaw = this.evaluate(node.left);
                let rightRaw = this.evaluate(node.right);

                if (node.op === '==' || node.op === '!=') {
                    let lv = leftRaw && leftRaw.__isValueObj ? leftRaw.value : leftRaw;
                    let rv = rightRaw && rightRaw.__isValueObj ? rightRaw.value : rightRaw;
                    if (lv === NOTREADY || rv === NOTREADY) return this.wrap(NOTREADY, 'notready');
                }

                let l = this.unwrap(leftRaw);
                let r = this.unwrap(rightRaw);

                if ((l === NOTREADY || r === NOTREADY) &&
                    !['==', '!=', '&&', '||'].includes(node.op)) {
                    throw new TypeError_Sk("0657", `Cannot use 'notready' in '${node.op}'`);
                }

                return this.wrap(this.applyBinaryOp(node.op, l, r));
            }
            case 'Unary': {
                let v = this.unwrap(this.evaluate(node.expr));
                if (v === NOTREADY)
                    throw new TypeError_Sk("0657", `Cannot apply unary '${node.op}' to 'notready'`);
                if (v === null && node.op !== '!' && node.op !== '$') {
                    throw new TypeError_Sk(node.op === '!' ? "1555" : "1553", `Cannot apply unary '${node.op}' to null`);
                }
                switch (node.op) {
                    case '!': return this.wrap(!v, 'bool');
                    case '-':
                        if (typeof v !== 'number') throw new TypeError_Sk("1527");
                        return this.wrap(-v);
                    case '+':
                        if (typeof v !== 'number') throw new TypeError_Sk("1527");
                        return this.wrap(+v);
                    case '$': return this.wrap(String(v), 'string');
                    case 'NOT':
                        if (typeof v !== 'number') throw new TypeError_Sk("1511");
                        return this.wrap(~v, 'int');
                }
                return this.wrap(null);
            }
            case 'Ternary': {
                return this.evaluate(node.cond) ? this.evaluate(node.then) : this.evaluate(node.else);
            }
            case 'FormatExpr': {
                let v = this.unwrap(this.evaluate(node.expr));
                if (v === NOTREADY) throw new TypeError_Sk("0659");
                if (v === null) throw new TypeError_Sk("1553", "Cannot format null");
                if (node.mode === 'Nf') {
                    if (typeof v !== 'number') throw new TypeError_Sk("0626");
                    return this.wrap(v.toFixed(node.N), 'string');
                }
                let s = String(v);
                while (node.trimSet && s.length > 0 && node.trimSet.includes(s[s.length - 1])) s = s.slice(0, -1);
                return this.wrap(s, 'string');
            }
            case 'ArrayLiteral': {
                let vals = node.elements.map(e => {
                    let raw = this.evaluate(e);
                    let v = raw && raw.__isValueObj ? raw.value : raw;
                    if (v === NOTREADY) throw new TypeError_Sk("0660");
                    return materialize(v);
                });
                return this.wrap(vals, 'arr');
            }
            case 'DictLiteral': {
                let obj = {};
                for (let el of node.elements) {
                    let raw = this.evaluate(el.value);
                    let v = raw && raw.__isValueObj ? raw.value : raw;
                    if (v === NOTREADY) throw new TypeError_Sk("0661");
                    obj[el.key] = materialize(v);
                }
                return this.wrap(obj, 'dict');
            }
            case 'ErrorInstance': {
                let decl = this.errorTypes[node.typeName];
                if (!decl) throw new TypeError_Sk("1560", `Unknown error type '${node.typeName}'`);
                let obj = { __typeName: node.typeName };
                for (let k in node.fields) obj[k] = this.unwrap(this.evaluate(node.fields[k]));
                for (let f of decl.fields) {
                    if (!(f.name in obj)) {
                        if (f.defaultValue) obj[f.name] = this.unwrap(this.evaluate(f.defaultValue));
                        else throw new TypeError_Sk("1551", `Missing field '${f.name}' in ${node.typeName}`);
                    }
                }
                return this.wrap(obj, node.typeName);
            }
            case 'IndexAccess': {
                let obj = this.unwrap(this.evaluate(node.object));
                let idx = this.unwrap(this.evaluate(node.index));
                if (obj === null) throw new TypeError_Sk("1572", "Cannot index null");
                return this.wrap(obj[idx]);
            }
            case 'FieldAccess': {
                let obj = this.unwrap(this.evaluate(node.object));
                if (obj && typeof obj === 'object') return this.wrap(obj[node.property]);
                return this.wrap(undefined);
            }
            case 'Postfix': {
                let target = node.target;
                let old = this.unwrap(this.evaluate(target));
                if (typeof old !== 'number') throw new TypeError_Sk("1564");
                let newVal = node.op === '++' ? old + 1 : old - 1;
                if (target.type === 'Ident') this.assignVar(target.name, newVal);
                else if (target.type === 'FieldAccess') {
                    let obj = this.unwrap(this.evaluate(target.object));
                    obj[target.property] = newVal;
                } else if (target.type === 'IndexAccess') {
                    let obj = this.unwrap(this.evaluate(target.object));
                    let idx = this.unwrap(this.evaluate(target.index));
                    obj[idx] = newVal;
                }
                return this.wrap(old);
            }
            case 'AwaitExpr': {
                let v = this.evaluate(node.expr);
                let inner = v && v.__isValueObj ? v.value : v;
                if (inner === NOTREADY) return this.wrap(null, 'void');
                return v;
            }
            case 'TypeOf': {
                let raw = this.evaluate(node.expr);
                if (raw && raw.__isValueObj) return this.wrap(raw.actualType, 'string');
                return this.wrap(this.getRuntimeType(raw), 'string');
            }
            case 'Call': return this.evalCall(node);
        }
        return null;
    }

    evalCall(node) {
        if (node.callee.type === 'FieldAccess') {
            let objName = node.callee.object.name;
            let method = node.callee.property;
            if (objName === 'io' || this.imports[objName]) {
                let args = node.args.map(a => this.evaluate(a));
                if (method === 'sendln') {
                    let p = this.unwrap(args[0]);
                    if (typeof p === 'object' && p !== null) p = JSON.stringify(p);
                    this.output += "< " + (p !== undefined && p !== null ? p : "") + "\n";
                    return null;
                }
                if (method === 'sendf') {
                    let p = this.unwrap(args[0]);
                    if (typeof p === 'object' && p !== null) p = JSON.stringify(p);
                    this.output += "< " + (p !== undefined && p !== null ? p : "");
                    return null;
                }
            }
            let obj = this.unwrap(this.evaluate(node.callee.object));
            if (obj && typeof obj === 'object' && typeof obj[method] === 'function') {
                let args = node.args.map(a => this.unwrap(this.evaluate(a)));
                return this.wrap(obj[method](...args));
            }
        }

        if (node.callee.type === 'Ident') {
            let name = node.callee.name;
            let getVal = (n) => {
                let raw = this.evaluate(n);
                let v = raw && raw.__isValueObj ? raw.value : raw;
                if (v === NOTREADY) throw new TypeError_Sk("0658", `Cannot use 'notready' in '${name}'`);
                return materialize(v);
            };
            if (name === 'type') {
                let raw = this.evaluate(node.args[0]);
                if (raw && raw.__isValueObj) return this.wrap(raw.actualType, 'string');
                return this.wrap(this.getRuntimeType(raw), 'string');
            }
            if (name === 'detruncate') {
                let arg = node.args[0];
                if (arg && arg.type === 'Ident') {
                    let sym = this.lookup(arg.name);
                    if (sym && 'declaredType' in sym) {
                        let dt = sym.declaredType;
                        if (typeof dt === 'object' && dt.kind === 'T')
                            return this.wrap(`T<${dt.allowed.join(',')}>`, 'string');
                        return this.wrap(dt, 'string');
                    }
                }
                return this.wrap('unknown', 'string');
            }
            if (name === 'to_int') {
                let v = getVal(node.args[0]);
                if (v === null) throw new TypeError_Sk("1553", "to_int(null) is not allowed");
                let n = parseInt(v, 10);
                if (isNaN(n)) throw new TypeError_Sk("1513");
                return this.wrap(n, 'int');
            }
            if (name === 'to_float' || name === 'to_double') {
                let v = getVal(node.args[0]);
                if (v === null) throw new TypeError_Sk("1553", `${name}(null) is not allowed`);
                let n = parseFloat(v);
                if (isNaN(n)) throw new TypeError_Sk("1513");
                return this.wrap(n, name === 'to_float' ? 'float' : 'double');
            }
            if (name === 'to_bool') return this.wrap(Boolean(getVal(node.args[0])), 'bool');
            if (name === 'to_string') {
                let v = getVal(node.args[0]);
                if (v === null) throw new TypeError_Sk("1553", "to_string(null) is not allowed");
                return this.wrap(String(v), 'string');
            }
            if (name === 'to_char') {
                let s = String(getVal(node.args[0]));
                return this.wrap(s.length ? s.charCodeAt(0) : 0, 'char');
            }
            if (name === 'to_chars') {
                let s = String(getVal(node.args[0]));
                return this.wrap(s.split('').map(c => c.charCodeAt(0)), 'arr');
            }
            if (name === 'to_arr') {
                let v = getVal(node.args[0]);
                return this.wrap(Array.isArray(v) ? v : [v], 'arr');
            }
            if (name === 'getConfig') {
                return this.wrap({
                    app_name: "Skorpion Playground",
                    version: "v2026.11-b01",
                    theme: "dark",
                    debug_mode: true
                }, 'dict');
            }
            if (name === 'getConfigField') {
                let fld = getVal(node.args[0]);
                let cfg = { app_name: "Skorpion Playground", version: "v2026.11-b01", theme: "dark", debug_mode: true };
                return this.wrap(cfg[fld] !== undefined ? String(cfg[fld]) : "", 'string');
            }
        }

        if (node.callee.type === 'Ident' && this.imports['global_io']) {
            let method = node.callee.name;
            if (method === 'sendln' || method === 'sendf') {
                let args = node.args.map(a => this.unwrap(this.evaluate(a)));
                if (method === 'sendln') {
                    let p = args[0];
                    if (typeof p === 'object' && p !== null) p = JSON.stringify(p);
                    this.output += "< " + (p !== undefined && p !== null ? p : "") + "\n";
                } else {
                    let p = args[0];
                    if (typeof p === 'object' && p !== null) p = JSON.stringify(p);
                    this.output += "< " + (p !== undefined && p !== null ? p : "");
                }
                return null;
            }
        }

        let calleeName = node.callee.type === 'Ident' ? node.callee.name : node.callee.property;
        let fnSym = this.lookup(calleeName);
        if (fnSym && fnSym.kind === 'function') {
            let args = node.args.map(a => this.evaluate(a));
            let res = this.callFunction(fnSym.node, args);
            if (fnSym.node.isAsync) return this.wrap(NOTREADY, 'notready');
            return this.wrap(res);
        }
        throw new TypeError_Sk("1539", `Not a function: ${calleeName}`);
    }

    applyBinaryOp(op, l, r) {
        if (op !== '==' && op !== '!=' && op !== '&&' && op !== '||') {
            if (l === null || r === null)
                throw new TypeError_Sk("1553", `Cannot apply operator '${op}' to null value`);
        }
        if ((typeof l === 'number' && Number.isNaN(l)) ||
            (typeof r === 'number' && Number.isNaN(r)))
            throw new TypeError_Sk("1513");

        switch (op) {
            case '+':
                if (typeof l === 'string' || typeof r === 'string') return String(l) + String(r);
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", `'+' expects numbers or strings`);
                return l + r;
            case '-':
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", `'-' expects numbers`);
                return l - r;
            case '*':
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", `'*' expects numbers`);
                return l * r;
            case '/':
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", `'/' expects numbers`);
                if (r === 0) throw new TypeError_Sk("1541", "Division by zero");
                return l / r;
            case '%':
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", `'%' expects numbers`);
                if (r === 0) throw new TypeError_Sk("1541", "Modulo by zero");
                return l % r;
            case '**':
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", `'**' expects numbers`);
                return l ** r;
            case '==': return l == r;
            case '!=': return l != r;
            case '<':
                if (typeof l !== typeof r) throw new TypeError_Sk("1512", `'<' on incompatible types`);
                return l < r;
            case '>':
                if (typeof l !== typeof r) throw new TypeError_Sk("1512", `'>' on incompatible types`);
                return l > r;
            case '<=':
                if (typeof l !== typeof r) throw new TypeError_Sk("1512", `'<=' on incompatible types`);
                return l <= r;
            case '>=':
                if (typeof l !== typeof r) throw new TypeError_Sk("1512", `'>=' on incompatible types`);
                return l >= r;
            case '&&': return l && r;
            case '||': return l || r;
            case 'AND':
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", "AND expects numbers");
                return l & r;
            case 'OR':
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", "OR expects numbers");
                return l | r;
            case 'XOR':
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", "XOR expects numbers");
                return l ^ r;
            case 'NAND':
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", "NAND expects numbers");
                return ~(l & r);
            case '<<':
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", "'<<' expects numbers");
                return l << r;
            case '>>':
                if (typeof l !== 'number' || typeof r !== 'number')
                    throw new TypeError_Sk("1511", "'>>' expects numbers");
                return l >> r;
        }
        throw new TypeError_Sk("1511", `Unknown operator ${op}`);
    }
}

// ============================================================================
// 6. RUNNER
// ============================================================================

window.runSkorpion = function (sourceCode) {
    const reporter = new ErrorReporter(sourceCode, "playground.sk");
    
    // 1. Базовый заголовок
    let result = `\x1b[90mMiceShell v1.0.0 (Skorpion Edition)\x1b[0m\n> skorpion build\n< Building...\n`;

    try {
        const lexer = new Lexer(sourceCode, reporter);
        const parser = new Parser(lexer, reporter);
        const ast = parser.parse();

        const sema = new SemanticAnalyzer(ast, reporter);
        if (!reporter.hasErrors()) {
            sema.analyze();
        }

        // 2. Вывод всех диагностик (варнингов и ошибок), если они есть
        if (reporter.warnings.length > 0 || reporter.hasErrors()) {
            let rep = reporter.getReport().trimEnd();
            // Префикс "< " для каждой строки
            result += "< " + rep.replace(/\n/g, '\n< ') + "\n";
        }

        // 3. Если есть ошибки — стоп, интерпретатор не запускаем
        if (reporter.hasErrors()) {
            return result;
        }

        // 4. Ошибок нет — запускаем
        result += `< Done!\n> run "./bin/playground"\n`;
        
        const interpreter = new Interpreter(reporter);
        let runOutput = interpreter.run(ast);
        result += runOutput;

        return result;

    } catch (e) {
        // На случай если упало что-то в самом раннере
        let rep = `\x1b[31mInternal Compiler Error: ${e.message}\n${e.stack}\x1b[0m`;
        result += "< " + rep.replace(/\n/g, '\n< ') + "\n";
        return result;
    }
};