export type TaskId = string & { readonly __brand: unique symbol };

export function createTaskId(): TaskId {
  return crypto.randomUUID() as TaskId;
}

export interface Task {
  readonly id: TaskId;
  readonly title: string;
  readonly done: boolean;
  readonly parentId: TaskId | null;
  readonly childIds: readonly TaskId[];
}

export interface AppState {
  readonly tasks: Readonly<Record<TaskId, Task>>;
  readonly rootTaskIds: readonly TaskId[];
}
