import type { ExecutionNode } from '../types/execution';

export class FilterNode implements ExecutionNode {
    private child: ExecutionNode;
    private predicate: (row: any) => boolean;

    constructor(child: ExecutionNode, predicate: (row: any) => boolean) {
        this.child = child;
        this.predicate = predicate;
    }

    async execute(): Promise<any[]> {
        const input = await this.child.execute();
        return input.filter(this.predicate);
    }
}