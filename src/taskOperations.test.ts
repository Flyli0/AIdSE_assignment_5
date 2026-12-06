import { describe, expect, it } from 'vitest';
import type { Task } from './types';
import {
  addTask,
  deleteTask,
  getActiveTasks,
  getFinishedTasks,
  sanitizeTasks,
  setTaskFinished,
} from './taskOperations';

const firstTask: Task = {
  id: 'task-1',
  title: 'Write tests',
  description: 'Cover task operations',
  deadline: '2030-01-01T12:00:00.000Z',
  priority: 'urgent-important',
  finished: false,
  createdAt: '2026-11-24T10:00:00.000Z',
};

const secondTask: Task = {
  id: 'task-2',
  title: 'Review changes',
  deadline: '2030-01-02T12:00:00.000Z',
  priority: 'not-urgent-not-important',
  finished: false,
  createdAt: '2026-11-24T11:00:00.000Z',
};

describe('task operations', () => {
  it('successfully adds a task without mutating existing tasks', () => {
    const original = [firstTask, secondTask];
    const addedTask: Task = {
      id: 'task-3',
      title: 'Deploy',
      deadline: '2030-01-03T12:00:00.000Z',
      priority: 'not-urgent-not-important',
      finished: false,
      createdAt: '2026-11-24T12:00:00.000Z',
    };

    const result = addTask(original, addedTask);

    expect(result).toEqual([...original, addedTask]);
    expect(result).not.toBe(original);
    expect(original).toEqual([firstTask, secondTask]);
    expect(original[0]).toBe(firstTask);
    expect(original[1]).toBe(secondTask);
  });

  it('moves a finished task out of the active section', () => {
    const original = [firstTask, secondTask];
    const finished = setTaskFinished(original, firstTask.id, true);

    expect(getActiveTasks(finished).map((task) => task.id)).not.toContain(firstTask.id);
    expect(getActiveTasks(finished).map((task) => task.id)).toEqual([secondTask.id]);
    expect(getFinishedTasks(finished).map((task) => task.id)).toEqual([firstTask.id]);
  });

  it('sorts active tasks by priority before deadline', () => {
    const tasks: Task[] = [
      { ...firstTask, id: 'low', priority: 'not-urgent-not-important', deadline: '2030-01-01T12:00:00.000Z' },
      { ...firstTask, id: 'important', priority: 'not-urgent-important', deadline: '2030-01-01T12:00:00.000Z' },
      { ...firstTask, id: 'urgent', priority: 'urgent-not-important', deadline: '2030-01-02T12:00:00.000Z' },
      { ...firstTask, id: 'critical', priority: 'urgent-important', deadline: '2030-01-03T12:00:00.000Z' },
    ];

    expect(getActiveTasks(tasks).map((task) => task.id)).toEqual([
      'critical',
      'urgent',
      'important',
      'low',
    ]);
  });

  it('sorts finished tasks by priority before completion recency', () => {
    const tasks: Task[] = [
      { ...firstTask, id: 'low', finished: true, priority: 'not-urgent-not-important' },
      { ...firstTask, id: 'important', finished: true, priority: 'not-urgent-important' },
      { ...firstTask, id: 'critical-old', finished: true, priority: 'urgent-important', createdAt: '2026-11-23T10:00:00.000Z' },
      { ...firstTask, id: 'critical-new', finished: true, priority: 'urgent-important' },
    ];

    expect(getFinishedTasks(tasks).map((task) => task.id)).toEqual([
      'critical-new',
      'critical-old',
      'important',
      'low',
    ]);
  });

  it('deletes only the requested task', () => {
    const original = [firstTask, secondTask];
    const result = deleteTask(original, firstTask.id);

    expect(result).toEqual([secondTask]);
    expect(original).toEqual([firstTask, secondTask]);
  });

  it('adds a task successfully and makes it visible in the active section', () => {
    const addedTask: Task = {
      id: 'task-3',
      title: 'Deploy',
      deadline: '2030-01-03T12:00:00.000Z',
      priority: 'not-urgent-not-important',
      finished: false,
      createdAt: '2026-11-24T12:00:00.000Z',
    };

    const result = addTask([firstTask, secondTask], addedTask);

    expect(getActiveTasks(result)).toContainEqual(addedTask);
    expect(getActiveTasks(result)).toHaveLength(3);
  });

  it('updates only the first task when duplicate IDs are encountered', () => {
    const duplicate = { ...secondTask, id: firstTask.id };
    const result = setTaskFinished([firstTask, duplicate], firstTask.id, true);

    expect(result[0].finished).toBe(true);
    expect(result[1].finished).toBe(false);
  });

  it('rejects duplicate task IDs and sanitizes malformed persisted entries', () => {
    const duplicateIdTask = { ...secondTask, id: firstTask.id };
    const result = addTask([firstTask], duplicateIdTask);

    expect(result).toEqual([firstTask]);
    expect(result).toHaveLength(1);

    const malformed = [
      firstTask,
      { ...secondTask, id: firstTask.id },
      { id: 'bad', title: '', deadline: 'invalid', finished: false, createdAt: 'invalid' },
      null,
    ];

    expect(sanitizeTasks(malformed)).toEqual([firstTask]);
  });

  it('defaults legacy tasks without priority to the lowest priority', () => {
    const legacyTask = {
      id: firstTask.id,
      title: firstTask.title,
      description: firstTask.description,
      deadline: firstTask.deadline,
      finished: firstTask.finished,
      createdAt: firstTask.createdAt,
    };

    expect(sanitizeTasks([legacyTask])[0].priority).toBe('not-urgent-not-important');
  });
});
