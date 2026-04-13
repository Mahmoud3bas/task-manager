import { TimeTravelSlider } from './TimeTravelSlider';
import { TaskForm } from './TaskForm';
import { useTasks } from '../hooks/useTasks';

export function Toolbar() {
  const { createTask } = useTasks();

  return (
    <div className="space-y-4">
      <TimeTravelSlider />
      <TaskForm onSubmit={createTask} />
    </div>
  );
}
