import type { AppState, TaskId, Task } from '../types/task';
import type { AppAction } from '../types/actions';

export function getDescendantIds(
  tasks: Readonly<Record<TaskId, Task>>,
  id: TaskId,
): TaskId[] {
  const result: TaskId[] = [];
  const stack = [...tasks[id].childIds];
  while (stack.length > 0) {
    const current = stack.pop()!;
    result.push(current);
    stack.push(...tasks[current].childIds);
  }
  return result;
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'CREATE_TASK': {
      const { id, title } = action.payload;
      const task: Task = {
        id,
        title,
        done: false,
        parentId: null,
        childIds: [],
      };
      return {
        tasks: { ...state.tasks, [id]: task },
        rootTaskIds: [...state.rootTaskIds, id],
      };
    }

    case 'CREATE_CHILD_TASK': {
      const { id, title, parentId } = action.payload;
      const parent = state.tasks[parentId];
      if (!parent) return state;

      const task: Task = {
        id,
        title,
        done: false,
        parentId,
        childIds: [],
      };
      return {
        tasks: {
          ...state.tasks,
          [id]: task,
          [parentId]: { ...parent, childIds: [...parent.childIds, id] },
        },
        rootTaskIds: state.rootTaskIds,
      };
    }

    case 'EDIT_TASK': {
      const { id, changes } = action.payload;
      const existing = state.tasks[id];
      if (!existing) return state;
      return {
        ...state,
        tasks: { ...state.tasks, [id]: { ...existing, ...changes } },
      };
    }

    case 'TOGGLE_DONE': {
      const { id } = action.payload;
      const existing = state.tasks[id];
      if (!existing) return state;
      return {
        ...state,
        tasks: { ...state.tasks, [id]: { ...existing, done: !existing.done } },
      };
    }

    case 'DELETE_TASK': {
      const { id } = action.payload;
      const task = state.tasks[id];
      if (!task) return state;

      const descendantIds = getDescendantIds(state.tasks, id);
      const idsToRemove = new Set<TaskId>([id, ...descendantIds]);

      const newTasks = { ...state.tasks };
      for (const removeId of idsToRemove) {
        delete newTasks[removeId];
      }

      // Clean up parent reference
      if (task.parentId && state.tasks[task.parentId]) {
        const parent = state.tasks[task.parentId];
        newTasks[task.parentId] = {
          ...parent,
          childIds: parent.childIds.filter((cid) => cid !== id),
        };
      }

      const newRootTaskIds = state.rootTaskIds.filter(
        (rid) => !idsToRemove.has(rid),
      );

      return { tasks: newTasks, rootTaskIds: newRootTaskIds };
    }

    case 'LINK_TASK': {
      const { childId, parentId } = action.payload;
      const child = state.tasks[childId];
      const parent = state.tasks[parentId];
      if (!child || !parent || childId === parentId) return state;

      // Cycle prevention: parentId must not be a descendant of childId
      const descendants = getDescendantIds(state.tasks, childId);
      if (descendants.includes(parentId)) return state;

      const newTasks = { ...state.tasks };

      // Remove child from old parent's childIds
      if (child.parentId && state.tasks[child.parentId]) {
        const oldParent = state.tasks[child.parentId];
        newTasks[child.parentId] = {
          ...oldParent,
          childIds: oldParent.childIds.filter((cid) => cid !== childId),
        };
      }

      // Update child's parentId
      newTasks[childId] = { ...child, parentId };

      // Add child to new parent's childIds
      newTasks[parentId] = {
        ...parent,
        childIds: [...parent.childIds, childId],
      };

      // Update rootTaskIds
      const newRootTaskIds = state.rootTaskIds.filter(
        (rid) => rid !== childId,
      );

      return { tasks: newTasks, rootTaskIds: newRootTaskIds };
    }

    case 'UNLINK_TASK': {
      const { childId } = action.payload;
      const child = state.tasks[childId];
      if (!child || child.parentId === null) return state;

      const newTasks = { ...state.tasks };

      // Remove from old parent's childIds
      const oldParent = state.tasks[child.parentId];
      if (oldParent) {
        newTasks[child.parentId] = {
          ...oldParent,
          childIds: oldParent.childIds.filter((cid) => cid !== childId),
        };
      }

      // Clear parentId
      newTasks[childId] = { ...child, parentId: null };

      return {
        tasks: newTasks,
        rootTaskIds: [...state.rootTaskIds, childId],
      };
    }

    case 'MOVE_TASK': {
      const { taskId, newParentId, newIndex } = action.payload;
      const task = state.tasks[taskId];
      if (!task) return state;

      // Cycle prevention: newParentId must not be self or a descendant
      if (newParentId !== null) {
        if (newParentId === taskId) return state;
        const descendants = getDescendantIds(state.tasks, taskId);
        if (descendants.includes(newParentId)) return state;
        if (!state.tasks[newParentId]) return state;
      }

      const newTasks = { ...state.tasks };
      let newRootTaskIds = [...state.rootTaskIds];

      // 1. Remove from old location
      if (task.parentId !== null && state.tasks[task.parentId]) {
        const oldParent = state.tasks[task.parentId];
        newTasks[task.parentId] = {
          ...oldParent,
          childIds: oldParent.childIds.filter((cid) => cid !== taskId),
        };
      } else {
        newRootTaskIds = newRootTaskIds.filter((rid) => rid !== taskId);
      }

      // 2. Insert into new location
      if (newParentId !== null) {
        const newParent = newTasks[newParentId] ?? state.tasks[newParentId];
        const updatedChildIds = newParent.childIds.filter((cid) => cid !== taskId);
        const clampedIndex = Math.min(newIndex, updatedChildIds.length);
        updatedChildIds.splice(clampedIndex, 0, taskId);
        newTasks[newParentId] = { ...newParent, childIds: updatedChildIds };
        newTasks[taskId] = { ...task, parentId: newParentId };
      } else {
        const clampedIndex = Math.min(newIndex, newRootTaskIds.length);
        newRootTaskIds.splice(clampedIndex, 0, taskId);
        newTasks[taskId] = { ...task, parentId: null };
      }

      return { tasks: newTasks, rootTaskIds: newRootTaskIds };
    }
  }
}
