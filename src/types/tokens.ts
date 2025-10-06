export type TokenType = "KEYWORD" | "IDENTIFIER" | "STRING" | "NUMBER" | "BOOLEAN" | "OPERATOR";

export interface Token {
    type: TokenType;
    value: string | number | boolean;
}