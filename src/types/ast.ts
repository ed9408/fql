// Base AST Node
export interface ASTNode { }

// Expression Nodes
export interface ExpressionNode extends ASTNode {
    type: string;
}

export interface BinaryExpressionNode extends ExpressionNode {
    type: 'BINARY';
    left: ExpressionNode;
    operator: string;
    right: ExpressionNode;
}

export interface IdentifierNode extends ExpressionNode {
    type: 'IDENTIFIER';
    name: string;
}

export interface LiteralNode extends ExpressionNode {
    type: 'LITERAL';
    value: string | number | boolean;
}

// Query Node
export interface QueryNode extends ASTNode {
    type: 'QUERY';
    fields: string[];
    source: string;
    where?: ExpressionNode;
}