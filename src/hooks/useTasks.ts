import { useContext } from 'react';
import { TaskContext } from '../context/TaskContext';
import { createTaskId } from '../types/task';
import type { TaskContextValue } from '../types/history';

interface UseTasksReturn extends TaskContextValue {
  createTask: (title: string) => void;
  createChildTask: (title: string, parentId: string) => void;
  editTask: (id: string, changes: { title?: string; done?: boolean }) => void;
  deleteTask: (id: string) => void;
  toggleDone: (id: string) => void;
  linkTask: (childId: string, parentId: string) => void;
  unlinkTask: (childId: string) => void;
  moveTask: (taskId: string, newParentId: string | null, newIndex: number) => void;
  undo: () => void;
  redo: () => void;
  goto: (index: number) => void;
}

export function useTasks(): UseTasksReturn {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error('useTasks must be used within a TaskProvider');
  }

  const { dispatch, ...rest } = context;

  return {
    ...rest,
    dispatch,
    createTask: (title: string) =>
      dispatch({ type: 'CREATE_TASK', payload: { id: createTaskId(), title } }),
    createChildTask: (title: string, parentId: string) =>
      dispatch({
        type: 'CREATE_CHILD_TASK',
        payload: {
          id: createTaskId(),
          title,
          parentId: parentId as ReturnType<typeof createTaskId>,
        },
      }),
    editTask: (id, changes) =>
      dispatch({
        type: 'EDIT_TASK',
        payload: { id: id as ReturnType<typeof createTaskId>, changes },
      }),
    deleteTask: (id) =>
      dispatch({
        type: 'DELETE_TASK',
        payload: { id: id as ReturnType<typeof createTaskId> },
      }),
    toggleDone: (id) =>
      dispatch({
        type: 'TOGGLE_DONE',
        payload: { id: id as ReturnType<typeof createTaskId> },
      }),
    linkTask: (childId, parentId) =>
      dispatch({
        type: 'LINK_TASK',
        payload: {
          childId: childId as ReturnType<typeof createTaskId>,
          parentId: parentId as ReturnType<typeof createTaskId>,
        },
      }),
    unlinkTask: (childId) =>
      dispatch({
        type: 'UNLINK_TASK',
        payload: { childId: childId as ReturnType<typeof createTaskId> },
      }),
    moveTask: (taskId, newParentId, newIndex) =>
      dispatch({
        type: 'MOVE_TASK',
        payload: {
          taskId: taskId as ReturnType<typeof createTaskId>,
          newParentId: newParentId as ReturnType<typeof createTaskId> | null,
          newIndex,
        },
      }),
    undo: () => dispatch({ type: 'UNDO' }),
    redo: () => dispatch({ type: 'REDO' }),
    goto: (index: number) => dispatch({ type: 'GOTO', payload: { index } }),
  };
}
