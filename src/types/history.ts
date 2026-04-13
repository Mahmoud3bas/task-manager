import type { Dispatch } from 'react';
import type { AppState } from './task';
import type { AppAction } from './actions';

export interface HistoryState {
  readonly snapshots: readonly AppState[];
  readonly currentIndex: number;
}

export type HistoryAction =
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'GOTO'; payload: { index: number } }
  | AppAction;

export interface TaskContextValue {
  appState: AppState;
  dispatch: Dispatch<HistoryAction>;
  canUndo: boolean;
  canRedo: boolean;
  snapshotCount: number;
  currentIndex: number;
}
