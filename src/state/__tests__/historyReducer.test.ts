import { describe, it, expect } from 'vitest';
import { historyReducer } from '../historyReducer';
import { initialHistoryState } from '../initialState';
import type { TaskId } from '../../types/task';
import type { HistoryAction } from '../../types/history';

const id = (s: string) => s as TaskId;

function create(taskId: string, title: string): HistoryAction {
  return { type: 'CREATE_TASK', payload: { id: id(taskId), title } };
}

describe('historyReducer', () => {
  describe('UNDO', () => {
    it('decrements currentIndex', () => {
      let state = historyReducer(initialHistoryState, create('a', 'A'));
      expect(state.currentIndex).toBe(1);
      state = historyReducer(state, { type: 'UNDO' });
      expect(state.currentIndex).toBe(0);
    });

    it('no-op at index 0', () => {
      const state = historyReducer(initialHistoryState, { type: 'UNDO' });
      expect(state).toBe(initialHistoryState);
    });
  });

  describe('REDO', () => {
    it('increments currentIndex', () => {
      let state = historyReducer(initialHistoryState, create('a', 'A'));
      state = historyReducer(state, { type: 'UNDO' });
      state = historyReducer(state, { type: 'REDO' });
      expect(state.currentIndex).toBe(1);
    });

    it('no-op at end', () => {
      let state = historyReducer(initialHistoryState, create('a', 'A'));
      const before = state;
      state = historyReducer(state, { type: 'REDO' });
      expect(state).toBe(before);
    });
  });

  describe('GOTO', () => {
    it('jumps to arbitrary index', () => {
      let state = historyReducer(initialHistoryState, create('a', 'A'));
      state = historyReducer(state, create('b', 'B'));
      state = historyReducer(state, create('c', 'C'));
      expect(state.currentIndex).toBe(3);

      state = historyReducer(state, { type: 'GOTO', payload: { index: 1 } });
      expect(state.currentIndex).toBe(1);
    });

    it('ignores out-of-range index', () => {
      const state = historyReducer(initialHistoryState, create('a', 'A'));
      const same = historyReducer(state, { type: 'GOTO', payload: { index: 99 } });
      expect(same).toBe(state);

      const same2 = historyReducer(state, { type: 'GOTO', payload: { index: -1 } });
      expect(same2).toBe(state);
    });
  });

  describe('app actions', () => {
    it('appends snapshot and increments index', () => {
      const state = historyReducer(initialHistoryState, create('a', 'A'));
      expect(state.snapshots).toHaveLength(2);
      expect(state.currentIndex).toBe(1);
      expect(state.snapshots[1].rootTaskIds).toEqual([id('a')]);
    });
  });

  describe('branching', () => {
    it('discards future when action dispatched from past', () => {
      let state = historyReducer(initialHistoryState, create('a', 'A'));
      state = historyReducer(state, create('b', 'B'));
      state = historyReducer(state, create('c', 'C'));
      expect(state.snapshots).toHaveLength(4); // empty + 3 creates

      // Go back to after creating A
      state = historyReducer(state, { type: 'GOTO', payload: { index: 1 } });

      // Create D from this point — should discard B and C snapshots
      state = historyReducer(state, create('d', 'D'));
      expect(state.snapshots).toHaveLength(3); // empty, A, D
      expect(state.currentIndex).toBe(2);
      expect(state.snapshots[2].rootTaskIds).toEqual([id('a'), id('d')]);
    });
  });

  describe('initial state preservation', () => {
    it('always preserves empty state at index 0', () => {
      let state = historyReducer(initialHistoryState, create('a', 'A'));
      state = historyReducer(state, create('b', 'B'));

      // Go back and branch
      state = historyReducer(state, { type: 'GOTO', payload: { index: 1 } });
      state = historyReducer(state, create('c', 'C'));

      expect(state.snapshots[0].rootTaskIds).toEqual([]);
      expect(Object.keys(state.snapshots[0].tasks)).toEqual([]);
    });
  });
});
