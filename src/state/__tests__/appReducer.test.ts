import { describe, it, expect } from 'vitest';
import { appReducer, getDescendantIds } from '../appReducer';
import { initialAppState } from '../initialState';
import type { TaskId } from '../../types/task';

const id = (s: string) => s as TaskId;

function createTask(title: string, taskId: string = title) {
  return { type: 'CREATE_TASK' as const, payload: { id: id(taskId), title } };
}

describe('appReducer', () => {
  describe('CREATE_TASK', () => {
    it('adds a task to the map and rootTaskIds', () => {
      const state = appReducer(initialAppState, createTask('Task A', 'a'));
      expect(state.tasks[id('a')]).toEqual({
        id: 'a',
        title: 'Task A',
        done: false,
        parentId: null,
        childIds: [],
      });
      expect(state.rootTaskIds).toEqual(['a']);
    });

    it('appends to existing rootTaskIds', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      expect(state.rootTaskIds).toEqual(['a', 'b']);
    });
  });

  describe('EDIT_TASK', () => {
    it('updates the title', () => {
      let state = appReducer(initialAppState, createTask('Old', 'a'));
      state = appReducer(state, {
        type: 'EDIT_TASK',
        payload: { id: id('a'), changes: { title: 'New' } },
      });
      expect(state.tasks[id('a')].title).toBe('New');
    });

    it('returns same state for unknown id', () => {
      const state = appReducer(initialAppState, {
        type: 'EDIT_TASK',
        payload: { id: id('nope'), changes: { title: 'x' } },
      });
      expect(state).toBe(initialAppState);
    });
  });

  describe('TOGGLE_DONE', () => {
    it('flips done flag', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      expect(state.tasks[id('a')].done).toBe(false);
      state = appReducer(state, { type: 'TOGGLE_DONE', payload: { id: id('a') } });
      expect(state.tasks[id('a')].done).toBe(true);
      state = appReducer(state, { type: 'TOGGLE_DONE', payload: { id: id('a') } });
      expect(state.tasks[id('a')].done).toBe(false);
    });
  });

  describe('DELETE_TASK', () => {
    it('removes a root task', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, { type: 'DELETE_TASK', payload: { id: id('a') } });
      expect(state.tasks[id('a')]).toBeUndefined();
      expect(state.rootTaskIds).toEqual([]);
    });

    it('removes task and all descendants', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, createTask('C', 'c'));
      // Link: B -> A, C -> B
      state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('b'), parentId: id('a') } });
      state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('c'), parentId: id('b') } });
      // Delete A should remove A, B, C
      state = appReducer(state, { type: 'DELETE_TASK', payload: { id: id('a') } });
      expect(Object.keys(state.tasks)).toEqual([]);
      expect(state.rootTaskIds).toEqual([]);
    });

    it('cleans up parent reference when deleting a child', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('b'), parentId: id('a') } });
      state = appReducer(state, { type: 'DELETE_TASK', payload: { id: id('b') } });
      expect(state.tasks[id('a')].childIds).toEqual([]);
      expect(state.tasks[id('b')]).toBeUndefined();
    });
  });

  describe('LINK_TASK', () => {
    it('sets parent-child relationship', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('b'), parentId: id('a') } });

      expect(state.tasks[id('b')].parentId).toBe('a');
      expect(state.tasks[id('a')].childIds).toEqual(['b']);
      expect(state.rootTaskIds).toEqual(['a']);
    });

    it('prevents self-link', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      const next = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('a'), parentId: id('a') } });
      expect(next).toBe(state);
    });

    it('prevents cycle (parent is descendant of child)', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('b'), parentId: id('a') } });
      // Try to link A under B (would create cycle A->B->A)
      const next = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('a'), parentId: id('b') } });
      expect(next).toBe(state);
    });

    it('moves child from one parent to another', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, createTask('C', 'c'));
      state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('c'), parentId: id('a') } });
      state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('c'), parentId: id('b') } });

      expect(state.tasks[id('a')].childIds).toEqual([]);
      expect(state.tasks[id('b')].childIds).toEqual(['c']);
      expect(state.tasks[id('c')].parentId).toBe('b');
    });
  });

  describe('CREATE_CHILD_TASK', () => {
    it('creates a task nested under the parent', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, {
        type: 'CREATE_CHILD_TASK',
        payload: { id: id('b'), title: 'B', parentId: id('a') },
      });

      expect(state.tasks[id('b')]).toEqual({
        id: 'b',
        title: 'B',
        done: false,
        parentId: 'a',
        childIds: [],
      });
      expect(state.tasks[id('a')].childIds).toEqual(['b']);
      // Should NOT be in rootTaskIds
      expect(state.rootTaskIds).toEqual(['a']);
    });

    it('no-op if parent does not exist', () => {
      const state = appReducer(initialAppState, {
        type: 'CREATE_CHILD_TASK',
        payload: { id: id('b'), title: 'B', parentId: id('nope') },
      });
      expect(state).toBe(initialAppState);
    });
  });

  describe('MOVE_TASK', () => {
    it('reorders root tasks', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, createTask('C', 'c'));
      // Move C to index 0
      state = appReducer(state, {
        type: 'MOVE_TASK',
        payload: { taskId: id('c'), newParentId: null, newIndex: 0 },
      });
      expect(state.rootTaskIds).toEqual(['c', 'a', 'b']);
    });

    it('moves a root task under a parent', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, {
        type: 'MOVE_TASK',
        payload: { taskId: id('b'), newParentId: id('a'), newIndex: 0 },
      });
      expect(state.tasks[id('b')].parentId).toBe('a');
      expect(state.tasks[id('a')].childIds).toEqual(['b']);
      expect(state.rootTaskIds).toEqual(['a']);
    });

    it('moves a child task to root', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('b'), parentId: id('a') } });
      state = appReducer(state, {
        type: 'MOVE_TASK',
        payload: { taskId: id('b'), newParentId: null, newIndex: 0 },
      });
      expect(state.tasks[id('b')].parentId).toBeNull();
      expect(state.tasks[id('a')].childIds).toEqual([]);
      expect(state.rootTaskIds).toEqual(['b', 'a']);
    });

    it('moves a child from one parent to another', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, createTask('C', 'c'));
      state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('c'), parentId: id('a') } });
      state = appReducer(state, {
        type: 'MOVE_TASK',
        payload: { taskId: id('c'), newParentId: id('b'), newIndex: 0 },
      });
      expect(state.tasks[id('a')].childIds).toEqual([]);
      expect(state.tasks[id('b')].childIds).toEqual(['c']);
      expect(state.tasks[id('c')].parentId).toBe('b');
    });

    it('prevents moving into own descendant (cycle)', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('b'), parentId: id('a') } });
      const next = appReducer(state, {
        type: 'MOVE_TASK',
        payload: { taskId: id('a'), newParentId: id('b'), newIndex: 0 },
      });
      expect(next).toBe(state);
    });

    it('prevents moving into self', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      const next = appReducer(state, {
        type: 'MOVE_TASK',
        payload: { taskId: id('a'), newParentId: id('a'), newIndex: 0 },
      });
      expect(next).toBe(state);
    });

    it('clamps index to valid range', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, {
        type: 'MOVE_TASK',
        payload: { taskId: id('a'), newParentId: null, newIndex: 999 },
      });
      // A should be at the end (after B)
      expect(state.rootTaskIds).toEqual(['b', 'a']);
    });
  });

  describe('UNLINK_TASK', () => {
    it('moves child to root', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      state = appReducer(state, createTask('B', 'b'));
      state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('b'), parentId: id('a') } });
      state = appReducer(state, { type: 'UNLINK_TASK', payload: { childId: id('b') } });

      expect(state.tasks[id('b')].parentId).toBeNull();
      expect(state.tasks[id('a')].childIds).toEqual([]);
      expect(state.rootTaskIds).toContain('b');
    });

    it('no-op if task has no parent', () => {
      let state = appReducer(initialAppState, createTask('A', 'a'));
      const next = appReducer(state, { type: 'UNLINK_TASK', payload: { childId: id('a') } });
      expect(next).toBe(state);
    });
  });
});

describe('getDescendantIds', () => {
  it('returns empty for leaf task', () => {
    let state = appReducer(initialAppState, createTask('A', 'a'));
    expect(getDescendantIds(state.tasks, id('a'))).toEqual([]);
  });

  it('returns all descendants', () => {
    let state = appReducer(initialAppState, createTask('A', 'a'));
    state = appReducer(state, createTask('B', 'b'));
    state = appReducer(state, createTask('C', 'c'));
    state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('b'), parentId: id('a') } });
    state = appReducer(state, { type: 'LINK_TASK', payload: { childId: id('c'), parentId: id('b') } });

    const descendants = getDescendantIds(state.tasks, id('a'));
    expect(descendants).toContain('b');
    expect(descendants).toContain('c');
    expect(descendants).toHaveLength(2);
  });
});
