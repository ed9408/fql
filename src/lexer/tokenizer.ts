import type { Token } from "../types/tokens";

/**
 * Tokenizer
 *
 * A simple, stateful lexer that converts a single-line query string into an array of tokens.
 *
 * Supported token categories:
 * - KEYWORD: reserved words (case-insensitive) mapped to their uppercase form. Default set: GET, FROM, WHERE, AND, OR.
 * - IDENTIFIER: alphanumeric and underscore names that are not recognized as keywords or booleans.
 * - BOOLEAN: case-insensitive boolean literals ("TRUE", "FALSE") returned as native boolean values.
 * - NUMBER: numeric literals that may include decimal separators (dot or comma). Returned as numeric values.
 * - STRING: double-quoted string literals (supports characters inside quotes; does not perform escape processing).
 * - OPERATOR: single- or two-character operator tokens matched by the operator pattern.
 *
 * Behavior and rules:
 * - Whitespace (as matched by the internal space pattern) is skipped and not emitted as tokens.
 * - Keywords and boolean literals are matched case-insensitively; keywords are normalized to uppercase in the token value.
 * - Identifiers may contain letters, digits, and underscores.
 * - Numbers are parsed by consuming consecutive digits and decimal separators ('.' or ',') and then converted to Number.
 *   Note: the implementation advances once more after consuming the numeric characters to skip a separator.
 * - Strings must be delimited by double quotes ("). Characters inside the quotes are emitted as the STRING token value.
 * - Operators are recognized via an operator regular expression and returned as OPERATOR tokens. Single-character
 *   operators are returned as-is; when followed immediately by a non-whitespace character, a two-character operator
 *   token is constructed from the current and next character.
 *
 * Public API:
 * - constructor(input: string): create a Tokenizer for the given input string.
 * - tokenize(): Token[] — lexes the entire input and returns the resulting token array.
 *
 * Error conditions:
 * - tokenize() throws an Error when an unexpected/invalid character is encountered that does not match any
 *   recognized category (whitespace, string quote, operator, identifier/keyword, or number).
 * - Unterminated string literals or other malformed inputs may produce an error or undefined behavior depending on
 *   the exact input; callers should ensure inputs are well-formed or handle exceptions thrown by tokenize().
 *
 * Example:
 * - Input:  GET users FROM "db" WHERE age > 30 AND active = TRUE
 * - Output: ```[
 *     { type: "KEYWORD", value: "GET" },
 *     { type: "IDENTIFIER", value: "users" },
 *     { type: "KEYWORD", value: "FROM" },
 *     { type: "STRING", value: "db" },
 *     { type: "KEYWORD", value: "WHERE" },
 *     { type: "IDENTIFIER", value: "age" },
 *     { type: "OPERATOR", value: ">" },
 *     { type: "NUMBER", value: 30 },
 *     { type: "KEYWORD", value: "AND" },
 *     { type: "IDENTIFIER", value: "active" },
 *     { type: "OPERATOR", value: "=" },
 *     { type: "BOOLEAN", value: true }
 *   ]```
 *
 * Notes:
 * - This class is intentionally minimal and synchronous. It does not perform escape-sequence decoding inside strings,
 *   locale-aware number parsing, or advanced operator/token disambiguation. Extend or validate tokens as needed for
 *   downstream parsing stages.
 */
export class Tokenizer {
    private input: string;
    private position: number = 0;
    private tokens: Token[] = [];
    private keywords: string[] = [
        "GET", "FROM", "WHERE",
        "AND", "OR"
    ];
    private booleans: string[] = ["TRUE", "FALSE"];
    private operatorPattern = /(,|=|<|>|!|\*)/;
    private spacePattern = /\s/;
    private keywordIdentifierPattern = /[a-zA-Z_]/;
    private numberPattern = /[0-9]/;

    constructor(input: string) {
        this.input = input;
    }

