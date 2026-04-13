import type { AppState, TaskId } from '../types/task';

export interface FlattenedTask {
  id: TaskId;
  parentId: TaskId | null;
  depth: number;
}

export function flattenTree(state: AppState): FlattenedTask[] {
  const result: FlattenedTask[] = [];

  function walk(ids: readonly TaskId[], parentId: TaskId | null, depth: number) {
    ids.forEach((id) => {
      const task = state.tasks[id];
      if (!task) return;
      result.push({ id, parentId, depth });
      walk(task.childIds, id, depth + 1);
    });
  }

  walk(state.rootTaskIds, null, 0);
  return result;
}

const INDENT_PX = 24;

/**
 * Given the flattened list (with the active item removed), the index where
 * we're inserting, and the horizontal drag offset, compute the projected
 * depth and the resulting { parentId, siblingIndex }.
 *
 * Valid depth range at any insertion point:
 *   maxDepth = (item above).depth + 1   (nest as child of item above)
 *   minDepth = (item below).depth        (or 0 if at the bottom)
 *
 * The user's horizontal drag offset picks a value in that range.
 */
export function getProjection(
  flatItems: FlattenedTask[],
  activeId: TaskId,
  overId: TaskId,
  dragOffsetX: number,
): { parentId: TaskId | null; depth: number; siblingIndex: number } {
  // Build list without the active item and its descendants
  const activeIdx = flatItems.findIndex((f) => f.id === activeId);
  const activeDepth = activeIdx !== -1 ? flatItems[activeIdx].depth : 0;

  // Collect active + descendants (contiguous block at depth > activeDepth after activeIdx)
  const excludeIds = new Set<TaskId>([activeId]);
  if (activeIdx !== -1) {
    for (let i = activeIdx + 1; i < flatItems.length; i++) {
      if (flatItems[i].depth > activeDepth) {
        excludeIds.add(flatItems[i].id);
      } else {
        break;
      }
    }
  }

  const projected = flatItems.filter((f) => !excludeIds.has(f.id));
  const overIdx = projected.findIndex((f) => f.id === overId);

  if (overIdx === -1) {
    return { parentId: null, depth: 0, siblingIndex: 0 };
  }

  // Insertion is *after* the over item in the projected list
  const itemAbove = projected[overIdx];
  const itemBelow = projected[overIdx + 1] ?? null;

  const maxDepth = itemAbove.depth + 1;
  const minDepth = itemBelow ? itemBelow.depth : 0;

  // The user's horizontal offset shifts depth relative to the active item's original depth
  const depthFromOffset = activeDepth + Math.round(dragOffsetX / INDENT_PX);
  const clampedDepth = Math.max(minDepth, Math.min(maxDepth, depthFromOffset));

  // Now find the parent for clampedDepth by walking up from the insertion point
  if (clampedDepth === 0) {
    const siblingIndex = countRootsBefore(projected, overIdx + 1);
    return { parentId: null, depth: 0, siblingIndex };
  }

  // Walk backwards to find the nearest item at depth === clampedDepth - 1
  for (let i = overIdx; i >= 0; i--) {
    if (projected[i].depth === clampedDepth - 1) {
      const parentId = projected[i].id;
      const siblingIndex = countDirectChildrenBetween(
        projected,
        i + 1,
        overIdx + 1,
        parentId,
      );
      return { parentId, depth: clampedDepth, siblingIndex };
    }
    if (projected[i].depth < clampedDepth - 1) {
      break; // can't go further up
    }
  }

  // Fallback to root
  const siblingIndex = countRootsBefore(projected, overIdx + 1);
  return { parentId: null, depth: 0, siblingIndex };
}

function countRootsBefore(items: FlattenedTask[], endIdx: number): number {
  let count = 0;
  for (let i = 0; i < endIdx && i < items.length; i++) {
    if (items[i].depth === 0) count++;
  }
  return count;
}

function countDirectChildrenBetween(
  items: FlattenedTask[],
  startIdx: number,
  endIdx: number,
  parentId: TaskId,
): number {
  let count = 0;
  for (let i = startIdx; i < endIdx && i < items.length; i++) {
    if (items[i].parentId === parentId) count++;
  }
  return count;
}
