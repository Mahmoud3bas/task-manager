import { useMemo, useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragMoveEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useTasks } from '../hooks/useTasks';
import { SortableTaskItem } from './TaskItem';
import { flattenTree, getProjection } from '../utils/flattenTree';
import type { TaskId } from '../types/task';

interface TaskListProps {
  onLinkRequest: (childId: TaskId) => void;
}

export function TaskList({ onLinkRequest }: TaskListProps) {
  const { appState, moveTask } = useTasks();
  const [activeId, setActiveId] = useState<TaskId | null>(null);
  const [overId, setOverId] = useState<TaskId | null>(null);
  const [projectedDepth, setProjectedDepth] = useState(0);
  const dragOffsetX = useRef(0);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const flattened = useMemo(() => flattenTree(appState), [appState]);
  const sortableIds = useMemo(() => flattened.map((f) => f.id), [flattened]);

  if (flattened.length === 0) {
    return (
      <div className="py-12 text-center text-gray-400">
        No tasks yet. Create one to get started.
      </div>
    );
  }

  const activeTask = activeId ? appState.tasks[activeId] : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as TaskId);
    setOverId(null);
    dragOffsetX.current = 0;
  }

  function handleDragMove(event: DragMoveEvent) {
    dragOffsetX.current = event.delta.x;
    const currentOverId = (event.over?.id as TaskId) ?? null;
    setOverId(currentOverId);

    if (activeId && currentOverId && activeId !== currentOverId) {
      const projection = getProjection(
        flattened,
        activeId,
        currentOverId,
        event.delta.x,
      );
      setProjectedDepth(projection.depth);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const projection = getProjection(
        flattened,
        active.id as TaskId,
        over.id as TaskId,
        dragOffsetX.current,
      );
      moveTask(active.id as string, projection.parentId, projection.siblingIndex);
    }

    setActiveId(null);
    setOverId(null);
    dragOffsetX.current = 0;
  }

  function handleDragCancel() {
    setActiveId(null);
    setOverId(null);
    dragOffsetX.current = 0;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
        <div className="space-y-1">
          {flattened.map((item) => {
            // Show the depth indicator line after the over item
            const showIndicator =
              activeId !== null &&
              overId !== null &&
              item.id === overId &&
              item.id !== activeId;

            return (
              <div key={item.id}>
                <SortableTaskItem
                  taskId={item.id}
                  depth={item.depth}
                  onLinkRequest={onLinkRequest}
                  isGhost={item.id === activeId}
                />
                {showIndicator && (
                  <div
                    className="h-0.5 rounded bg-blue-500 transition-all duration-150"
                    style={{ marginLeft: projectedDepth * 24 }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </SortableContext>

      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div className="rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 text-sm shadow-lg">
            {activeTask.title}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
