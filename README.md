# FQL - File Query Language

A SQL-like query language for JSON files with TypeScript support.

## Features

- **Lexical Analysis**: Tokenizer with support for keywords, identifiers, operators, strings, numbers, and booleans
- **Parsing**: Recursive descent parser that generates an Abstract Syntax Tree (AST)
- **Semantic Analysis**: Type checking and validation against schema
- **Execution**: Query execution engine with filtering and projection capabilities
- **TypeScript**: Full TypeScript support with comprehensive type definitions

## Project Structure

```
src/
├── lexer/           # Tokenization and lexical analysis
│   ├── tokenizer.ts
│   └── index.ts
├── parser/          # Parsing and AST generation
│   ├── parser.ts
│   └── index.ts
├── analyzer/        # Semantic analysis and query planning
│   ├── semantic.ts
│   ├── plan-builder.ts
│   └── index.ts
├── executor/        # Query execution nodes
│   ├── scan-node.ts
│   ├── filter-node.ts
│   ├── projection-node.ts
│   └── index.ts
├── types/           # TypeScript type definitions
│   ├── tokens.ts
│   ├── ast.ts
│   ├── execution.ts
│   └── index.ts
├── errors/          # Custom error classes
│   └── semanticError.ts
└── index.ts         # Main exports

test-data/           # Test JSON files
tests/               # Test files (structure ready)
```

## Installation

```bash
bun install
```

## Usage

### Basic Query

```typescript
import { Tokenizer, Parser, SemanticAnalyzer, PlanBuilder } from './src';

const query = 'GET * FROM "data.json" WHERE age > 18';

const tokenizer = new Tokenizer(query);
const tokens = tokenizer.tokenize();

const parser = new Parser(tokens);
const ast = parser.parseQuery();

const schema = { age: 'number', name: 'string' };
const analyzer = new SemanticAnalyzer(schema);
analyzer.analyze(ast);

const planBuilder = new PlanBuilder(ast);
const plan = planBuilder.build();

const result = await plan.execute();
console.log(result);
```

### Supported Query Syntax

```sql
GET field1, field2 FROM "file.json"
GET * FROM "file.json" WHERE condition
GET name FROM "users.json" WHERE age > 18 AND active = true
```

## Scripts

```bash
# Run development version
bun run dev

# Build the project
bun run build

# Run tests
bun run test

# Type checking
bun run lint

# Clean build directory
bun run clean
```

## Example

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.2.19. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.
