export interface ExecutionNode {
    execute(): Promise<any[]>;
}