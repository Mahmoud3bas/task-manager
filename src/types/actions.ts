import type { Task, TaskId } from './task';

export type AppAction =
  | { type: 'CREATE_TASK'; payload: { id: TaskId; title: string } }
  | { type: 'CREATE_CHILD_TASK'; payload: { id: TaskId; title: string; parentId: TaskId } }
  | { type: 'EDIT_TASK'; payload: { id: TaskId; changes: Partial<Pick<Task, 'title' | 'done'>> } }
  | { type: 'DELETE_TASK'; payload: { id: TaskId } }
  | { type: 'TOGGLE_DONE'; payload: { id: TaskId } }
  | { type: 'LINK_TASK'; payload: { childId: TaskId; parentId: TaskId } }
  | { type: 'UNLINK_TASK'; payload: { childId: TaskId } }
  | { type: 'MOVE_TASK'; payload: { taskId: TaskId; newParentId: TaskId | null; newIndex: number } };
