import type { HistoryState, HistoryAction } from '../types/history';
import { appReducer } from './appReducer';

export function historyReducer(
  state: HistoryState,
  action: HistoryAction,
): HistoryState {
  switch (action.type) {
    case 'UNDO': {
      if (state.currentIndex <= 0) return state;
      return { ...state, currentIndex: state.currentIndex - 1 };
    }

    case 'REDO': {
      if (state.currentIndex >= state.snapshots.length - 1) return state;
      return { ...state, currentIndex: state.currentIndex + 1 };
    }

    case 'GOTO': {
      const { index } = action.payload;
      if (index < 0 || index >= state.snapshots.length) return state;
      return { ...state, currentIndex: index };
    }

    default: {
      const currentAppState = state.snapshots[state.currentIndex];
      const nextAppState = appReducer(currentAppState, action);

      if (nextAppState === currentAppState) return state;

      // Branch: discard everything after currentIndex
      const keptSnapshots = state.snapshots.slice(0, state.currentIndex + 1);

      return {
        snapshots: [...keptSnapshots, nextAppState],
        currentIndex: state.currentIndex + 1,
      };
    }
  }
}
