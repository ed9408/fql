import type { ExecutionNode } from '../types/execution';
import type { BinaryExpressionNode, ExpressionNode, IdentifierNode, LiteralNode, QueryNode } from '../types/ast';
import { FilterNode } from '../executor/filter-node';
import { ProjectionNode } from '../executor/projection-node';
import { ScanNode } from '../executor/scan-node';

export class PlanBuilder {
    private ast: QueryNode;

    constructor(ast: QueryNode) {
        this.ast = ast;
    }

    public build(): ExecutionNode {
        let plan: ExecutionNode = new ScanNode(this.ast.source);
        let fields = this.ast.fields;

        if (this.ast.where) {
            const predicate = (row: any) => this.evaluateExpression(this.ast.where!, row);
            plan = new FilterNode(plan, predicate);
        }

        if (fields.length === 1 && fields[0] === '*') {
            const sample = JSON.parse(require('node:fs').readFileSync(this.ast.source, 'utf-8'));
            fields = Object.keys(sample[0]);
        }

        plan = new ProjectionNode(plan, fields);

        return plan;
    }

    private evaluateExpression(expression: ExpressionNode, row: any): any {
        if (expression.type === 'IDENTIFIER') {
            return row[(expression as IdentifierNode).name];
        }

        if (expression.type === 'LITERAL') {
            return (expression as LiteralNode).value;
        }

        if (expression.type === 'BINARY') {
            const bin = expression as BinaryExpressionNode;
            const left = this.evaluateExpression(bin.left, row);
            const right = this.evaluateExpression(bin.right, row);

            switch (bin.operator.toUpperCase()) {
                case '=':
                    return left === right;

                case '!=':
                    return left !== right;

                case '>':
                    return left > right;

                case '>=':
                    return left >= right;

                case '<':
                    return left < right;

                case '<=':
                    return left <= right;

                case 'AND':
                    return Boolean(left) && Boolean(right);

                case 'OR':
                    return Boolean(left) || Boolean(right);

                default:
                    throw new Error(`Unsupported operator: ${bin.operator}`);
            }
        }

        throw new Error(`Invalid expression: ${JSON.stringify(expression)}`);
    }
}