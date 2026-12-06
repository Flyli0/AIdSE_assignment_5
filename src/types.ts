export type TaskPriority =
  | 'urgent-important'
  | 'urgent-not-important'
  | 'not-urgent-important'
  | 'not-urgent-not-important';

export interface Task {
  id: string;
  title: string;
  description?: string;
  deadline: string;
  priority: TaskPriority;
  finished: boolean;
  createdAt: string;
}
