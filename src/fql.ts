import { PlanBuilder, SemanticAnalyzer } from "./analyzer/index.js";
import { Tokenizer } from "./lexer/index.js";
import { Parser } from "./parser/index.js";

export class FQL {
    private _schema: Record<string, string>;

    constructor(schema: Record<string, string>) {
        this._schema = schema;
    }

    public set schema(v: Record<string, string>) {
        this._schema = v;
    }

    public async execute(query: string) {
        const tokens = new Tokenizer(query).tokenize();
        const ast = new Parser(tokens).parseQuery();
        const analyzer = new SemanticAnalyzer(this._schema);

        analyzer.analyze(ast);

        const planBuilder = new PlanBuilder(ast);
        const plan = planBuilder.build();

        return plan.execute();
    }
}