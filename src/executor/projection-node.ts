import type { ExecutionNode } from '../types/execution';

export class ProjectionNode implements ExecutionNode {
    private child: ExecutionNode;
    private fields: string[];

    constructor(child: ExecutionNode, fields: string[]) {
        this.child = child;
        this.fields = fields;
    }

    async execute(): Promise<any[]> {
        const input = await this.child.execute();

        return input.map(row => {
            const projected: any = {};

            for (const field of this.fields) {
                projected[field] = row[field];
            }

            return projected;
        });
    }
}