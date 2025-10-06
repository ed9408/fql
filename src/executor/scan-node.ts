import type { ExecutionNode } from '../types/execution';

export class ScanNode implements ExecutionNode {
    private source: string;

    constructor(source: string) {
        this.source = source;
    }

    async execute(): Promise<any[]> {
        const fs = await import('node:fs');
        return JSON.parse(fs.readFileSync(this.source, 'utf-8'));
    }
}