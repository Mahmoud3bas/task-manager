import { createContext, useReducer, type ReactNode } from 'react';
import type { TaskContextValue } from '../types/history';
import { historyReducer } from '../state/historyReducer';
import { initialHistoryState } from '../state/initialState';

export const TaskContext = createContext<TaskContextValue | null>(null);

export function TaskProvider({ children }: { children: ReactNode }) {
  const [historyState, dispatch] = useReducer(
    historyReducer,
    initialHistoryState,
  );

  const value: TaskContextValue = {
    appState: historyState.snapshots[historyState.currentIndex],
    dispatch,
    canUndo: historyState.currentIndex > 0,
    canRedo: historyState.currentIndex < historyState.snapshots.length - 1,
    snapshotCount: historyState.snapshots.length,
    currentIndex: historyState.currentIndex,
  };

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}