    /**
     * Tokenizes the input string into an array of `Token` objects.
     *
     * Iterates through the input, recognizing and extracting tokens such as strings,
     * operators, keywords/identifiers, and numbers. Whitespace is skipped. Throws an error
     * if an invalid character is encountered.
     *
     * @returns {Token[]} An array of tokens parsed from the input.
     * @throws {Error} If an invalid character is found in the input.
     */
    public tokenize(): Token[] {
        while (this.position < this.input.length) {
            const char = this.peek();

            if (this.spacePattern.test(char)) {
                this.advance();
                continue;
            }

            if (char === '"') {
                this.tokens.push(this.readString());
                continue;
            }

            if (this.operatorPattern.test(char)) {
                this.tokens.push(this.readOperator());
                continue;
            }

            if (this.keywordIdentifierPattern.test(char)) {
                this.tokens.push(this.readWord());
                continue;
            }

            if (this.numberPattern.test(char)) {
                this.tokens.push(this.readNumber());
                continue;
            }

            throw new Error(`Invalid character ${char} in the position ${this.position}`);
        }

        return this.tokens;
    }

    /**
     * Reads a numeric token from the input stream, including digits and decimal separators.
     * Advances the position while the next character matches the number pattern or is a dot/comma.
     * After reading, advances once more to skip the separator.
     * Returns a token of type "NUMBER" with the parsed numeric value.
     *
     * @returns {Token} The token representing the parsed number.
     */
    private readNumber(): Token {
        let value = '';

        while (
            this.position < this.input.length && 
            (
                this.numberPattern.test(this.peek()) ||
                /(\.|,)/.test(this.peek())
            )
        ) {
            value += this.advance();
        }

        this.advance();

        return { type: "NUMBER", value: Number(value) }
    }

    /**
     * Reads an operator token from the input stream.
     * Advances the current position and checks if the next character is whitespace.
     * If so, returns a single-character operator token.
     * Otherwise, advances again and returns a two-character operator token.
     *
     * @returns {Token} The operator token read from the input.
     */
    private readOperator(): Token {
        const char = this.advance();
        const nextChar = this.peek();

        if (/\s/.test(nextChar)) {
            return {
                type: "OPERATOR",
                value: char
            }
        }

        this.advance();
        
        return {
            type: "OPERATOR",
            value: `${char}${nextChar}`
        }
    }

    /**
     * Reads a string token from the input, assuming the current position is at the opening quote.
     * Advances past the opening quote, collects all characters until the closing quote,
     * and then advances past the closing quote.
     *
     * @returns {Token} A token object representing the parsed string.
     */
    private readString(): Token {
        let value = '';

        this.advance();

        while (this.position < this.input.length && this.peek() !== '"') {
            value += this.advance();
        }

        this.advance();

        return {
            type: "STRING",
            value
        };
    }

    /**
     * Reads a word token from the input stream, starting at the current position.
     * The word consists of alphanumeric characters and underscores.
     * 
     * - If the word matches a keyword (case-insensitive), returns a token of type "KEYWORD" with the uppercase value.
     * - If the word matches a boolean value (case-insensitive), returns a token of type "BOOLEAN" with a boolean value.
     * - Otherwise, returns a token of type "IDENTIFIER" with the original value.
     *
     * @returns {Token} The parsed token object representing a keyword, boolean, or identifier.
     */
    private readWord(): Token {
        let value = '';
        const pattern = /[a-zA-Z0-9_]/;

        while (this.position < this.input.length && pattern.test(this.peek())) {
            value += this.advance();
        }

        if (this.keywords.includes(value.toLocaleUpperCase())) {
            return { type: "KEYWORD", value: value.toLocaleUpperCase() };
        } 
        
        if (this.booleans.includes(value.toLocaleUpperCase())) {
            const normalized = value.toLocaleLowerCase();

            return { type: "BOOLEAN", value: normalized === 'true' };
        }

        return { type: "IDENTIFIER", value };
    }

    /**
     * Returns the character at the current position in the input string without advancing the position.
     * 
     * @returns {string} The character at the current position.
     */
    private peek(): string {
        return this.input[this.position]!;
    }

    /**
     * Advances the current position in the input string and returns the character at the previous position.
     *
     * @returns {string} The character at the current position before advancing.
     */
    private advance(): string {
        return this.input[this.position++]!;
    }
}