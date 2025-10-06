import { SemanticError } from '../errors/semanticError';
import type { BinaryExpressionNode, ExpressionNode, IdentifierNode, LiteralNode, QueryNode } from '../types/ast';

/**
 * Performs semantic analysis on query AST nodes to validate their correctness against a schema.
 * 
 * The analyzer checks that:
 * - All referenced fields exist in the schema
 * - Expressions use operators with compatible types
 * - Comparison operations compare values of the same type
 * - Range operators are used only with numbers or strings
 * - Logical operators are used only with boolean values
 * 
 * @class
 * @param schema - A record mapping field names to their types ('number', 'boolean', or 'string')
 * 
 * @example
 * ```typescript
 * const schema = {
 *   id: 'number',
 *   name: 'string',
 *   active: 'boolean'
 * };
 * const analyzer = new SemanticAnalyzer(schema);
 * ```
 * 
 * @throws {SemanticError} When semantic validation fails due to:
 * - Non-existent fields
 * - Type mismatches
 * - Invalid operator usage
 * - Malformed expressions
 */
export class SemanticAnalyzer {
    private schema: Record<string, string>;
    private equalityOperators: string[] = ['=', '!='];
    private rangeOperators: string[] = ['<', '<=', '>', '>=',];
    private logicalOperators: string[] = ['AND', 'OR'];

    constructor(schema: Record<string, string>) {
        this.schema = schema;
    }

    /**
     * Analyzes a query AST node for semantic correctness against the schema.
     * 
     * @param ast - The query AST node to analyze
     * @throws {SemanticError} When a field doesn't exist in the schema
     * @throws {SemanticError} When the where clause contains semantic errors
     */
    public analyze(ast: QueryNode): void {
        for (const field of ast.fields) {
            if (field === '*') continue;

            if (!(field in this.schema)) {
                throw new SemanticError(`The ${field} field doesn't exists in the schema`);
            }
        }

        if (ast.where) {
            this.checkExpression(ast.where);
        }
    }

    /**
     * Performs semantic analysis on an expression node to determine its type and validate operations.
     * 
     * @param expression - The expression node to analyze
     * @returns The type of the expression ('number', 'boolean', or 'string')
     * @throws {SemanticError} When:
     * - An identifier doesn't exist in the schema
     * - Types don't match in equality comparisons 
     * - Range operators are used with incompatible types
     * - Logical operators are used with non-boolean values
     * - An unknown operator is encountered
     * - An invalid expression is provided
     */
    private checkExpression(expression: ExpressionNode): string {
        if (expression.type === 'IDENTIFIER') {
            const name = (expression as IdentifierNode).name;

            if (!(name in this.schema)) {
                throw new SemanticError(`The ${name} field doesn't exists in the schema`);
            }

            return this.schema[name] as string;
        }

        if (expression.type === 'LITERAL') {
            const value = (expression as LiteralNode).value;

            if (typeof value === 'number') return 'number';
            if (typeof value === 'boolean') return 'boolean';

            return 'string';
        }

        if (expression.type === 'BINARY') {
            const bin = expression as BinaryExpressionNode;
            const leftType = this.checkExpression(bin.left);
            const rightType = this.checkExpression(bin.right);

            if (this.equalityOperators.includes(bin.operator)) {
                if (leftType !== rightType) {
                    throw new SemanticError(`Invalid comparation: ${leftType} with ${rightType}`);
                }
                
                return 'boolean';
            }

            if (this.rangeOperators.includes(bin.operator)) {
                if (!((leftType === 'number' && rightType === 'number') || (leftType === 'string' && rightType === 'string'))) {
                    throw new SemanticError(`The ${bin.operator} operator only can be used with numbers`);
                }

                return 'boolean';
            }

            if (this.logicalOperators.includes(bin.operator)) {
                if (leftType !== 'boolean' || rightType !== 'boolean') {
                    throw new SemanticError(`The ${bin.operator} only can be used with booleans`);
                }

                return 'boolean';
            }

            throw new SemanticError(`Unknown operator: ${bin.operator}`);
        }

        throw new SemanticError(`Invalid expression: ${JSON.stringify(expression)}`);
    }
}