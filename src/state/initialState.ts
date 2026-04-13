import type { AppState } from '../types/task';
import type { HistoryState } from '../types/history';

export const initialAppState: AppState = {
  tasks: {} as AppState['tasks'],
  rootTaskIds: [],
};

export const initialHistoryState: HistoryState = {
  snapshots: [initialAppState],
  currentIndex: 0,
};
