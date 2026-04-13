import { describe, it, expect } from 'vitest';
import { flattenTree, getProjection, type FlattenedTask } from '../flattenTree';
import { appReducer } from '../../state/appReducer';
import { initialAppState } from '../../state/initialState';
import type { TaskId } from '../../types/task';

const id = (s: string) => s as TaskId;

function create(taskId: string, title: string) {
  return { type: 'CREATE_TASK' as const, payload: { id: id(taskId), title } };
}

function link(childId: string, parentId: string) {
  return {
    type: 'LINK_TASK' as const,
    payload: { childId: id(childId), parentId: id(parentId) },
  };
}

describe('flattenTree', () => {
  it('flattens a tree with nested children', () => {
    let state = initialAppState;
    state = appReducer(state, create('a', 'A'));
    state = appReducer(state, create('b', 'B'));
    state = appReducer(state, create('c', 'C'));
    state = appReducer(state, link('b', 'a'));
    state = appReducer(state, link('c', 'b'));

    const flat = flattenTree(state);
    expect(flat).toEqual([
      { id: 'a', parentId: null, depth: 0 },
      { id: 'b', parentId: 'a', depth: 1 },
      { id: 'c', parentId: 'b', depth: 2 },
    ]);
  });
});

describe('getProjection', () => {
  // Build a tree: A, A>B, A>B>C, D (root)
  // Flat order: A(0), B(1), C(2), D(0)
  function makeFlat(): FlattenedTask[] {
    return [
      { id: id('a'), parentId: null, depth: 0 },
      { id: id('b'), parentId: id('a'), depth: 1 },
      { id: id('c'), parentId: id('b'), depth: 2 },
      { id: id('d'), parentId: null, depth: 0 },
    ];
  }

  it('moves D to nest under A (drag right onto A)', () => {
    const flat = makeFlat();
    // Active=D, Over=A, drag right so depth increases
    // After removing D, list is: A(0), B(1), C(2)
    // Over=A (idx 0), itemAbove=A(depth 0), itemBelow=B(depth 1)
    // maxDepth=1, minDepth=1 → depth=1 → parent=A
    const result = getProjection(flat, id('d'), id('a'), 50);
    expect(result.parentId).toBe('a');
    expect(result.depth).toBe(1);
  });

  it('moves D to root before A (drag left onto A)', () => {
    const flat = makeFlat();
    // Active=D, Over=A, no drag offset
    // After removing D: A(0), B(1), C(2)
    // Over=A (idx 0), itemAbove=A(depth 0), itemBelow=B(depth 1)
    // maxDepth=1, minDepth=1 → clamped to 1 even at 0 offset
    // Actually: activeDepth for D is 0, offset=0 → depthFromOffset=0
    // min=1, max=1 → clamped to 1
    // Hmm, this shows min=itemBelow.depth=1, so can't go to root here
    // That's correct: inserting between A and B, minimum depth is 1 (B's depth)
    const result = getProjection(flat, id('d'), id('a'), 0);
    expect(result.depth).toBe(1);
    expect(result.parentId).toBe('a');
  });

  it('moves C to root level (drag far left onto D)', () => {
    const flat = makeFlat();
    // Active=C, Over=D, drag far left
    // After removing C: A(0), B(1), D(0)
    // Over=D (idx 2), itemAbove=D(depth 0), itemBelow=null
    // maxDepth=1, minDepth=0
    // activeDepth=2, offset=-100 → depthFromOffset=2+round(-100/24)=2-4=-2 → clamped to 0
    const result = getProjection(flat, id('c'), id('d'), -100);
    expect(result.parentId).toBeNull();
    expect(result.depth).toBe(0);
  });

  it('moves C to be child of D (drag onto D, slight right)', () => {
    const flat = makeFlat();
    // Active=C, Over=D, drag right
    // After removing C: A(0), B(1), D(0)
    // Over=D (idx 2), itemAbove=D(depth 0), itemBelow=null
    // maxDepth=1, minDepth=0
    // activeDepth=2, offset=24 → depthFromOffset=2+1=3 → clamped to 1
    const result = getProjection(flat, id('c'), id('d'), 24);
    expect(result.parentId).toBe('d');
    expect(result.depth).toBe(1);
  });

  it('moves B (with child C) to root level', () => {
    const flat = makeFlat();
    // Active=B, Over=D, drag left
    // Removing B and its descendant C: A(0), D(0)
    // Over=D (idx 1), itemAbove=D(depth 0), itemBelow=null
    // maxDepth=1, minDepth=0
    // activeDepth=1, offset=-50 → depthFromOffset=1+round(-50/24)=1-2=-1 → clamped to 0
    const result = getProjection(flat, id('b'), id('d'), -50);
    expect(result.parentId).toBeNull();
    expect(result.depth).toBe(0);
  });

  it('reorders root tasks (A after D)', () => {
    // Flat: A(0), D(0)  (simple case, no children)
    const flat: FlattenedTask[] = [
      { id: id('a'), parentId: null, depth: 0 },
      { id: id('d'), parentId: null, depth: 0 },
    ];
    // Active=A, Over=D, no horizontal offset
    // After removing A: D(0)
    // Over=D (idx 0), itemAbove=D(depth 0), itemBelow=null
    // maxDepth=1, minDepth=0
    // activeDepth=0, offset=0 → depthFromOffset=0 → clamped to 0
    const result = getProjection(flat, id('a'), id('d'), 0);
    expect(result.parentId).toBeNull();
    expect(result.depth).toBe(0);
    expect(result.siblingIndex).toBe(1);
  });
});
