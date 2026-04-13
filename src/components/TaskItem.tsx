import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTasks } from '../hooks/useTasks';
import { TaskForm } from './TaskForm';
import type { TaskId } from '../types/task';

interface TaskItemProps {
  taskId: TaskId;
  depth?: number;
  onLinkRequest?: (childId: TaskId) => void;
  isGhost?: boolean;
}

export function SortableTaskItem({
  taskId,
  depth = 0,
  onLinkRequest,
  isGhost = false,
}: TaskItemProps) {
  const { appState, toggleDone, deleteTask, editTask, unlinkTask, createChildTask } =
    useTasks();
  const task = appState.tasks[taskId];
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingChild, setIsAddingChild] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: taskId });

  if (!task) return null;

  const style = {
    marginLeft: depth * 24,
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <div
        className={`group flex items-center gap-2 rounded-lg border px-3 py-2 ${
          isDragging || isGhost
            ? 'border-dashed border-gray-300 bg-gray-50 opacity-40'
            : task.done
              ? 'border-gray-200 bg-gray-50'
              : 'border-gray-300 bg-white'
        }`}
      >
        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab touch-none text-gray-400 hover:text-gray-600"
          tabIndex={-1}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="currentColor"
          >
            <circle cx="5" cy="4" r="1.5" />
            <circle cx="11" cy="4" r="1.5" />
            <circle cx="5" cy="8" r="1.5" />
            <circle cx="11" cy="8" r="1.5" />
            <circle cx="5" cy="12" r="1.5" />
            <circle cx="11" cy="12" r="1.5" />
          </svg>
        </button>

        <input
          type="checkbox"
          checked={task.done}
          onChange={() => toggleDone(task.id)}
          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />

        {isEditing ? (
          <div className="flex-1">
            <TaskForm
              initialTitle={task.title}
              submitLabel="Save"
              onSubmit={(title) => {
                editTask(task.id, { title });
                setIsEditing(false);
              }}
              onCancel={() => setIsEditing(false)}
            />
          </div>
        ) : (
          <span
            className={`flex-1 text-sm ${
              task.done ? 'text-gray-400 line-through' : 'text-gray-800'
            }`}
          >
            {task.title}
          </span>
        )}

        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {!isEditing && (
            <>
              <button
                onClick={() => setIsAddingChild(true)}
                className="rounded px-2 py-1 text-xs text-green-600 hover:bg-green-50"
                title="Add child task"
              >
                + Child
              </button>
              <button
                onClick={() => setIsEditing(true)}
                className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-100"
                title="Edit"
              >
                Edit
              </button>
              <button
                onClick={() => onLinkRequest?.(task.id)}
                className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-100"
                title="Set parent"
              >
                Link
              </button>
              {task.parentId && (
                <button
                  onClick={() => unlinkTask(task.id)}
                  className="rounded px-2 py-1 text-xs text-orange-500 hover:bg-orange-50"
                  title="Remove from parent"
                >
                  Unlink
                </button>
              )}
              <button
                onClick={() => deleteTask(task.id)}
                className="rounded px-2 py-1 text-xs text-red-500 hover:bg-red-50"
                title="Delete"
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {isAddingChild && (
        <div style={{ marginLeft: 24 }} className="mt-1 mb-1">
          <TaskForm
            submitLabel="Add Child"
            onSubmit={(title) => {
              createChildTask(title, task.id);
              setIsAddingChild(false);
            }}
            onCancel={() => setIsAddingChild(false)}
          />
        </div>
      )}
    </div>
  );
}
