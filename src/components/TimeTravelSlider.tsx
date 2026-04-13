import { useTasks } from '../hooks/useTasks';

export function TimeTravelSlider() {
  const { snapshotCount, currentIndex, goto, canUndo, canRedo, undo, redo } =
    useTasks();

  return (
    <div className="flex items-center gap-3 rounded-lg bg-gray-100 px-4 py-3">
      <button
        onClick={undo}
        disabled={!canUndo}
        className="rounded-md bg-white px-3 py-1 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Undo
      </button>

      <input
        type="range"
        min={0}
        max={snapshotCount - 1}
        value={currentIndex}
        onChange={(e) => goto(Number(e.target.value))}
        className="flex-1"
        disabled={snapshotCount <= 1}
      />

      <button
        onClick={redo}
        disabled={!canRedo}
        className="rounded-md bg-white px-3 py-1 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Redo
      </button>

      <span className="min-w-[4rem] text-center text-xs text-gray-500">
        {currentIndex} / {snapshotCount - 1}
      </span>
    </div>
  );
}
