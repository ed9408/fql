import type { BinaryExpressionNode, ExpressionNode, QueryNode } from '../types/ast';
import type { Token } from '../types/tokens';

/**
 * A parser that processes tokens to generate an Abstract Syntax Tree (AST) for SQL-like queries.
 * The parser implements a recursive descent parsing strategy to handle SQL-like query syntax.
 * 
 * The parser expects queries in the following format:
 * ```
 * GET fields FROM source [WHERE condition]
 * ```
 * 
 * @example
 * const tokens = tokenizer.tokenize('GET name, age FROM "users" WHERE age > 18');
 * const parser = new Parser(tokens);
 * const ast = parser.parseQuery();
 * 
 * @example
 * // Simple query without WHERE clause
 * const tokens = tokenizer.tokenize('GET * FROM "products"');
 * const parser = new Parser(tokens);
 * const ast = parser.parseQuery();
 * 
 * @throws {Error} When encountering invalid token sequences or unexpected tokens
 */
export class Parser {
    private tokens: Token[];
    private position: number = 0;

    constructor(tokens: Token[]) {
        this.tokens = tokens;
    }

    /**
     * Parses a SQL-like query string into a QueryNode structure.
     * The expected format is: GET fields FROM source [WHERE condition]
     * 
     * @returns {QueryNode} An object containing:
     *   - type: Always 'QUERY'
     *   - fields: Array of field names to retrieve (or ['*'] for all fields)
     *   - source: The data source identifier
     *   - where: Optional expression node representing the WHERE condition
     * 
     * @throws {Error} If the query syntax is invalid or required tokens are missing
     * 
     * @example
     * // Valid queries:
     * // GET * FROM "table"
     * // GET field1, field2 FROM "table"
     * // GET field FROM "table" WHERE field = value
     */
    public parseQuery(): QueryNode {
        this.expect('KEYWORD', 'GET');

        const fields: string[] = [];

        if (this.match('OPERATOR', '*')) {
            fields.push(this.advance().value as string);
        } else {
            fields.push(this.expect('IDENTIFIER').value as string);

            while (this.match('OPERATOR', ',')) {
                this.advance();
                fields.push(this.expect('IDENTIFIER').value as string);
            }
        }

        this.expect('KEYWORD', 'FROM');

        const source = this.expect('STRING').value as string;

        let where: ExpressionNode | undefined;

        if (this.match('KEYWORD', 'WHERE')) {
            this.advance();
            where = this.parseExpression();
        }

        return {
            type: 'QUERY',
            fields,
            source,
            where
        };
    }

    /**
     * Parses an expression based on operator precedence.
     * This method handles binary expressions by parsing the left-hand side first,
     * then continuously processes any following operators and their right-hand operands
     * in a left-to-right manner.
     * 
     * The method supports:
     * - Standard operators
     * - Logical AND
     * - Logical OR
     * 
     * @returns {ExpressionNode} An AST node representing the parsed expression
     * @private
     */
    private parseExpression(): ExpressionNode {
        let left = this.parsePrimary();

        while (this.match('OPERATOR') || this.match('KEYWORD', 'AND') || this.match('KEYWORD', 'OR')) {
            const operator = this.advance().value;
            const right = this.parsePrimary();

            left = {
                type: 'BINARY',
                left,
                operator,
                right
            } as BinaryExpressionNode;
        }

        return left;
    }

    /**
     * Parses a primary expression from the token stream.
     * Primary expressions include identifiers, literals (strings, numbers, booleans),
     * and binary expressions where the left operand is an identifier.
     * 
     * @returns {ExpressionNode} The parsed expression node
     * @throws {Error} When an unexpected token is encountered
     * 
     * Examples of valid primary expressions:
     * - Identifiers: foo, bar
     * - Literals: "string", 123, true
     * - Binary expressions: foo = 123
     */
    private parsePrimary(): ExpressionNode {
        const token = this.advance();

        if (token.type === 'IDENTIFIER') {

            if (this.match('OPERATOR')) {
                const operator = this.advance().value;
                const right = this.parsePrimary();

                return {
                    type: 'BINARY',
                    left: { type: 'IDENTIFIER', name: token.value },
                    operator,
                    right
                } as BinaryExpressionNode;
            }

            return { type: 'IDENTIFIER', name: token.value } as ExpressionNode;
        }

        if (token.type === 'STRING' || token.type === 'NUMBER' || token.type === 'BOOLEAN') {
            return { type: 'LITERAL', value: token.value } as ExpressionNode;
        }

        throw new Error(`Unexpected token: ${token.type} (${token.value})`);
    }

    /**
     * Checks if the current token matches the specified type and optional value.
     * 
     * @param type - The token type to match against
     * @param value - Optional value to match against (case-insensitive)
     * @returns True if the current token matches both type and value (if provided), false otherwise
     */
    private match(type: string, value?: string): boolean {
        const token = this.tokens[this.position];

        if (!token) return false;
        if (token.type !== type) return false;
        if (value && token.value.toString().toUpperCase() !== value.toUpperCase()) return false;

        return true;
    }

    /**
     * Validates and consumes the next token based on expected type and optional value.
     * @param type - The expected token type to match
     * @param value - Optional value to match against the token's value (case-insensitive)
     * @returns The consumed token if validation passes
     * @throws {Error} If token type doesn't match expected type
     * @throws {Error} If optional value is provided and doesn't match token's value
     */
    private expect(type: string, value?: string): Token {
        const token = this.advance();

        if (token.type !== type) {
            throw new Error(`Expected token ${type} but ${token.type} found instead`);
        }

        if (value && token.value.toString().toUpperCase() !== value.toUpperCase()) {
            throw new Error(`Expected value ${value} but ${token.value} found instead`);
        }

        return token;
    }

    /**
     * Advances the parser position to the next token and returns the current token.
     * @returns {Token} The current token before advancing.
     */
    private advance(): Token {
        return this.tokens[this.position++]!;
    }
}