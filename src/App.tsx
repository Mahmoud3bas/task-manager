import { useState } from 'react';
import { TaskProvider } from './context/TaskContext';
import { Toolbar } from './components/Toolbar';
import { TaskList } from './components/TaskList';
import { LinkModal } from './components/LinkModal';
import type { TaskId } from './types/task';

function App() {
  const [linkingTaskId, setLinkingTaskId] = useState<TaskId | null>(null);

  return (
    <TaskProvider>
      <div className="mx-auto min-h-screen max-w-2xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold text-gray-800">
          Task Manager
        </h1>

        <div className="mb-6">
          <Toolbar />
        </div>

        <TaskList onLinkRequest={setLinkingTaskId} />

        {linkingTaskId && (
          <LinkModal
            childId={linkingTaskId}
            onClose={() => setLinkingTaskId(null)}
          />
        )}
      </div>
    </TaskProvider>
  );
}

export default App;
