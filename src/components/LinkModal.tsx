import { useTasks } from '../hooks/useTasks';
import { getDescendantIds } from '../state/appReducer';
import type { TaskId } from '../types/task';

interface LinkModalProps {
  childId: TaskId;
  onClose: () => void;
}

export function LinkModal({ childId, onClose }: LinkModalProps) {
  const { appState, linkTask } = useTasks();
  const child = appState.tasks[childId];

  if (!child) {
    onClose();
    return null;
  }

  // Exclude self and all descendants (cycle prevention)
  const descendants = new Set(getDescendantIds(appState.tasks, childId));
  descendants.add(childId);

  const validParents = Object.values(appState.tasks).filter(
    (t) => !descendants.has(t.id) && t.id !== child.parentId,
  );

  const handleSelect = (parentId: TaskId) => {
    linkTask(childId, parentId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h2 className="mb-1 text-lg font-semibold text-gray-800">
          Set parent for: {child.title}
        </h2>
        <p className="mb-4 text-sm text-gray-500">
          Select a task to be the parent
        </p>

        {validParents.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-400">
            No valid parent tasks available
          </p>
        ) : (
          <ul className="max-h-60 space-y-1 overflow-y-auto">
            {validParents.map((task) => (
              <li key={task.id}>
                <button
                  onClick={() => handleSelect(task.id)}
                  className="w-full rounded-lg px-3 py-2 text-left text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700"
                >
                  {task.title}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
